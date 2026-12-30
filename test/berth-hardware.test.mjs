import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {startWest} from '../src/western.js';
import {landingAt} from '../src/coastal-berth.js';
import {fixedPads} from '../src/hull-gap.js';
import {fittingAt} from '../src/equipment-points.js';
import {docksideHandlers,rig} from '../src/gulf-rig.js';
import {gulfPorts} from '../src/gulf-ports.js';
import ships from '../data/ships.json' with {type:'json'};

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {rigCrew}=await import('../src/crew-model.js');
const {fixtureMap,berthHardware}=await import('../src/berth-hardware.js');
const {bollardLayout,lineEnds}=await import('../src/quay-fittings.js');
const {raftFittings,displayFace}=await import('../src/alongside-view.js');
hook.deregister();
const runtime=modelRuntime(T,{});
function load(file){
  const glb=readFileSync(new URL('../assets/'+file+'.glb',import.meta.url));
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.match(json.asset.generator,/Blender/);
  return runtime.decode(null,()=>gzipSync(packGeometry(glb),{level:9}).toString('base64'));
}
const near=(v,x,tol=.001)=>assert.ok(Math.abs(v-x)<tol,v+' ≠ '+x);
const frame=()=>new Promise(resolve=>setImmediate(resolve));
test('Meshopt deck gear agrees with all three hull gap profiles and the tide datum',async()=>{
  const sim=startWest(ships,'chiba','coastal499','archive',127);
  sim.mooring=landingAt(sim);
  const scene=new T.Scene(),root=new T.Group(),socket=new T.Group();
  scene.add(root,socket);
  socket.position.set(sim.own.x,2,sim.own.z);socket.rotation.y=Math.PI/2;
  fittingAt(socket,'PierPad',2,4,12);
  let shadow=false;
  scene.userData.chibaQuayTex={value:new T.Texture()};
  scene.userData.chibaQuayLight={value:1};
  scene.userData.shadeChiba=()=>{shadow=true;};
  const kit=berthHardware(root,await load('crew/fittings'),bollardLayout);
  assert.equal(kit.parts.size,11);
  for(const geometry of kit.parts.values()){
    assert.ok(geometry.attributes.color);geometry.computeBoundingBox();
  }
  for(const [name,kind] of [['CellFender','cell'],['ArchFender','V'],['RollFender','cylinder']]){
    near(kit.parts.get(name).boundingBox.max.z,fixedPads[kind][0][2]);
  }
  kit.update(sim,1.65,1);
  root.updateMatrixWorld(true);
  const cap=root.getObjectByName('Berth · EdgeCap'),measure=cap.geometry.attributes.edgeMeasure;
  assert.equal(measure.count,cap.count);
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
  cap.material.onBeforeCompile(shader);
  assert.equal(shadow,true);assert.equal(shader.uniforms.yardNoise,scene.userData.chibaQuayTex);
  assert.ok(shader.vertexShader.includes('attribute vec3 edgeMeasure;'));
  assert.ok(shader.fragmentShader.includes('float rust='));
  assert.ok(cap.receiveShadow);
  const posts=root.getObjectByName('Berth · ShorePost');
  assert.ok(posts.count>1);near(posts.parent.position.y,-1.65);
  const m=new T.Matrix4(),p=new T.Vector3();
  for(const {shore} of lineEnds(sim.own,sim.mooring,1.65)){
    let gap=Infinity;
    for(let i=0;i<posts.count;i++){
      posts.getMatrixAt(i,m);p.setFromMatrixPosition(m).applyMatrix4(posts.matrixWorld);
      gap=Math.min(gap,p.distanceTo(new T.Vector3(shore.x,shore.y-.42,shore.z)));
    }
    near(gap,0);
  }
  const pad=root.getObjectByName('Berth · PierPad');
  pad.getMatrixAt(0,m);p.setFromMatrixPosition(m).applyMatrix4(pad.matrixWorld);
  near(p.x,sim.own.x+12);near(p.z,sim.own.z-2);near(p.y,6);
  kit.dispose();assert.equal(root.children.length,0);
});

