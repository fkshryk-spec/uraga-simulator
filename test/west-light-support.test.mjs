import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {westCoast} from '../src/western.js';
import {westernMarks} from '../src/west-marks.js';
import {towerDimensions} from '../src/aid-profile.js';
import {inside} from '../src/zones.js';
const h=registerHooks({resolve(id,c,n){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:n(id,c);
}});
const {westLand}=await import('../src/west-land.js');
const {addMarks}=await import('../src/marks.js');
h.deregister();
const {geography,index}=westCoast();

test('Breakwater footings follow fixed lights and never enter targeting or the coastline',()=>{
  const g=new T.Group(),root=new T.Scene();
  const positions=westernMarks.map(m=>[m.x,m.z,m.focusHeight,m.light?.period,index.inland(m.x,m.z)]);
  addMarks(g,null,westernMarks,false,root,'navigationWest',index);
  const all=g.children.filter(o=>o.userData.footings);
  assert.ok(all.length>0);
  const unique=new Set();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const o of all){
    assert.ok(g.userData.fixedMarks.includes(o));
    assert.ok(g.userData.aidModels.some(a=>a.mesh===o));
    assert.ok(!o.userData.aidTargets);
    for(const [i,p] of o.userData.footings.entries()){
      assert.ok(!unique.has(p.m));unique.add(p.m);
      assert.equal(index.inland(p.x,p.z),false);
      assert.equal(p.m.type,'lighthouse');
      assert.ok(p.top>.22&&p.top<=7.22);
      ray.ray.origin.set(p.x,100,p.z);
      const surface=ray.intersectObject(o).find(v=>v.instanceId===i);
      assert.ok(surface&&Math.abs(surface.point.y-p.top)<.001);
    }
  }
  assert.equal(unique.size,300);
  assert.deepEqual(westernMarks.map(m=>[m.x,m.z,m.focusHeight,m.light?.period,index.inland(m.x,m.z)]),positions);
});

test('Headland insets retain documented elevations and leave the leading pair on solid ground',()=>{
  const patches=geography.elevation.headlands.patches;
  assert.ok(patches.length>=50);
  for(const p of patches){
    assert.equal(p.w*p.h,p.half.length);
    assert.equal(p.stride,8);
    assert.ok(!p.pad);
    assert.ok(p.half.every(v=>Number.isInteger(v)&&v>=-1));
  }
  const lamps=westernMarks.filter(m=>m.source==='NGA · M 5340.10'||m.name==='No 1 Range, front'&&m.lon===130.9118);
  assert.equal(lamps.length,2);
  const {x,z}=lamps[0];
  const polygons=geography.polygons.filter(r=>lamps.some(m=>inside(m,r.map(([x,z])=>({x,z})))));
  const land=westLand(new T.Scene(),{...geography,polygons});
  land({position:{x,z,y:10}},{x,z},true,false);
  for(const m of lamps)assert.ok(Math.abs(land.ground(m.x,m.z)-towerDimensions(m).y)<7);
  land.dispose();
});
