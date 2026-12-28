import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {havanaMorro} from '../src/havana-morro.js';
import {project} from '../src/coordinates.js';

test('Havana lighthouse and terraced ramparts share a local origin, maintain Fl(2) W 15s and release all geometry',()=>{
  const root=new T.Group();
  const base=project(-82.357202,23.150228);
  const site=havanaMorro({T,root,project,ground:()=>9,inland:()=>true});
  const light=root.children.find(m=>m.material.emissive.r>0);
  assert.ok(light);
  assert.equal(light.position.x,base.x);
  assert.equal(light.position.z,base.z);
  const meshCount=root.children.length;
  assert.ok(meshCount<=5);
  let released=0;
  for(const part of root.children){
    const {geometry}=part;
    assert.ok(geometry.getAttribute('position').array.every(Number.isFinite));
    assert.ok(geometry.boundingSphere.radius<250);
    geometry.addEventListener('dispose',()=>released++);
    part.material.addEventListener('dispose',()=>released++);
  }
  for(const [time,on] of [[0,true],[1,false],[2.5,true],[3,false],[14.9,false],[15.1,true]]){
    site.update(base,false,false,time);
    assert.equal(light.material.emissiveIntensity>0,on);
  }
  assert.ok(root.children.every(m=>m.visible));
  site.update({x:base.x+4600,z:base.z},false,false,4);
  assert.ok(root.children.filter(m=>m.visible).length<meshCount);
  assert.ok(light.visible);
  site.update({x:base.x+13000,z:base.z},false,false,4);
  assert.ok(root.children.every(m=>!m.visible));
  site.dispose();
  assert.equal(root.children.length,0);
  assert.equal(released,meshCount*2);
});
