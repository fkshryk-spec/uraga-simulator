import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KNOT} from '../src/units.js';
import {assessTraffic} from '../src/auto-avoid.js';
import {setAutomatic,manualControl} from '../src/auto-steering.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {startSim,makeCoast,advanceFrame,setWater} from '../src/simulation.js';
import {validTrafficScene,installScene} from '../src/departure-traffic.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

function sample(x=1000,extra={}){
  const spec={length:95,beam:15};
  const t={id:1,x,z:-1000,spec,dx:x>0?-5:5,dz:0,...extra};
  const sim={own:{x:0,z:0,heading:0,speed:5,spec},dx:0,dz:-5,time:0,traffic:[t]};
  const s={mode:'avoid',speed:5/KNOT,course:0};
  return {sim,s,t,run:()=>{sim.time++;return assessTraffic(sim,s);}};
}

test('A crossing turn keeps the original reference even as the route controller tries to undo it',()=>{
  const {s,t,run}=sample();
  const start=run();
  assert.ok(start.turn>=15);
  for(const course of [354,348,340,336]){
    s.course=course;
    const d=run();
    assert.equal(d.kind,'crossing');
    assert.equal(d.heading,start.heading);
    assert.equal(d.turn,start.turn);
    assert.equal(d.side,'starboard');
  }
  Object.assign(t,{x:-620,z:410});
  assert.equal(run(),null);
});

test('Reject a crossing ahead of the bow even when ignoring the sign would give a large CPA',()=>{
  // An oblique target on the starboard bow. Steering options are obstructed.
  const {run,sim}=sample(180,{z:-150,dx:-5});
  sim.coast={ground:()=>true};
  const d=run();
  assert.equal(d.turn,0);
  assert.equal(d.knots,0);
  assert.equal(d.phase,'stop');
});

test('A ship from port not taking action triggers cooperation, with no turn to port',()=>{
  const {s,t,run}=sample(-1000);
  assert.equal(run(),null);
  assert.equal(s.standOn.role,'stand-on');
  assert.equal(s.standOn.reduction,0);
  for(const d of [430,300,150]){
    t.x=t.z=-d;
    const p=run();
    assert.equal(p.role,'assist');
    assert.ok(p.turn>=0&&p.knots<s.speed);
  }
  assert.equal(run().knots,0);
});

test('A ship type or 200 m length alone does not determine right of way',()=>{
  for(const spec of [{model:'fishing',length:16,beam:5},{model:'sail',length:22,beam:6},{length:240,beam:31}]){
    const {s,run}=sample(-1000,{spec,navStatus:0});
    assert.equal(run(),null);
    assert.equal(s.standOn.role,'stand-on');
  }
  for(const navStatus of [3,7,8])assert.equal(sample(-1000,{navStatus}).run().role,'give-way');
});

test('Crossing a fairway yields to traffic from port, unless treated as wrong-way',()=>{
  const {sim,t,s,run}=sample(-1000,{zone:{id:'uraga',crossing:false}});
  sim.zone={id:'uraga',crossing:true};
  t.zone.wrong=true;
  assert.equal(run(),null);
  t.zone.wrong=false;
  const d=run();
  assert.equal(d.kind,'route-crossing');
  assert.equal(d.turn,0);
  assert.ok(d.knots<s.speed);
});

test('A through vessel monitors crossing power traffic even on its starboard side',()=>{
  const {sim,s,run}=sample(1000,{zone:{id:'uraga',crossing:true}});
  sim.zone={id:'uraga',crossing:false};
  assert.equal(run(),null);
  assert.equal(s.standOn.role,'stand-on');
});

const chart=makeCoast(coast);
function scenario(scene){
  const sim=startSim(ships,{features:[]},chart,'cargo');
  applyPilotBoarding(sim);setWater(sim,Date.UTC(2026,4,20,3),()=>null);
  sim.driftOff=true;
  assert.ok(validTrafficScene('cargo',scene));
  assert.ok(!validTrafficScene('south',scene));
  installScene(sim,scene);
  assert.equal(sim.traffic.length,1);
  assert.ok(setAutomatic(sim,'avoid'));
  return sim;
}

test('Takeover keeps the recommendation and clears it on re-engagement',()=>{
  const sim=scenario('starboard');
  advanceFrame(sim,4);
  const {danger,targetHeading,targetKnots}=sim.automatic;
  manualControl(sim);
  assert.deepEqual(sim.pilotNotice,{at:sim.time,danger,targetHeading,targetKnots});
  assert.ok(danger.turn>=15);
  assert.ok(setAutomatic(sim,'avoid'));
  assert.equal(sim.pilotNotice,undefined);
});

for(const scene of ['starboard','port','leader'])test('Pilot station with live ship dynamics · '+scene,()=>{
  const sim=scenario(scene),a=sim.automatic,t=sim.traffic[0];
  let min=Infinity,brake=false;
  for(let sec=0;sec<1100&&!sim.ended;sec++){
    advanceFrame(sim,.05,20);
    brake||=sim.own.throttle<0;
    min=Math.min(min,Math.hypot(t.x-sim.own.x,t.z-sim.own.z));
  }
  assert.ok(!sim.ended&&a.interventions===0);
  assert.ok(min>230);
  if(scene==='leader'){
    assert.equal(a.log[0].kind,'overtaking');
    assert.ok(brake&&min>500);
  }else if(scene==='starboard'){
    assert.equal(a.log[0].turn,30);
    assert.deepEqual([...new Set(a.log.map(d=>d.phase))],['turn','parallel']);
    assert.ok(a.log.every(d=>d.kind==='crossing'&&d.turn>=0));
    assert.ok(min>330&&a.offset<60);
  }else{
    assert.ok(a.log.length>0&&a.log.every(d=>d.action==='keep'&&d.turn===0));
  }
});
