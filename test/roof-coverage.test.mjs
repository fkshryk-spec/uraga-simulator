import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Group} from '../vendor/three.module.min.js';
import {roofCoverage,selectRoofs} from '../src/roof-coverage.js';
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();

const plot=(x,z,h=7)=>[x,z,16,10,h,30];
const ring=(x,z)=>[7,x,z,-16,-10,16,-10,16,10,-16,10];
function fixture(buildings){
  const group=new Group(),land={ground:()=>3,revision:1};
  const paint=waterfront({buildings,toLocal:(x,z)=>({x,z})},group,land,{inland:()=>true});
  const step=(x,low=false)=>{
    paint({x:0,z:0},low,null,{x,z:0});
    return group.children.filter(m=>m.visible).reduce((s,m)=>s+m.count,0);
  };
  return {group,land,paint,step};
}
test('A street remains open through both LOD thresholds, even without any tall buildings',()=>{
  for(const low of [true,false]){
    const {group,step,paint}=fixture([plot(520,650),plot(586,652)]);
    assert.equal(step(0,low),2);
    const mesh=group.children[0],near=mesh.geometry,matrix=mesh.instanceMatrix.array.slice();
    for(const x of [2301,3100,4501,5400,7900]){
      assert.equal(step(x,low),2);
      assert.deepEqual(mesh.instanceMatrix.array,matrix);
    }
    assert.equal(mesh.geometry.attributes.position.count/3,14);
    const profile=mesh.geometry;
    assert.equal(step(600+(low?2300:4500)-110,low),2);
    assert.equal(mesh.geometry,profile);
    assert.equal(step(0,low),2);assert.equal(mesh.geometry,near);
    assert.equal(step(20000,low),0);
    let freed=0;
    profile.addEventListener('dispose',()=>freed++);
    paint.dispose();assert.equal(freed,1);
  }
});
test('Only accepted, intersecting roof footprints suppress offline plots, including across tile seams',()=>{
  for(const low of [true,false]){
    const {step,land}=fixture([plot(100,103),plot(145,102),plot(890,999,26)]);
    const idx=roofCoverage();land.detailedAt=idx.covers;
    assert.equal(step(5700,low),3);
    idx.add('empty',[],0,0);land.revision++;
    assert.equal(step(5700,low),3);
    idx.add('first',[ring(4,7)],96,96);land.revision++;
    assert.equal(step(5700,low),2);
    assert.ok(idx.covers(94,103));assert.ok(!idx.covers(94,118));
    idx.add('second',[ring(100,103),ring(890,999)],0,0);land.revision++;
    assert.equal(step(5700,low),1);
    idx.drop('first');land.revision++;
    assert.equal(step(5700,low),1);
    idx.drop('second');land.revision++;
    assert.equal(step(5700,low),3);
  }
});
test('Concave footprint does not replace a house in its bounding box cutout',()=>{
  const idx=roofCoverage();
  idx.add(1,[[10,0,0,0,0,40,0,40,10,10,10,10,40,0,40]],-330000,1880000);
  assert.ok(idx.covers(-329998,1880017));assert.ok(!idx.covers(-329985,1880015));
});
test('Street sampling protects the landmark while reserving room for other occupied blocks',()=>{
  const rows=Array.from({length:40},(_,i)=>({row:ring(i,2),score:80-i}));
  rows.push({row:ring(860,706),score:4});
  const chosen=selectRoofs(rows,28);
  assert.equal(chosen.length,7);assert.equal(chosen[0].score,80);
  assert.ok(chosen.some(r=>r.score===4));
});

test('Vector fallback separates town, industry, trees and roads and skips tunnel strokes',async t=>{
  const {sceneryFeatures}=await import('../src/watch-vector.js');
  class Path {
    lines=0;
    moveTo(){}
    closePath(){}
    lineTo(){this.lines++;}
  }
  const prev=globalThis.Path2D;
  t.after(()=>{if(prev)globalThis.Path2D=prev;else delete globalThis.Path2D;});
  globalThis.Path2D=Path;
  const str=s=>Array.from(new TextEncoder().encode(s));
  const bytes=(k,a)=>[k*8+2,a.length,...a];
  const layer=(name,value,tunnel=false)=>{
    const tags=tunnel?[0,0,1,1]:[0,0];
    const shape=[9,2,2,18,16,0,0,16,15];
    const feature=[...bytes(2,tags),24,name==='transportation'?2:3,...bytes(4,shape)];
    return bytes(3,[...bytes(1,str(name)),...bytes(2,feature),...bytes(3,str('class')),
      ...bytes(4,bytes(1,str(value))),...bytes(3,str('brunnel')),...bytes(4,bytes(1,str('tunnel')))]);
  };
  const buf=new Uint8Array([...layer('landuse','industrial'),...layer('landuse','residential'),
    ...layer('landcover','wood'),...layer('transportation','minor'),...layer('transportation','primary',true)]);
  const roads={street:new Path(),main:new Path(),town:new Path(),wood:new Path()},industry=new Path();
  assert.equal(sceneryFeatures(buf,true,industry,null,roads).outlines.length,0);
  for(const path of [roads.street,roads.wood,roads.town,industry])assert.equal(path.lines,2);
  assert.equal(roads.main.lines,0);
});
