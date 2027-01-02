import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Vector3} from '../vendor/three.module.min.js';

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);
}});
const {rooflineGeometry}=await import('../src/harbour-buildings.js');
hook.deregister();

test('Distant rooflines share face vertices without losing a gable, wall or sharp normal',()=>{
  const profile=rooflineGeometry(),{position,normal}=profile.attributes;
  assert.equal(profile.index.count,14*3);
  assert.equal(position.count,26);
  assert.equal(normal.count,position.count);
  const areas=new Map();
  for(let i=0;i<profile.index.count;i+=3){
    const ids=[0,1,2].map(j=>profile.index.getX(i+j));
    const [a,b,c]=ids.map(j=>new Vector3().fromBufferAttribute(position,j));
    const face=b.sub(a).cross(c.sub(a)),key=face.clone().normalize().toArray().join(',');
    for(const id of ids)assert.ok(face.dot(new Vector3().fromBufferAttribute(normal,id))>0);
    areas.set(key,(areas.get(key)||0)+face.length()/2);
  }
  assert.equal(areas.size,5);
  for(const area of areas.values())assert.equal(area,1);
  assert.equal(Array.from({length:position.count},(_,i)=>i).filter(i=>position.getZ(i)===0&&position.getY(i)===.5).length,6);
  profile.dispose();
});
