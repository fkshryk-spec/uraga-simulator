import test from 'node:test';
import assert from 'node:assert/strict';
import {walkRing,shoreIndex,meshRisk,probeDEM,rasterize} from '../scripts/audit-coastal-landmarks.mjs';

test('shore matching projects to edges, including bucket crossings, not just registered points',()=>{
  const index=shoreIndex();
  index.add('coast',[130,30],[130.5,30]);
  assert.equal(index.nearest(130.123,29.999),'coast');
  assert.equal(index.nearest(130.123,29.998),null);
  assert.equal(index.nearest(130.503,30),null);
  index.add('bay',[130.13,29.998],[130.13,30.02]);
  assert.equal(index.nearest(130.13,30.001),'bay');
});

test('N03 sampling retains total length even along a sparsely digitised coast',()=>{
  const edges=[];
  walkRing([[139,35],[139,35],[139,35.013],[139,35]],(x,y,l)=>edges.push({x,y,l}));
  assert.equal(edges.length,6);
  assert(edges.every(a=>a.l<=500&&a.l>0));
  assert(Math.abs(edges.reduce((s,a)=>s+a.l,0)-2*.013*111195)<1e-5);
});

test('native elevation interpolation accepts irregular descending latitudes and rejects out-of-grid samples',()=>{
  const g={lon:[140,141,143],lat:[36,35,31],h:[40,50,60,30,40,50,10,20,30]};
  assert.equal(probeDEM(g,142,33),35);
  assert.equal(probeDEM(g,143,31),30);
  assert.equal(probeDEM(g,139,34),null);
});

test('offshore thresholds distinguish no land, low terrain, percentage and absolute limits',()=>{
  assert.equal(meshRisk(0,0),'13km内に地形正頂点なし');
  assert.equal(meshRisk(50,11),'低平・現況確認');
  assert.equal(meshRisk(100,75),'格子差小・実景未照合');
  assert.equal(meshRisk(100,74),'最高点差大');
  assert.equal(meshRisk(500,411),'格子差小・実景未照合');
  assert.equal(meshRisk(500,591),'最高点差大');
});

test('projection keeps the closer surface regardless of triangle order and eliminates triangles behind the camera',()=>{
  const m=[1,0,0,0,0,1,0,0,0,0,0,-1,0,0,0,0];
  const p=[-1,-1,-1,1,-1,-1,-1,1,-1, -2,-2,-2,2,-2,-2,-2,2,-2, -1,-1,1,1,-1,1,-1,1,1];
  const near=rasterize(p,[0,1,2,5,4,3],m,4,4);
  const far=rasterize(p,[3,4,5],m,4,4);
  assert.equal(near[12],1);assert.equal(far[12],.5);
  assert.deepEqual(near,rasterize(p,[3,4,5,0,1,2],m,4,4));
  assert(rasterize(p,[6,7,8],m,4,4).every(v=>v===0));
});

import * as T from '../vendor/three.module.min.js';
import {captureProjection} from '../scripts/audit-coastal-landmarks.mjs';

test('stored ship camera reprojects physical pixels with native desktop/mobile shifts and sub-viewports',()=>{
  for(const [w,h,dy,W,H] of [[1360,768,53,1196,675],[844,390,31,742,343]]){
    const c=new T.PerspectiveCamera(55,w/h,.075,40000),origin={x:-850000,z:1729000};
    c.position.set(origin.x+400,12,origin.z+1000);
    c.lookAt(origin.x,32,origin.z);
    c.setViewOffset(w,h,0,dy,w,h);c.updateMatrixWorld();
    const frame={css:[w,h],drawingBuffer:[W,H],res:[W,H],view:c.view,
      projectionMatrix:c.projectionMatrix.toArray(),matrixWorldInverse:c.matrixWorldInverse.toArray(),
      cam:[...c.position.toArray(),...c.quaternion.toArray(),c.fov]};
    for(const viewport of [[0,0,W,H],[10,15,W-100,H-40]]){
      const [x,y,a,b]=viewport;
      const m=new T.Matrix4().fromArray(captureProjection(T,{...frame,viewport},origin));
      const q=new T.Vector3(0,32,0).applyMatrix4(m);
      assert.ok(Math.abs((1+q.x)*W/2-(x+a/2))<1e-6);
      assert.ok(Math.abs((1-q.y)*H/2-(H-y-b/2-dy*b/h))<1e-6);
      for(const key of ['matrixWorldInverse','projectionMatrix','view','drawingBuffer','viewport']){
        const bad={...frame,viewport};delete bad[key];
        assert.throws(()=>captureProjection(T,bad,origin));
      }
    }
  }
});
