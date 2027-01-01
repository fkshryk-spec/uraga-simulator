import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {mountFleet} from '../src/fleet-model.js';
import {jetfoilFinish} from '../src/jetfoil-finish.js';
import {jetfoilSpray} from '../src/jetfoil-spray.js';
import {KNOT} from '../src/units.js';
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();

test('Red/white jetfoil · independent paint for the fallback and Blender GLB, no geometry or hinge loss',async()=>{
  const data=readFileSync(new URL('../assets/fleet/jetfoil30.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  const body=makeBoat('jetfoil30'),mesh=body.children[0],finish=jetfoilFinish();
  for(const base of [mesh.geometry,mountFleet(T,scene)]){
    mesh.geometry=base;
    const original=base.attributes.color.array.slice();
    finish.paint(body);
    const painted=mesh.geometry;
    assert.notEqual(painted,base);assert.deepEqual(base.attributes.position.array,painted.attributes.position.array);
    assert.notDeepEqual(painted.attributes.color.array,original);
    assert.deepEqual(base.attributes.color.array,original);
    assert.equal(body.userData.setLift(35),1);
    if(base.attributes._hinge)assert.equal(mesh.morphTargetInfluences.length,2);
    finish.restore();assert.equal(mesh.geometry,base);
    finish.paint(body);assert.equal(mesh.geometry,painted);
    finish.restore();
  }
  finish.dispose();
});
test('Jetfoil · twin jets, strut spray and foam follow motion on both detail levels',()=>{
  const scene=new T.Scene(),spray=jetfoilSpray(T,scene),b={x:30,z:-13,heading:1.3,speed:0};
  spray.update(b,1,false);assert.equal(scene.children.length,0);
  b.speed=35*KNOT;spray.update(b,1,false);
  const root=scene.children[0];assert.equal(root.rotation.y,-b.heading);
  assert.deepEqual(root.position.toArray(),[30,0,-13]);
  assert.deepEqual(root.children.map(c=>c.name),['Waterjets','Foil spray','Foam']);
  const layer=root.children[0],before=layer.geometry.attributes.position.array.slice();
  assert(before.every(Number.isFinite));assert(before[0]*before[3]<0);
  spray.update(b,1,false);assert.deepEqual(layer.geometry.attributes.position.array,before);
  spray.update(b,2,true);assert.notDeepEqual(layer.geometry.attributes.position.array,before);
  for(const c of root.children)assert.equal(c.geometry.drawRange.count,c.geometry.attributes.position.count/4);
  b.speed=-3;spray.update(b,3,false);assert(!root.visible);
  spray.dispose();assert.equal(scene.children.length,0);
});
