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
