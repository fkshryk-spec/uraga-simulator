import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import plan from '../data/rescue-turns.json' with {type:'json'};
import {startRecovery,stepRecovery,relative,nextOrder,finishRecovery,entrySpeed,eligible,deg} from '../src/rescue.js';
import {KNOT} from '../src/dynamics.js';

import {startSim,advanceFrame} from '../src/simulation.js';
test('The normal helm loop advances the exercise with valid simulated weather and chart positions',()=>{
  for(const ship of Object.keys(plan)){
    const sim=startSim(ships,{features:[]},{},'free');
    const r=startRecovery(sim,{ship,side:1,method:'A',epoch:Date.now()});
    for(let i=0;i<10;i++)advanceFrame(sim,.1,5);
    assert.ok(r.mark&&r.metrics.distance>0&&Number.isFinite(r.metrics.rel),ship);
    assert.ok(Number.isFinite(sim.current.station.lat)&&Number.isFinite(sim.feed.weather.lon));
    assert.equal(sim.traffic.length,0);
    assert.equal(sim.ended,null);
  }
});
import {commandHelm,commandSpeed} from '../src/orders.js';
test('Coastal 499 can recover the dummy under power without any position or velocity override',()=>{
  const sim=startSim(ships,{features:[]},{},'free');
  const r=startRecovery(sim,{ship:'coastal499',epoch:Date.UTC(2026,11,30,3),side:1,method:'A'});
  const b=sim.own;
  advanceFrame(sim,4.16);
  commandHelm(b,35);commandSpeed(b,0);advanceFrame(sim,8);commandSpeed(b,10);
  let phase=0;
  for(let i=0;i<3400&&!r.done;i++){
    if(!phase&&r.turn>=241){commandSpeed(b,-5);phase=1;}
    if(b.helm&&r.turn>=280)commandHelm(b,0);
    if(phase===1&&b.speed<=.85){commandSpeed(b,0);phase=2;}
    advanceFrame(sim,.125);
  }
  assert.equal(r.done,'recovered');
  assert.ok(!r.events.contact&&!r.events.screw);
  assert.ok(r.metrics.atLadder);
});
const exercise=(cfg={})=>{
  const sim={ships,time:0,traffic:[{}]};
  const r=startRecovery(sim,{ship:'coastal499',side:1,method:'A',epoch:0,...cfg});
  assert.equal(sim.traffic.length,0);
  stepRecovery(sim,.01);
  assert.ok(!r.mark);
  sim.time=4;
  stepRecovery(sim,.01);
  return sim;
};
test('All eligible hulls have two measured pairs of cues with finite residuals',()=>{
  for(const [key,p] of Object.entries(ships)){
    if(!eligible(key))continue;
    assert.ok(entrySpeed(p)>0&&entrySpeed(p)<=p.maxKnots&&entrySpeed(p)<=(p.serviceKnots??Infinity));
    assert.equal(plan[key].length,2);
    for(const row of plan[key])assert.ok(row.length===6&&row.every(Number.isFinite),key);
  }
});
test('Right and left drills point the helm towards the release and use a fixed mark while objects drift',()=>{
  for(const side of [-1,1]){
    const sim=exercise({side}),r=sim.rescue;
    const fixed={...r.mark},dx=r.dummy.x;
    assert.equal(Math.sign(r.metrics.side),side);
    sim.time+=1;stepRecovery(sim,1);
    assert.deepEqual(r.mark,fixed);
    assert.ok(r.dummy.x>dx);
    assert.ok(r.ring.vx!==r.dummy.vx&&r.marker.vx!==r.ring.vx);
    assert.equal(r.hold,0);
  }
});
test('Williamson cue latches opposite helm after the first swing in either direction',()=>{
  for(const side of [-1,1]){
    const sim=exercise({method:'W',side}),r=sim.rescue;
    assert.ok(nextOrder(r).opposite);sim.own.z-=200;sim.own.helm=side*35;stepRecovery(sim,.01);
    for(const yaw of [r.reverse+3,0,-120,r.mid-181]){
      sim.own.heading=yaw*side*deg;sim.time+=1;stepRecovery(sim,.1);
      assert.ok(nextOrder(r).second);
    }
    assert.ok(nextOrder(r).center);
    assert.ok(Number.isFinite(r.advance)&&Number.isFinite(r.transfer));
    finishRecovery(sim,'exit');assert.equal(r.match,'W');
  }
});
test('Scharnow delayed report uses each hull calibration, then reverses through reciprocal plus lead',()=>{
  const turns=new Set();
  for(const ship of Object.keys(plan))for(const side of [-1,1]){
    const sim=exercise({ship,method:'S',side}),r=sim.rescue;
    const report=nextOrder(r);
    assert.ok(report.runIn>=ships[ship].length*2&&report.heading===0);
    sim.own.z-=report.runIn+1;stepRecovery(sim,.01);
    assert.ok(nextOrder(r).opposite);
    assert.ok(r.reverse>180+r.mid&&r.mid>0);
    turns.add(r.reverse);
    sim.own.helm=side*30;stepRecovery(sim,.01);
    for(const yaw of [150,r.reverse+2,r.reverse+22,181+r.mid,179+r.mid,180]){
      sim.own.heading=yaw*side*deg;sim.time+=1;stepRecovery(sim,.01);
      const cue=nextOrder(r);
      if(yaw===150){assert.ok(!cue.second);continue;}
      assert.ok(cue.second);
      assert.equal(cue.heading,180+side*r.mid);
      assert.equal(cue.center,yaw<180+r.mid);
    }
    finishRecovery(sim,'exit');assert.equal(r.match,'S');
  }
  assert.ok(turns.size>6);
});
test('a running thruster is not neutral at the recovery ladder',()=>{
  const sim=exercise(),b=sim.own,r=sim.rescue;
  b.throttle=b.thrust=0;
  b.docking={order:{bow:0},actual:{bow:.5}};
  assert.ok(!relative(b,r.dummy,r.dummy.vx,r.dummy.vz).neutral);
  b.docking.actual.bow=0;
  assert.ok(relative(b,r.dummy,r.dummy.vx,r.dummy.vz).neutral);
});
test('Contact speed and propeller zone are distinct',()=>{
  for(const [speed,along,reason] of [[3,0,false],[3.01,0,'contact'],[0,-.448,'screw']]){
    const sim=exercise(),r=sim.rescue,b=sim.own;
    Object.assign(r.dummy,{x:b.x,z:b.z-along*b.spec.length});
    sim.groundVx=r.dummy.vx;sim.groundVz=r.dummy.vz-speed*KNOT;
    stepRecovery(sim,.01);
    assert.equal(r.done,reason);
  }
});
test('An actual return, neutral, correct ladder gap and five consecutive seconds under 0.5 kt are necessary',()=>{
  const sim=exercise(),r=sim.rescue,b=sim.own;
  sim.groundVx=r.dummy.vx;sim.groundVz=r.dummy.vz;
  assert.equal(relative(b,r.dummy,sim.groundVx,sim.groundVz).atLadder,false);
  b.throttle=b.thrust=b.speed=0;
  assert.equal(relative(b,r.dummy,sim.groundVx,sim.groundVz).neutral,true);
  const tick=()=>{sim.time+=.1;b.x+=sim.groundVx*.1;b.z+=sim.groundVz*.1;stepRecovery(sim,.1);};
  for(let i=0;i<60;i++)tick();
  assert.equal(r.hold,0);r.separated=true;
  for(let i=0;i<49;i++)tick();
  b.x-=6;tick();assert.equal(r.hold,0);b.x+=6;
  assert.equal(relative(b,r.dummy,sim.groundVx,sim.groundVz+KNOT*.51).atLadder,false);
  for(let i=0;i<49;i++)tick();
  assert.equal(r.done,false);tick();assert.equal(r.done,'recovered');
});
