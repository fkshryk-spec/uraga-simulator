import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {KNOT} from '../src/units.js';
import {assessTraffic} from '../src/auto-avoid.js';
import {setAutomatic} from '../src/auto-steering.js';
import {startWest} from '../src/western.js';
import {fallbackTraffic} from '../src/feeds.js';
import {installScene} from '../src/departure-traffic.js';
import {startSim,makeCoast,advanceFrame} from '../src/simulation.js';

function testOrder(target,extra={},mode='avoid'){
  const spec={length:75,beam:14};
  const t={id:'one',spec,x:1000,z:-1000,dx:-5,dz:0,active:true,...target};
  const sim={own:{spec,x:0,z:0,heading:0,speed:5},dx:0,dz:-5,time:0,traffic:[t],...extra};
  return assessTraffic(sim,{mode,course:0,speed:5/KNOT});
}

test('A crossing assessment uses ground vectors and returns bearings, ranges and relative speed',()=>{
  const p=testOrder({});
  assert.equal(p.kind,'crossing');
  assert.equal(p.target,'one');
  assert.equal(p.tcpa,200);
  assert.equal(p.cpa,0);
  assert.equal(p.bearing,45);
  assert.equal(p.range,Math.hypot(1000,1000));
  assert.equal(p.relativeSpeed,Math.hypot(5,5)/KNOT);
  assert.ok(p.turn>0);
  assert.match(p.reason[0],/右舷/);
  assert.match(p.reason[1],/Starboard/);
  const stop=testOrder({},{coast:{ground:()=>true}});
  assert.equal(stop.turn,0);
  assert.ok(stop.knots<p.knots);
  assert.equal(testOrder({},{},'route'),null);
  assert.equal(testOrder({},{},'hold'),null);
});

test('Zero forward command still checks the actual sideways motion during berthing',()=>{
  const spec={length:79,beam:14};
  const sim={own:{spec,x:0,z:0,heading:0,speed:0},dx:.5,dz:0,time:0,
    traffic:[{id:'berth',x:80,z:0,dx:0,dz:0,spec,heading:0,active:true}]};
  const p=assessTraffic(sim,{mode:'berth',course:0,speed:0});
  assert.equal(p.knots,0);
  assert.equal(p.turn,0);
  assert.equal(p.tcpa,160);
});

test('A port crossing is stand-on unless close quarters or a special status applies',()=>{
  const port={x:-1000,dx:5};
  assert.equal(testOrder(port),null);
  for(const [navStatus,type] of [[3,'restricted'],[7,'fishing'],[8,'sailing']]){
    const p=testOrder({...port,navStatus});
    assert.equal(p.type,type);
    assert.ok(p.knots<5/KNOT);
  }
  const urgent=testOrder({x:-150,z:-150,dx:5});
  assert.equal(urgent.emergency,true);
  assert.equal(urgent.knots,0);
  const lane=testOrder({...port,zone:{id:'uraga',crossing:false}},{zone:{id:'uraga',crossing:true}});
  assert.equal(lane.kind,'route-crossing');
  assert.equal(lane.turn,0);
  assert.ok(lane.knots<5/KNOT);
});

test('Follow slower traffic, respect stopped vessels and ignore missing reports or inactive markers',()=>{
  const ahead={x:0,dx:0,dz:-2};
  const p=testOrder(ahead);
  assert.equal(p.kind,'overtaking');
  assert.ok(p.knots<2/KNOT);
  assert.equal(testOrder({...ahead,z:1000,dz:-7}),null);
  const overtaken=testOrder({...ahead,z:90,dz:-7});
  assert.equal(overtaken.kind,'overtaken');
  assert.ok(overtaken.emergency&&overtaken.turn>0&&overtaken.knots===5/KNOT);
  assert.equal(testOrder({...ahead,dz:0}).knots,0);
  const wide={x:120,dx:0,dz:0,spec:{length:364,beam:50}};
  assert.equal(testOrder({...wide,heading:0}),null);
  assert.equal(testOrder({...wide,heading:Math.PI/2}).knots,0);
  assert.equal(testOrder({active:false}),null);
  assert.equal(testOrder({reference:true}),null);
  assert.equal(testOrder({observed:true},{feed:{snapshot:{features:[{id:'one',properties:{sog:7}}]}}}),null);
});

