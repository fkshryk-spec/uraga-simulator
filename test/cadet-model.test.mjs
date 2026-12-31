import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {setImmediate} from 'node:timers/promises';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {cadetModels} from '../src/cadet-model.js';
import {shipHeight} from '../src/ship-height.js';
import {packGeometry} from '../build-meshopt.mjs';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {makeBoat}=await import('../src/boats.js');
const {navigationLights}=await import('../src/navigation-lights.js');
hook.deregister();

const keys=['cadetGinga','cadetSeiun','cadetNippon','cadetKaiwo'];
const packs=Object.fromEntries(keys.map(key=>[key,key+'.glb']));
const bounds=o=>new T.Box3().setFromObject(o,true);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b);
function tally(model,prefix){
  let count=0;
  model.traverseVisible(o=>{if(o.name.startsWith(prefix))count++;});
  return count;
}
function checkLights(scene,own,peer,spec){
  const hull=own.children[0],paint=hull.material;
  const name=spec.squareRig?'BarkHull':spec.appearance;
  const shell=own.children[1].getObjectByName(name);
  const twin=peer.children[1].getObjectByName(name);
  const update=navigationLights(scene),camera={position:new T.Vector3(0,12,-350)};
  const sim={own:{x:0,z:0,heading:0,spec},traffic:[],time:10};
  const frame=()=>update(sim,camera,new Map([['own',own]]),'own',0,false,1);
  sim.own.navStatus=1;
  frame();
  assert.equal(shell.material.name,'Anchor deck work lights');
  assert.equal(hull.material,paint);
  assert.equal(twin.material,paint);
  delete sim.own.navStatus;
  frame();
  assert.equal(shell.material,paint);
  const lamps=scene.getObjectByName('Vessel navigation lights').geometry;
  const vertices=shell.geometry.attributes.position;
  assert.equal(lamps.drawRange.count,4);
  for(const i of [2,3]){
    const p=new T.Vector3().fromBufferAttribute(lamps.attributes.position,i);
    const v=new T.Vector3();
    let distance=Infinity;
    for(let k=0;k<vertices.count;k++){
      v.fromBufferAttribute(vertices,k).applyMatrix4(shell.matrixWorld);
      distance=Math.min(distance,p.distanceTo(v));
    }
    assert.ok(distance<.23,'Sidelight is detached by '+distance+' m');
  }
}
function checkRig(controller,own,peer,boat){
  const a=own.children[1],b=peer.children[1];
  const arm=a.getObjectByName('BarkHelm');
  assert.ok(arm.position.distanceTo(new T.Vector3(0,5.72,46))<.001);
  assert.equal(tally(a,'Yard'),18);
  assert.equal(tally(a,'Spar'),18);
  assert.equal(tally(a,'Roll'),18);
  assert.equal(tally(a,'Sail'),0);
  assert.equal(tally(a,'Stay'),0);
  const other=b.getObjectByName('Sail1_1');
  assert.equal(other.geometry,a.getObjectByName('Sail1_1').geometry);
  assert.equal(other.material.transparent,true);
  assert.equal(a.getObjectByName('Sail1_1').material.transparent,false);
  for(const [fraction,angle,rudder] of [[.5,22,20],[1,-41,-35],[1/3,58,15],[0,0,0]]){
    boat.rig={canvas:fraction,yard:angle};boat.actualRudder=rudder;
    assert.equal(controller.apply(own,boat),false);
    assert.equal(tally(a,'Sail'),fraction*18);
    assert.equal(tally(a,'Stay'),fraction*18);
    assert.equal(tally(a,'Roll'),18-fraction*18);
    for(let i=1;i<=3;i++)for(let j=1;j<=6;j++){
      const key=i+'_'+j;
      const yard=a.getObjectByName('Yard'+key);
      const sail=a.getObjectByName('Sail'+key),roll=a.getObjectByName('Roll'+key);
      assert.equal(sail.parent,yard);
      assert.equal(roll.parent,yard);
      assert.equal(a.getObjectByName('Spar'+key).parent,yard);
      assert.equal(sail.visible,j<=fraction*6);
      assert.equal(roll.visible,!sail.visible);
      near(yard.rotation.y,angle*Math.PI/180);
    }
    near(arm.rotation.z,-rudder*Math.PI/180);
    near(bounds(a).max.y,shipHeight(boat.spec).height);
    assert.equal(tally(b,'Sail')+tally(b,'Stay'),0);
    assert.equal(tally(b,'Roll'),18);
    near(b.getObjectByName('Yard1_1').rotation.y,0);
    near(b.getObjectByName('BarkHelm').rotation.z,0);
  }
}

