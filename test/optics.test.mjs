import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {TICK,MAJOR,tickLength,milPixel,opticFov,rangeByLength,rangeByMil,canUseWing} from '../src/optics.js';

test('Reticle · 5 mrad minor ticks, 10 mrad major ticks, true angular projection',()=>{
  assert.deepEqual([TICK,MAJOR],[5,10]);
  for(const angle of [-35,-15,-5,5,15,35])assert.equal(tickLength(angle)*2,tickLength(angle+5));
  const focal=(deg,h)=>h/2/Math.tan(deg*Math.PI/360);
  for(const mag of [7,20])for(const h of [390,720,900,1440])for(const base of [54,55]){
    const f=focal(opticFov(base,mag),h);
    assert.ok(Math.abs(f/focal(base,h)-mag)<1e-10);
    for(const m of [-50,-10,-5,5,10,50])assert.ok(Math.abs(1000*Math.atan(milPixel(m,f)/f)-m)<1e-9);
  }
});
test('Reticle · known height, flat-sea dip and aspect corrected length',()=>{
  assert.equal(rangeByMil(10,40),250);
  assert.equal(rangeByMil(11.42,10),1142);
  for(const bad of [0,-1,NaN,Infinity]){
    assert.equal(rangeByMil(10,bad),null);
    assert.equal(rangeByMil(bad,10),null);
  }
  assert.equal(rangeByLength(100,30,300,50),2000);
  assert.ok(Math.abs(rangeByLength(100,20,350,50)-1000)<1e-9);
  for(const b of [90,270,NaN,-1,380])assert.equal(rangeByLength(100,90,b,20),null);
});
test('Wing position follows eligible hulls only',()=>{
  const ids=Object.keys(ships).filter(k=>canUseWing(ships[k])).sort();
  assert.deepEqual(ids,['asev','escort','escort133','escort161','escort248']);
});
