import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {islandRelief,yoshinobu,padOneAt} from '../src/yoshinobu.js';
import * as T from '../vendor/three.module.min.js';
import {voyageProjection} from '../src/offshore.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
const data=name=>readFileSync(new URL('../assets/ryukyu/yoshinobu'+name,import.meta.url));
const relief=islandRelief(gunzipSync(data('-dem.gz')));
const origin=voyageProjection('ryukyu').local(130.975,30.4);
const point=(x,z)=>({x:origin.x+x,z:origin.z+z});
const sample=(x,z)=>relief.sample(()=>-900)(origin.x+x,origin.z+z,false);
async function model(){
  const r=data('.glb');
  const glb=await new GLTFLoader().parseAsync(r.buffer.slice(r.byteOffset,r.byteOffset+r.length),'');
  assert.match(glb.asset.generator,/Blender/);
  assert.ok(!glb.parser.json.images);
  return glb.scene;
}

test('吉信の地形は三段階で細分化し、外縁と別海域を変えない',()=>{
  assert.equal(sample(4000,4000),-900);
  assert.equal(relief.spacing(origin.x,origin.z,16,16),8);
  assert.equal(relief.spacing(origin.x-1400,origin.z,64,64),32);
  assert.equal(relief.spacing(origin.x-4000,origin.z-3000,64,64),64);
  assert.equal(relief.spacing(0,0,256,256),256);
  assert.throws(()=>islandRelief(new Uint8Array(4)));
});
test('造成地、浜、岩と本島の隙間、沖の崖を区別する',()=>{
  for(const [x,z] of [[-154,-400],[45,-106],[246,-100]])assert.equal(sample(x,z),18.5);
  for(const [x,z] of [[-318,-438],[36,-390],[-458,-216],[246,-100],[-154,-400],[45,-106]]){
    assert.ok(relief.occupied(origin.x+x,origin.z+z),[x,z].join(','));
  }
  assert.ok(!relief.occupied(origin.x+1800,origin.z+800));
  for(const [x,z] of [[-70,-340],[120,-197],[4,-198]])assert.equal(sample(x,z),18.5);
  assert.ok(sample(-305,56)<8);
  assert.ok(sample(350,20)<0);
  assert.ok(sample(450,50)>20);
  assert.ok(sample(-630,-630)>30);
});
test('大型組立棟と二組の鉄塔を共通の造成面に置き、旧塔を重ねない',async()=>{
  const g=await model();
  for(const [name,top] of [['VehicleHall',99.5],['Pad1',93],['Pad2',94]]){
    const part=g.getObjectByName(name);
    const b=new T.Box3().setFromObject(part);
    assert.ok(Math.abs(b.max.y-top)<.03,name);
    assert.ok(b.min.y<=18.5);
    assert.ok(part.geometry.attributes.color);
  }
  assert.equal(g.children.filter(c=>c.name.startsWith('Pad')).length,2);
});
test('第一射点は日本時間の基準日で撤去前・途中・工期後の推定を切替',()=>{
  for(const [time,old,next] of [[Date.UTC(2026,11,16,15),'Pad1','Strip1'],[Date.UTC(2027,2,31,15),'Strip1','Base1']]){
    assert.equal(padOneAt(time-1),old);
    assert.equal(padOneAt(time),next);
  }
});
test('範囲外で取得せず待機中と再入域で重複せず、桜島側の地形を解除しない',async()=>{
  const scene=new T.Scene(),root=new T.Group(),material=new T.MeshLambertMaterial();
  const chart={},packs={yoshinobu:1,yoshinobuDem:2};
  let calls=0,reads=0,detail;
  scene.userData.coastalLand={tiles:[],root,ground:()=>2,refine:(r,owner)=>{if(!owner||owner===detail)detail=r;}};
  const layer=yoshinobu(T,{scene,material,packs,decode:async()=>{calls++;return model();},
    readPack:async()=>{reads++;return data('-dem.gz').toString('base64');}});
  assert.equal(layer.update(chart,point(22000,0)),false);
  assert.equal(calls,0);
  assert.equal(layer.update(chart,point(19000,0)),true);
  for(let n=0;n<100&&layer.update(chart,origin);n++)await new Promise(r=>setTimeout(r,5));
  assert.equal(root.children.length,1);
  assert.ok(detail);
  const pad=root.getObjectByName('Pad1'),works=pad.geometry;
  assert.equal(root.getObjectByName('Strip1'),undefined);
  assert.equal(root.getObjectByName('Base1'),undefined);
  const top=()=>new T.Box3().setFromBufferAttribute(pad.geometry.attributes.position).max.y;
  const during=top();
  layer.update(chart,origin,Date.UTC(2026,9,1));
  assert.ok(top()>during);
  layer.update(chart,origin,Date.UTC(2027,3,1));
  assert.ok(top()<during);
  layer.update(chart,origin,Date.UTC(2027,0,1));
  assert.equal(pad.geometry,works);
  assert.equal(layer.update(chart,point(21700,0)),false);
  assert.equal(root.children.length,1);
  const other={};detail=other;
  layer.update(chart,point(25000,0));
  assert.equal(root.children.length,0);
  assert.equal(detail,other);
  layer.update(chart,origin);
  assert.equal(root.children.length,1);
  assert.equal(calls,1);assert.equal(reads,1);
  layer.dispose();assert.equal(root.children.length,0);
  assert.equal(detail,null);material.dispose();
});
