import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {loadParts,portForm} from '../src/pier-parts.js';
import {portFittings} from '../src/port-fittings.js';
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();

test('pier module decoder · fitted outlines, industrial sites and passenger terminals',async()=>{
  const source=readFileSync(new URL('../assets/harbor/pier.glb',import.meta.url));
  const info=JSON.parse(source.toString('utf8',20,20+source.readUInt32LE(12)));
  assert.match(info.asset.generator,/Blender/);
  const runtime=modelRuntime(T,{});
  const packed=gzipSync(packGeometry(source),{level:9}).toString('base64');
  let loads=0;
  const read=()=>{loads++;return runtime.decode(null,()=>packed)};
  // A late GLB replaces existing trees without losing their instance phase.
  globalThis.document={};
  const pendingTree=portForm(T,'Grove');
  delete globalThis.document;
  const phase=new T.InstancedBufferAttribute(new Float32Array([.35]),1);
  pendingTree.setAttribute('plantPhase',phase);
  assert.equal(pendingTree.attributes.color.getX(0),1);
  await Promise.all([loadParts(read),loadParts(read)]);
  assert.equal(pendingTree.userData.blender,'Grove');
  assert.equal(pendingTree.attributes.plantPhase,phase);
  for(const name of ['HarbourGable','HarbourHip','HarbourBungalow','HarbourShed','Grove','Basalt','WaveArmour','Revetment']){
    const g=portForm(T,name);
    assert.equal(g.userData.blender,name);
    assert.equal(g.attributes.position.count,g.attributes.color.count);
    assert.ok(g.attributes.position.array.every(Number.isFinite),name);
    assert.ok(g.attributes.color.array.every(Number.isFinite),name);
    const dims=g.boundingBox.getSize(new T.Vector3());
    if(name.startsWith('Harbour')||name==='Revetment')assert.ok(dims.distanceTo(new T.Vector3(1,1,1))<.02,name+' '+dims.toArray());
  }
  assert.equal(loads,1);
  const scene=new T.Group(),eye={x:0,z:0};
  const land={ground:()=>5,revision:1,detailedAt:x=>x===15};
  const buildings=[[15,1,9,6,5,0],[33,2,9,6,5,0],[67,0,12,5,8,30],[135,0,19,42,11,165]];
  const update=waterfront({buildings,toLocal:(x,z)=>({x,z})},scene,land,{inland:()=>true},null,'ikiTsushima');
  const houses=()=>scene.children.filter(c=>c.name.startsWith('Coast · Harbour'));
  const total=()=>houses().reduce((n,c)=>n+c.count,0);
  update(eye,false,null,eye);
  assert.equal(total(),3,'leave surveyed footprint alone');
  assert.ok(houses().every(m=>m.instanceMatrix.array.every(Number.isFinite)));
  update(eye,true,null,eye);
  assert.equal(total(),0,'retain the light fallback on low quality');
  update(eye,false,null,eye);
  assert.equal(total(),3);
  land.revision++;
  land.detailedAt=()=>true;
  update(eye,false,null,eye);
  assert.equal(total(),0);
  update.dispose();
  // Real chart footprints seen from the Motomachi approach. Use a level
  // test surface to isolate replacement, visibility and triangle budgets.
  const town=JSON.parse(readFileSync(new URL('../data/izuRun.json',import.meta.url))).buildings;
  const toLocal=(lon,lat)=>({x:(lon-139.34574)*91400,z:(34.75127-lat)*111000});
  const group=new T.Group(),terrain={ground:()=>5,revision:1};
  const street=waterfront({buildings:town,toLocal,elevation:true},group,terrain,{inland:()=>true},null,'izuRun');
  const active=()=>group.children.filter(c=>c.name.startsWith('Coast · Harbour'));
  const summary=()=>active().map(c=>[c.name,c.count,c.geometry.index.count/3]);
  street(eye,false,null,eye);
  const metrics=summary();
  const count=metrics.reduce((n,[,k])=>n+k,0);
  const tris=metrics.reduce((n,[,k,t])=>n+k*t,0);
  const control=new T.Group();
  const conventional=waterfront({buildings:town,toLocal,elevation:true},control,terrain,{inland:()=>true},null,'ikiTsushima');
  conventional(eye,false,null,eye);
  const original=control.children.filter(c=>c.name.startsWith('Coast · Harbour'));
  const originalTris=original.reduce((n,c)=>n+c.count*c.geometry.index.count/3,0);
  assert.ok(tris<=originalTris,'wider coverage within the conventional house triangle budget');
  conventional.dispose();
  assert.ok(count>420&&count<=536);
  assert.ok(tris<100000&&metrics.length<=8);
  const lod=active().filter(m=>m.name.endsWith(' · mid'));
  assert.ok(lod.length>=2&&lod.every(m=>m.geometry.index.count/3<110));
  assert.ok(lod.every(m=>m.geometry.userData.blender.startsWith('Harbour')));
  for(const m of lod){
    const pos=m.geometry.attributes.position;
    const ys=Array.from(m.geometry.index.array,j=>pos.getY(j));
    assert.ok(Math.max(...ys)>.47&&Math.min(...ys)<-.45,'keep ridge and plinth');
  }
  assert.ok(active().every(m=>m.instanceMatrix.array.every(Number.isFinite)));
  street(eye,true,null,eye);
  assert.equal(active().length,0);
  street(eye,false,null,eye);
  assert.deepEqual(summary(),metrics);
  terrain.revision++;
  terrain.detailedAt=()=>true;
  street(eye,false,null,eye);
  assert.equal(active().length,0,'no middle-distance duplicate atop streamed detail');
  street.dispose();
  const geometry=portForm(T,'Plate',44,5,8);
  assert.equal(geometry.userData.blender,'Plate');
  const size=geometry.boundingBox.getSize(new T.Vector3());
  assert.ok(size.distanceTo(new T.Vector3(44,5,8))<.01);
  const options={T,edges:[[0,0,145,0]],ground:()=>2,industrial:()=>true,land:(x,z)=>z>0};
  for(const [ferry,names] of [[false,['gantry','containers']],[true,['ferryApron']]]){
    const cell=portFittings({...options,ferry:()=>ferry});
    for(const name of names){
      const set=cell.children.find(c=>c.name.startsWith('Pier · '+name));
      assert.ok(set?.isInstancedMesh,name);
      assert.ok(set.geometry.attributes.color);
      assert.ok(set.instanceMatrix.array.every(Number.isFinite));
    }
    cell.userData.dispose();
  }
});
