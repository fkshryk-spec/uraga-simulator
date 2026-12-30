import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import sites from '../assets/nagoya/sites.json' with {type:'json'};
import {nagoyaScene} from '../src/irago-waterfront.js';

const hook=registerHooks({resolve(id,c,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,c);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
const decode=async key=>{
  const raw=fs.readFileSync(new URL('../assets/nagoya/'+key+'.glb',import.meta.url));
  return (await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')).scene;
};
test('Nagoya · district-specific Blender docks and current gantry counts',async()=>{
  for(const [key,count] of Object.entries({ncb:4,tcb:6,sorami:0,kinjo:0,garden:0})){
    const g=await decode(key);
    assert.equal(g.children.filter(o=>/^Gantry/.test(o.name)).length,count);
    const [a,b,side,len]=sites[key],p=project(...a),q=project(...b),theta=Math.atan2(q.z-p.z,q.x-p.x);
    assert.ok(side===1||side===-1);
    let min=Infinity,max=-Infinity;
    g.traverse(o=>{
      if(!o.isMesh)return;
      const pa=o.geometry.attributes.position;
      assert.ok(o.geometry.attributes.color);
      for(let i=0;i<pa.count;i++){
        const u=pa.getX(i)*Math.cos(theta)+pa.getZ(i)*Math.sin(theta);
        min=Math.min(min,u);max=Math.max(max,u);
      }
    });
    assert.ok(min<3&&max>len-9,key+' '+min+' '+max);
  }
});
test('Nagoya · lazy loading, offsite eviction, and scenery cleanup',async()=>{
  const scene=new T.Scene(),coast=scene.userData.coastalLand={ground:()=>2.65};
  const waits=[],loaded=new Set();
  const kit=nagoyaScene(T,scene,await decode('harbor'),{},key=>{
    loaded.add(key);
    const promise=decode(key);waits.push(promise);return promise;
  });
  kit.update(true,project(136.97,34.61),1,0,false,project);
  assert.equal(loaded.size,0);
  for(const [key,[a]] of Object.entries(sites)){
    kit.update(true,project(...a),1,0,false,project);
    await Promise.all(waits);
    assert.ok(loaded.has(key));
    assert.ok(coast.iragoOccupied(...Object.values(project(...a))));
  }
  kit.update(true,project(136.97,34.61),1,0,false,project);
  assert.equal(scene.children[0].children.some(x=>x.isGroup),false);
  kit.dispose();assert.equal(scene.children.length,0);
});
