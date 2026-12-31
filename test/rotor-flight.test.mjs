import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parked,flightLimits,openWater,harbourCeiling,order,stepFlight} from '../src/rotor-flight.js';

const conditions={range:5500,wind:3,from:0,heading:0,vx:0,vz:-5,roll:0,pitch:0,wave:1,day:1,visibility:9000};
const clear=flightLimits(conditions);

test('missing shore, piers, mooring and anchoring prevent a launch',()=>{
  const sim={mode:'north',own:{x:0,z:0}};
  assert.equal(openWater(sim),0);
  sim.coast={bounds:[-6000,-6000,6000,6000],nearbyEdges:()=>[{x:-45,z:1100,u:12,v:1100}]};
  assert.equal(openWater(sim),1100);
  assert.equal(openWater({...sim,mode:'yoshikura'}),0);
  assert.equal(openWater({...sim,west:{}}),0);
  for(const field of ['mooring','berthFace','anchor','tender','ended']){
    assert.equal(openWater({...sim,[field]:{}}),0);
  }
  assert.equal(order(parked(),flightLimits({...conditions,range:openWater(sim)}),'cruise'),false);
});

test('display gates handle relative wind direction, motion, fog and a coastline approach',()=>{
  assert.equal(clear.speed,8);
  for(const [value,block] of [[{roll:.1},'motion'],[{pitch:.04},'motion'],[{wave:3},'motion'],[{wind:20},'wind'],[{wind:13,from:180},'wind'],[{visibility:700},'fog'],[{range:2100},'coast']]){
    assert.equal(flightLimits({...conditions,...value}).block,block);
  }
  const q=parked();
  assert.ok(order(q,clear,'orbit'));
  stepFlight(q,clear,60);
  assert.equal(q.knots,80);
  stepFlight(q,{...clear,range:3000,ceiling:60},10);
  assert.ok(q.returning);assert.equal(q.y,60);
  stepFlight(q,{...clear,range:1600,block:'coast'},1);
  assert.equal(q.phase,'park');assert.ok(q.suspended);
});

test('day, night and reduced visibility follow different finals; touchdown waits for the deck',()=>{
  for(const [task,weather,expected,aft] of [['orbit',{},80,false],['search',{day:0},35,true],['cruise',{visibility:2000},115,true]]){
    const q=parked(),lim=flightLimits({...conditions,...weather});
    assert.ok(order(q,lim,task));
    stepFlight(q,lim,20);assert.ok(q.x<0);
    stepFlight(q,lim,60);assert.equal(q.knots,expected);assert.ok(Math.abs(q.y-91.44)<.01);
    assert.ok(order(q,lim,task));
    const seen=new Set();
    for(let i=0;i<200&&q.phase!=='hover';i++){stepFlight(q,lim,1);seen.add(q.phase);}
    assert.ok(seen.has('final'));assert.equal(q.aft,aft);assert.equal(q.phase,'hover');
    stepFlight(q,{...lim,block:'wind'},20);assert.equal(q.phase,'hover');
    stepFlight(q,lim,26);assert.equal(q.phase,'park');assert.equal(q.y,0);
  }
});

test('The scenery cap covers the nearby circuit without changing offshore speed or allowing a port launch',()=>{
  const height=harbourCeiling({x:100,z:-4550});
  assert.equal(height,60);
  const limited=flightLimits({...conditions,sceneryHeight:height}),q=parked();
  assert.equal(order(q,limited,'orbit'),true);
  stepFlight(q,limited,100);
  assert.equal(q.knots,80);
  assert.equal(q.y,60);
  assert.equal(flightLimits({...conditions,sceneryHeight:height,range:2200}).block,'coast');
  assert.equal(harbourCeiling({x:50,z:7500}),clear.ceiling);
});