for(const key of keys)test('school ship pack, waterline bounds, duplicate instances and independent rig · '+key,async t=>{
  const spec=ships[key],boat={spec},requests=[];
  const scene=new T.Scene(),canvas={dataset:{}},runtime=modelRuntime(T,{});
  scene.userData.decodeLandmark=file=>{
    requests.push(file);
    const bytes=readFileSync(new URL('../assets/cadets/'+file,import.meta.url));
    const encoded=gzipSync(packGeometry(bytes),{level:9}).toString('base64');
    return runtime.decode(file,()=>encoded);
  };
  const controller=cadetModels(T,scene,canvas,packs);
  t.after(()=>runtime.dispose());
  const make=()=>makeBoat(spec.appearance,spec.length,spec.beam,spec.variant);
  const own=make(),peer=make();
  scene.add(own,peer);
  const silhouette=own.children[0];
  assert.equal(controller.apply(own,boat,1600),false);
  assert.equal(controller.apply(own,boat,800,true),false);
  assert.deepEqual(requests,[]);
  assert.equal(controller.apply(own,boat),true);
  assert.equal(controller.apply(peer,{spec,reference:true},100),true);
  assert.ok(silhouette.visible);
  const deadline=Date.now()+15000;
  while(controller.apply(own,boat)){
    assert.ok(Date.now()<deadline,'GLB load timeout');
    await setImmediate();
  }
  assert.equal(own.userData.fleetReady,key);
  assert.equal(canvas.dataset.cadet,key);
  assert.equal(controller.apply(peer,{spec,reference:true},100),false);
  assert.deepEqual(requests,[packs[key]]);
  const model=own.children[1];
  assert.notEqual(model,peer.children[1]);
  assert.ok(!silhouette.visible&&model.visible);
  let meshes=0;
  model.traverse(o=>{
    if(!o.isMesh)return;
    ++meshes;
    const attrs=o.geometry.attributes;
    assert.equal(attrs.color.count,attrs.position.count);
    assert.equal(attrs.normal.count,attrs.position.count);
    for(const a of Object.values(attrs))assert.ok(a.array.every(Number.isFinite));
  });
  assert.equal(meshes,spec.squareRig?75:1);
  const box=bounds(model);
  // Bowsprit contributes to LOA, but yardarms extend past the hull beam.
  near(box.max.z,spec.length/2);
  near(box.min.z,-spec.length/2);
  near(-box.min.y,spec.draft);
  near(box.max.y,shipHeight(spec).height);
  near(box.max.y,bounds(silhouette).max.y);
  const shell=bounds(spec.squareRig?model.getObjectByName('BarkHull'):model);
  near(shell.min.x,-spec.beam/2);near(shell.max.x,spec.beam/2);
  checkLights(scene,own,peer,spec);
  if(spec.squareRig)checkRig(controller,own,peer,boat);
  assert.equal(controller.apply(own,boat,1600),false);
  assert.ok(silhouette.visible&&!model.visible);
  assert.equal(controller.apply(own,boat,150,true),false);
  assert.ok(!silhouette.visible&&model.visible);
  assert.deepEqual(requests,[packs[key]]);
  controller.dispose();
  assert.equal(canvas.dataset.cadet,undefined);
});
