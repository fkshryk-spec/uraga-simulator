import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {newVoyage} from '../src/world-voyage.js';
import {camera,mercator,latitude,metres,dx} from '../src/watch-geo.js';
import {visibleHulls,pickHull} from '../src/watch-vessels.js';

test('world departure covers the expected distance at different latitudes and wraps longitude',()=>{
  for(const lat of [1.23,35.22,65]){
    const origin=mercator(179.999,lat);
    const run=newVoyage(ships.container,origin,90);
    run.update(60);
    assert.ok(run.own.x<.01&&run.own.x>=0);
    const east=dx(run.own.x-origin.x)*metres(lat);
    assert.ok(Math.abs(east-10*1852/60)<2);
    assert.ok(Math.abs(latitude(run.own.y)-lat)<.00001);
    assert.equal(run.own.length,200);
  }
});
test('world orders use ship dynamics without applying Uraga route speed or altering another boat',()=>{
  const start=mercator(103.814,1.227);
  const run=newVoyage(ships.container,start,0),other=newVoyage(ships.container,start,0);
  run.speed(21.5);
  run.update(1200);
  assert.ok(run.own.sog>12);
  run.helm(15);run.update(20);
  assert.ok(run.own.heading>0&&run.own.heading<180);
  assert.equal(other.own.heading,0);assert.equal(other.own.sog,10);
  assert.equal(other.own.x,start.x);
  const at={...run.own};run.update(0);assert.deepEqual(run.own,at);
});
test('the overview preserves large fleets and the picked identity',()=>{
  const center=mercator(103.814,1.227);
  const scene=camera({...center,zoom:12,bearing:0,tilt:0},1440,800);
  const fleet=Array.from({length:657},(_,i)=>({id:i,x:center.x+(i%30)*.000006,y:center.y+Math.floor(i/30)*.000006,lat:1.227,length:200,beam:31,heading:90}));
  const hits=visibleHulls(scene,fleet);
  assert.equal(hits.length,657);
  assert.equal(pickHull(hits,720,400,4),fleet[0]);
});
