import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {waterFinish} from '../src/quay-water.js';

const eye={x:0,y:6,z:0};
test('water finish · separate switches, no depth lookups while off, no update per frame',()=>{
  let samples=0;
  const fx=waterFinish(T,()=>{samples++;return 8;});
  const u=fx.uniforms,flags=u.waterFinish.value,tile=u.bedLight.value;
  fx.update(undefined,eye);
  assert.deepEqual(flags.toArray(),[0,0,0,0]);
  fx.update({sparkle:true},eye);
  assert.deepEqual(flags.toArray(),[1,0,0,0]);
  fx.update({depthColor:true},{...eye,y:850});
  assert.equal(samples,0);
  fx.update({depthColor:true},eye);
  assert.deepEqual(flags.toArray(),[0,1,0,0]);
  const n=tile.image.width*tile.image.height;
  assert.equal(samples,n);
  assert.equal(tile.image.data.byteLength,n*2);
  for(let i=0;i<100;i++)fx.update({sparkle:true,depthColor:true},{...eye,x:i});
  assert.deepEqual(flags.toArray(),[1,1,0,0]);
  assert.equal(samples,n);
  assert.equal(tile.version,1);
  fx.update({depthColor:false},{...eye,x:300});
  assert.equal(samples,n);
  assert.equal(flags.x+flags.y,0);
  fx.update({depthColor:true},{...eye,x:300});
  assert.equal(samples,n*2);
  assert.equal(tile.version,2);
  assert.equal(flags.z,256);
  let disposed=false;
  tile.addEventListener('dispose',()=>{disposed=true;});
  fx.dispose();assert.equal(disposed,true);
});

test('water finish · unknown, dry and invalid depths remain untinted, and deep samples stay valid',()=>{
  const values=[null,undefined,NaN,0,-4,Infinity,1,11,900];
  let i=0;
  const fx=waterFinish(T,()=>values[i++]);
  fx.update({depthColor:true},eye);
  const u=fx.uniforms,bytes=u.bedLight.value.image.data;
  assert.ok(!bytes.slice(0,12).some(Boolean));
  assert.ok(bytes[12]>bytes[14]&&bytes[14]>bytes[16]);
  assert.deepEqual([...bytes.slice(13,18)],[255,94,255,0,255]);
  fx.update({depthColor:true,sparkle:true},{...eye,x:3000});
  assert.deepEqual(u.waterFinish.value.toArray().slice(0,2),[1,0]);
});

test('water finish · Tokyo Bay colour uses varying grid samples with valid holes',()=>{
  const fx=waterFinish(T);
  fx.update({depthColor:true},eye);
  const {bedLight,waterFinish:status}=fx.uniforms;
  assert.equal(status.value.y,1);
  const bytes=bedLight.value.image.data;
  const light=bytes.filter((v,i)=>!(i%2)&&bytes[i+1]>0);
  assert.ok(light.length>0&&light.length<bytes.length/2);
  assert.ok(Math.min(...light)<Math.max(...light));
});