// No steering or position injection after departure. Measure actual
// centre-to-centre ranges separately from the predicted CPA in the log.
function transit(sim){
  sim.driftOff=true;
  assert.ok(setAutomatic(sim,'avoid'));
  const s=sim.automatic;
  let range=Infinity,crossed=false,off=0,recovered=false;
  while(sim.time<5000&&!sim.ended&&!sim.west?.arrived&&sim.automatic){
    assert.ok(advanceFrame(sim,.05,20)>0);
    for(const t of sim.traffic)if(t.active)range=Math.min(range,Math.hypot(t.x-sim.own.x,t.z-sim.own.z));
    crossed||=!!sim.west?.channelRule?.crossing;
    off=Math.max(off,s.offset);
    if(!s.danger&&s.log.length&&s.offset<30)recovered=true;
    assert.ok(!sim.zone?.wrong);
  }
  assert.equal(s.interventions,0);
  return {s,range,crossed,recovered,off};
}

for(const scene of ['meeting','closeMeeting'])test('Uraga transit · '+scene,()=>{
  const sim=startSim(ships,{features:[]},makeCoast(coast),'north');
  installScene(sim,scene);
  const {s,range,recovered,off}=transit(sim);
  assert.equal(sim.ended,'passed');
  assert.ok(off<240);
  if(scene==='meeting'){
    assert.ok(range>700);
    assert.equal(s.log.length,0);
  }else{
    const first=s.log[0];
    assert.equal(first.kind,'head-on');
    assert.ok(first.turn>=15);
    assert.ok(first.cpa<55&&range>200&&range<300);
    assert.ok(recovered);
  }
});

test('A stopped contact keeps the brake order below steerage speed until the track clears',()=>{
  const sim=startSim(ships,{features:[]},makeCoast(coast),'north');
  sim.driftOff=true;
  installScene(sim,'catching');
  const t=sim.traffic[0],b=sim.own;
  // Only the other vessel receives scripted changes in this exercise.
  Object.assign(t,{x:b.x,z:b.z-1500,speed:0,normal:0,dx:0,dz:0});
  assert.ok(setAutomatic(sim,'avoid'));
  const s=sim.automatic;
  advanceFrame(sim,5);
  assert.ok(b.throttle<0);
  advanceFrame(sim,245);
  assert.ok(!sim.ended&&t.active&&b.speed<KNOT&&b.speed>=0);
  assert.equal(b.throttle,0);
  assert.equal(s.targetKnots,0);
  assert.equal(s.danger.kind,'stationary');
  Object.assign(t,{heading:Math.PI/2,baseHeading:Math.PI/2,speed:4,normal:4/KNOT,dx:4,dz:0});
  advanceFrame(sim,60);
  assert.ok(t.active&&b.speed>KNOT&&b.steady&&s.targetKnots>0);
  assert.ok(!sim.ended&&s.interventions===0);
});

for(const part of [183,184,185,186])test('Ise Bay · simulated traffic and real course guidance '+part,()=>{
  const sim=startWest(ships,'irago','ferry73','archive',part);
  fallbackTraffic(sim,sim.traffic);
  const {s,crossed,range,recovered,off}=transit(sim);
  assert.ok(sim.west.arrived&&crossed&&!sim.ended&&!sim.west.channelRule);
  assert.ok(off<160&&range>360);
  if(part>=185){
    assert.equal(new Set(s.log.map(p=>p.target)).size,2);
    assert.ok(s.log.every(p=>p.kind==='route-crossing'&&p.turn===0&&p.knots<=5));
    assert.ok(s.log[0].cpa<310&&range>500);
    assert.ok(recovered);
  }
});
