import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {airLights,airSector} from '../src/air-lights.js';

test('position lights show both colours ahead, 110 degrees each, and white through the aft 140 degrees',()=>{
  for(let angle=-180;angle<=180;angle+=.25){
    const a=angle*Math.PI/180;
    assert.equal(airSector(Math.sin(a),-Math.cos(a)),Math.abs(angle)>110?4:angle<0?1:angle>0?2:3);
  }
});
test('position lights respect yaw, pitch, bank, nonuniform mesh scale and visibility',()=>{
  const a=new T.Group(),cam=new T.PerspectiveCamera(45,1,.1,40000);
  a.position.set(-150,120,600);a.rotation.set(.2,-1.47,.58,'YXZ');a.scale.set(.98,1,.93);
  const p=airLights(T,a,[5,.5,0],[0,.5,7]);
  assert.deepEqual(p.lamps.map(l=>l.material.color.getHex()),[0xff2824,0x30ff70,0xfffcea]);
  const shown=()=>p.lamps.map(l=>l.visible&&l.material.opacity>0);
  for(const [x,z,expected] of [[1,0,[false,true,false]],[-1,0,[true,false,false]],[1,1,[false,false,true]],[0,-1,[true,true,false]]]){
    cam.position.set(x,0,z).multiplyScalar(2000).applyQuaternion(a.quaternion).add(a.position);
    p.update(cam,0,30000);
    assert.deepEqual(shown(),expected);
    p.update(cam,1,30000);assert.ok(!shown().some(Boolean));
    p.update(cam,0,250);assert.ok(!shown().some(Boolean));
    p.update(null,0,30000);
    for(const l of p.lamps)l.onBeforeRender(null,null,cam);
    assert.deepEqual(shown(),expected);
    assert.ok(p.lamps.every(l=>l.material.depthTest&&!l.material.depthWrite));
  }
  p.dispose();
  assert.equal(a.children.length,0);
});
