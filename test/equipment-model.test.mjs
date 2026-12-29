import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {equipmentLayer} from '../src/equipment-model.js';
import {fittingAt,pierLedges} from '../src/equipment-points.js';
import {portFittings} from '../src/port-fittings.js';
import {bayQuays,bayBridges} from '../src/bay-landmarks-data.js';
import {project} from '../src/coordinates.js';

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {addMarks}=await import('../src/marks.js');
const {bayLandmarks}=await import('../src/bay-landmarks.js');
hook.deregister();

const glb=readFileSync(new URL('../assets/equipment/kit.glb',import.meta.url));
const load=()=>new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');

test('Blender kit has 14 small self-contained coloured fittings and preserves the rope seat',async()=>{
  const {scene,parser,asset}=await load();
  assert.match(asset.generator,/Blender/);
  assert.ok(!parser.json.images&&parser.json.buffers.every(o=>!o.uri));
  assert.equal(scene.children.length,14);
  for(const m of scene.children){
    assert.equal(m.geometry.attributes.color.count,m.geometry.attributes.position.count);
    assert.ok(m.geometry.index.count<=1200*3);
  }
  const p=scene.getObjectByName('Bollard').geometry.attributes.position;
  for(let i=0;i<p.count;i++)assert.ok(p.getY(i)<.31||p.getY(i)>.52);
});

test('Equipment batches use short local coordinates and follow rotated parent and tide',async()=>{
  const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera();
  scene.add(root);
  root.position.set(7407606.928,3.03,161090.21);
  root.rotation.y=Math.PI/2;
  fittingAt(root,'Bollard',5,1,1.75);
  fittingAt(root,'Bollard',15,1,1.75);
  pierLedges(root,48,6,14);
  camera.position.copy(root.position);
  const kit=equipmentLayer(T,scene,(await load()).scene);
  kit.update('havana',camera);
  const projection=scene.getObjectByName('Equipment · Bollard'),other=scene.getObjectByName('Equipment · PierLedge');
  assert.equal(projection.count,2);
  assert.equal(other.count,2);
  const projected=()=>{
    const m=new T.Matrix4();projection.getMatrixAt(0,m);projection.updateWorldMatrix(true,false);
    return new T.Vector3().setFromMatrixPosition(projection.matrixWorld.clone().multiply(m));
  };
  assert.ok(projected().distanceTo(new T.Vector3(root.position.x+1.75,4.03,root.position.z-5))<.0001);
  root.position.y-=1.12;camera.position.x+=31;
  kit.update('havana',camera);
  assert.ok(Math.abs(projected().y-2.91)<.00001);
  camera.position.x+=1500;kit.update('havana',camera);
  assert.ok(!projection.visible&&!other.visible);
  kit.update(null,camera);
  assert.equal(projection.parent.visible,false);
  kit.dispose();assert.equal(scene.children.length,1);
});

test('Stationary lights, buoy and beacon keep the original signal and measured height',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const light={tint:'red',period:4,intervals:[[0,2]],rangeNm:4};
  const items=[
    {name:'A',x:0,z:0,color:'white',type:'lighthouse',tower:'white round',towerHeight:12,focusHeight:16,light},
    {name:'B',x:60,z:0,color:'green',type:'buoy',focusHeight:5,light},
    {name:'C',x:120,z:0,color:'red',type:'beacon',focusHeight:10,light},
    {name:'V',x:15,z:0,color:'green',type:'virtual'}
  ];
  addMarks(scene,null,items);
  const lamps=scene.getObjectByName('Lighthouse signals');
  const original=Array.from(lamps.geometry.attributes.position.array);
  assert.deepEqual(original,[0,16,0,60,5,0,120,10,0]);
  const kit=equipmentLayer(T,scene,(await load()).scene);
  kit.update('trial',camera);
  for(const id of ['GalleryStruts','LanternCrown','BuoyBraces','BeaconBraces']){
    const mesh=scene.getObjectByName('Equipment · '+id);
    assert.equal(mesh.count,1);
    assert.equal(mesh.userData.aidTargets,undefined);
  }
  assert.deepEqual(Array.from(lamps.geometry.attributes.position.array),original);
  assert.deepEqual(lamps.userData.signalTargets,items.slice(0,3));
  kit.dispose();
});

test('Only waterfront locations accepted by the land test receive gantry and passenger sockets',()=>{
  const edge={T,edges:[[0,0,360,0]],ground:()=>2.1,industrial:()=>true,land:(x,z)=>z>0};
  for(const [setup,part] of [[{},'CraneCab'],[{ferry:()=>true},'TerminalRoof']]){
    const model=portFittings({...edge,...setup});
    const sockets=model.userData.portFittings;
    assert.ok(sockets.length&&sockets.every(item=>item.name===part));
    assert.ok(sockets.every(s=>edge.land(s.x+model.position.x,s.z+model.position.z)));
    model.userData.dispose();
  }
  assert.equal(portFittings({...edge,land:()=>false}).userData.portFittings,undefined);
});

test('Tokyo Bay pier, crane and tank details follow the existing site axes',()=>{
  const scene=new T.Scene(),step=bayLandmarks(scene);
  const coast={inland:()=>true};
  const rows=[[bayBridges[2],'PierLedge'],[bayQuays.find(q=>q[1]==='tank'),'TankRail'],[bayQuays.find(q=>q[0]==='千葉中央'),'CraneCab']];
  for(const [[name,,lon,lat],id] of rows){
    const position=project(lon,lat);
    step({coast},{position},1,0,false);
    const site=scene.getObjectByName('東京湾・沿岸の目印').children.find(o=>
      o.name===name&&o.position.x===position.x&&o.position.z===position.z);
    assert.ok(site.userData.portFittings?.some(socket=>socket.name===id),id);
  }
});
