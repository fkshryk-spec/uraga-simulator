// Verify the exact embedded buffers of the built prototype without any network access.
import * as T from '../vendor/three.module.min.js';
import {registerHooks} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
hook.deregister();
const {decode}=modelRuntime(T,{});
const listing=readdirSync('docs/areas');
let verified=0,bytes=0,meshCount=0;
for(const category of ['fleet','polar','harbor','equipment','crew','shibaura','ryukyu']){
  if(!readdirSync('assets').includes(category))continue;
  for(const file of readdirSync('assets/'+category).filter(x=>x.endsWith('.glb'))){
    const prefix=category+'-'+file.slice(0,-4)+'-';
    const names=listing.filter(x=>x.startsWith(prefix)&&/^[a-f0-9]{16}\.js$/.test(x.slice(prefix.length)));
    assert.equal(names.length,1,prefix);
    const src=readFileSync('docs/areas/'+names[0],'utf8');
    const data=JSON.parse(src.trim().replace(/^document.currentScript.areaData=/,'').replace(/;$/,''));
    const scene=await decode(names[0],async()=>data);
    const box=new T.Box3().setFromObject(scene);
    assert.ok(!box.isEmpty()&&[...box.min,...box.max].every(Number.isFinite),file);
    let count=0;
    scene.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.count>0);count++;o.geometry.dispose()}});
    assert.ok(count>0,file);meshCount+=count;
    bytes+=Buffer.byteLength(src);verified++;
  }
}
assert.ok(verified>=49);
console.log({verified,bytes,meshCount});