test('Bunker landing clears the central hose, matches the ferry deck, disappears on release and leaves other pairs alone',async()=>{
  const parts=fixtureMap(await load('crew/fittings'));
  const root=new T.Group(),loaded=load('harbor/raft');
  globalThis.RAFT_GLB='raft';
  const kit=raftFittings(root,()=>loaded);
  const sim={own:{x:9,z:0,heading:0,spec:ships.bunker95},time:15,
    mooring:{edge:{x:0,z:69.6,u:0,v:-69.6,nx:1,nz:0,height:7.25,raftId:'test'},side:-1,work:{start:0}},
    traffic:[{id:'test',spec:ships.ferry145}]};
  try{
    const fitted=displayFace(sim,sim.mooring);
    near(fitted.edge.height,10.32);
    for(const {shore} of lineEnds(sim.own,fitted,0))near(shore.y,10.74);
    kit.update(sim,parts);await loaded;await frame();
    assert.equal(root.getObjectByName('Alongside · gangway'),undefined);
    sim.time=33;kit.update(sim,parts);root.updateMatrixWorld(true);
    const bridge=root.getObjectByName('Alongside · gangway'),m=new T.Matrix4();
    assert.equal(bridge.count,1);bridge.getMatrixAt(0,m);
    const end=z=>new T.Vector3(0,0,z).applyMatrix4(m).applyMatrix4(bridge.matrixWorld);
    near(end(2).y,10.32);
    // Landing before the first stern bollard at +8.7 m, clear of the inlet at -4.8 m.
    assert.ok(end(-2).z>14&&end(-2).z<18&&end(2).z>3&&end(2).z<7);
    sim.mooring.work.release=35;kit.update(sim,parts);assert.equal(bridge.count,0);
    near(sim.mooring.edge.height,7.25);
    sim.traffic[0].spec=ships.ropax;
    assert.equal(displayFace(sim,sim.mooring),sim.mooring);
    sim.traffic[0].spec=ships.ferry145;sim.own.spec=ships.coastal499;
    assert.equal(displayFace(sim,sim.mooring),sim.mooring);
  }finally{kit.dispose();delete globalThis.RAFT_GLB;for(const g of parts.values())g.dispose();}
});

test('Coastal line crew follows occupied posts, works a line by hand and stays off the offshore buoy',async()=>{
  const group=new T.Group(),source=await load('crew/mooring');
  const paint=new T.MeshLambertMaterial(),art=new Set();
  const gears=fixtureMap(await load('harbor/atlantic'));
  const rigging=rig(T,group,gulfPorts[0],gears,paint,art);
  let loads=0;
  const crew=docksideHandlers(T,{crew:true,readPack:async()=>{loads++;return ()=>rigCrew(T,source);}},group);
  const sim={ship:{length:180,beam:32},dock:{x:0,t:{width:360},lines:.15,gap:.4,extension:0,buoy:true}};
  crew.update(sim,0);assert.equal(loads,0);
  sim.dock.buoy=false;crew.update(sim,0);await frame();
  const hands=crew.update(sim,1);
  assert.equal(hands.length,6);assert.equal(loads,1);
  rigging(sim,hands);
  const warp=group.getObjectByName('Rig · MooringWarp'),m=new T.Matrix4();
  assert.equal(warp.count,10);warp.getMatrixAt(9,m);
  near(new T.Vector3(0,1,0).applyMatrix4(m).distanceTo(hands[0]),0);
  sim.dock.lines=1;rigging(sim,crew.update(sim,12));
  assert.equal(warp.count,60);assert.ok(warp.instanceMatrix.array.every(Number.isFinite));
  crew.update(null,13);assert.equal(group.children.find(c=>c.isGroup).visible,false);
  crew.dispose();paint.dispose();for(const mesh of art)mesh.dispose();for(const g of gears.values())g.dispose();
});
