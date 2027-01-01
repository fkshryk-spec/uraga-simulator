import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,stepBoat} from '../src/dynamics.js';
import {rigDefaults,sailStep} from '../src/wind-rig.js';
import {rigVectors} from '../src/rig-vectors.js';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
function sailing(changes={},spec=ships.cadetNippon){
  const own=createBoat(spec);
  own.rig={...rigDefaults('sail'),from:90,ms:10,yard:45,...changes};
  return {own};
}

test('Suppress instruments during power, rowing, automatic assist and harbour operation',()=>{
  for(const s of [null,{}, {own:createBoat(ships.cadetGinga)},sailing({mode:'steam'}),
    sailing({mode:'oar'}),sailing({assist:true}),sailing({inPort:true})])assert.equal(rigVectors(s),null);
  assert.ok(rigVectors(sailing({mode:'mix'})));
});

test('Wind is from, all arrows point to, COG includes the current exactly once',()=>{
  const s=sailing();
  s.own.speed=4;
  s.current={vx:2,vz:-1};
  s.groundVx=1;s.groundVz=-5;
  const m=rigVectors(s);
  near(m.trueWind.deg,270);near(m.trueWind.from,90);
  near(m.apparentWind.x,-11);near(m.apparentWind.z,5);
  near(m.awa,Math.atan2(11,5)*180/Math.PI);
  near(m.ground.mag,Math.hypot(1,5));
  near(m.water.x,-1);near(m.water.z,-4);
  near(m.leeway.deg,270);near(m.leeway.mag,1);
  near(m.ground.x,m.water.x+m.current.x);near(m.ground.z,m.water.z+m.current.z);
});

test('Before the first tick, eastward ship, harbour sway, sail drift and tide share world axes',()=>{
  const s=sailing({from:0});
  Object.assign(s.own,{speed:4,heading:Math.PI/2,harbourSway:-.2,windDrive:{sway:.5}});
  s.current={vx:-1,vz:-.4};
  const m=rigVectors(s);
  near(m.heading,90);near(m.trueWind.deg,180);
  near(m.ground.x,3);near(m.ground.z,-.1);
  near(m.leeway.mag,.3);near(m.leeway.deg,180);
  near(m.apparentWind.x,-3);near(m.apparentWind.z,10.1);
  assert.ok(m.awa<0);
});

test('Sail lift is normal to apparent flow and drag is parallel on either tack',()=>{
  for(const sign of [1,-1]){
    const m=rigVectors(sailing({from:sign>0?90:270,yard:45*sign}));
    const {lift,drag,force,apparentWind:w}=m;
    assert.ok(!m.stalled&&!m.luffing&&lift.z<0&&force.z<0&&force.x*sign<0);
    near(lift.x*w.x+lift.z*w.z,0);near(drag.x*w.z-drag.z*w.x,0);
    assert.ok(drag.x*w.x+drag.z*w.z>0);
    near(force.x,lift.x+drag.x);near(force.z,lift.z+drag.z);
  }
  const run=rigVectors(sailing({from:180,yard:0}));
  near(run.lift.mag,0);near(run.drag.deg,0);
});

test('Load follows actual canvas and wind squared, including furling and non-cadet rigs',()=>{
  for(const p of [ships.cadetNippon,ships.cadetKaiwo]){
    const full=rigVectors(sailing({},p)),reduced=rigVectors(sailing({canvas:.25},p));
    const halfWind=rigVectors(sailing({ms:5},p));
    assert.equal(full.estimatedArea,false);near(full.area,2760);near(reduced.area,690);
    near(full.force.mag/4,reduced.force.mag);near(halfWind.force.mag,reduced.force.mag);
  }
  const old=sailing({mode:'steam'},{length:48.8});
  old.bakumatsu={rig:{...rigDefaults('sail'),from:90,ms:10,yard:45}};
  const estimate=rigVectors(old);
  assert.ok(estimate.estimatedArea&&estimate.area>0&&estimate.force.mag>0);
  const furled=rigVectors(sailing({canvas:0,from:15}));
  assert.equal(furled.force.mag,0);assert.ok(!furled.luffing&&!furled.stalled);
});

test('No-go sector, failed tack and slack sails have distinct flags and zero lift',()=>{
  for(const config of [{from:0},{from:45},{from:313,mode:'sail',maneuver:'failed'}]){
    const m=rigVectors(sailing(config));
    assert.ok(m.stalled&&m.luffing);assert.equal(m.lift.mag,0);assert.ok(m.force.z>=0);
  }
  const slack=rigVectors(sailing({yard:0}));
  assert.ok(!slack.stalled&&slack.luffing);near(slack.lift.mag,0);
  const calm=rigVectors(sailing({ms:0}));
  assert.ok(!calm.luffing&&!calm.stalled);
  for(const v of [calm.ground,calm.apparentWind,calm.force]){
    assert.equal(v.mag,0);assert.equal(v.deg,null);assert.equal(v.from,null);
  }
  const running=sailing({from:180});running.own.speed=10;
  assert.equal(rigVectors(running).awa,null);
});

test('Instruments do not change heading, heel, rig, or delivered steering response',()=>{
  const s=sailing(),control=structuredClone(s);
  assert.equal(rigVectors(s).rudderFactor,0);
  for(let t=0;t<120;t++){
    for(const sim of [s,control]){sailStep(sim,.1);stepBoat(sim.own,.1);}
    const m=rigVectors(s);
    near(m.heel,s.own.sailHeel*180/Math.PI);
    near(m.yard,s.own.rig.yard);
    assert.ok(m.leeway.x<0&&m.rudderFactor>0&&m.rudderFactor<=1);
  }
  assert.deepEqual(s,control);
});
