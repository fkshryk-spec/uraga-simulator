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
hook.deregister();

test('pier module decoder · fitted outlines, industrial sites and passenger terminals',async()=>{
  const source=readFileSync(new URL('../assets/harbor/pier.glb',import.meta.url));
  const info=JSON.parse(source.toString('utf8',20,20+source.readUInt32LE(12)));
  assert.match(info.asset.generator,/Blender/);
  const runtime=modelRuntime(T,{});
  const packed=gzipSync(packGeometry(source),{level:9}).toString('base64');
  let loads=0;
  const read=()=>{loads++;return runtime.decode(null,()=>packed)};
  await Promise.all([loadParts(read),loadParts(read)]);
  assert.equal(loads,1);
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
