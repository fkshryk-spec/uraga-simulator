import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {autoBerth,canAutoBerth,releaseAutoBerth,berthResume} from '../src/auto-berth.js';
import {dockingOrder} from '../src/docking-drive.js';
import {presetWeather} from '../src/weather.js';
import {setAutomatic,manualControl} from '../src/auto-steering.js';
import {KNOT} from '../src/units.js';

const start=(part=181,ship='ropax')=>startWest(ships,'ryukyu',ship,'archive',part);
const pose=b=>[b.x,b.z,b.heading,b.speed,b.yawRate];
test('berth trial is limited to the outbound 79 m ferry',()=>{
  assert.ok(canAutoBerth(start()));
  for(const sim of [start(182),start(181,'ferry145'),start(0)]){
    assert.ok(!canAutoBerth(sim));
    const state={mode:'berth'};
    autoBerth(sim,state,1/60);
    assert.deepEqual(state,{mode:'berth'});
  }
});

test('Kagoshima to a simulated Sakurajima quay under power, pad contact, lines and brake',()=>{
  const sim=start(),b=sim.own,s={mode:'berth'};
  sim.feed.weather=presetWeather('fair',b,sim.epoch);
  let maxOff=0,steered=false,thrust=false,braked=false;
  for(let i=0;i<2500*30&&!sim.ended&&!s.done&&!s.hold;i++){
    const previous=pose(b);
    autoBerth(sim,s,1/30);
    const [x,z,h,speed,yaw]=previous;
    assert.ok(x===b.x&&z===b.z&&h===b.heading&&speed===b.speed&&yaw===b.yawRate);
    if(!s.final)maxOff=Math.max(maxOff,s.offset);
    steered||=Math.abs(b.actualRudder)>5;
    thrust||=b.docking?.actual.bow>.1&&b.docking.actual.stern>.1;
    braked||=b.docking?.actual.port<-.05&&b.docking.actual.starboard<-.05;
    advanceFrame(sim,1/30);
  }
  assert.ok(!sim.ended&&s.done&&sim.mooring?.work.brake,JSON.stringify(s));
  assert.ok(steered&&thrust&&braked);
  assert.ok(maxOff<20);
  assert.deepEqual(s.log.map(e=>e.stage),['track','entry','turn','parallel','sway','stop','lines','moored']);
  assert.equal(s.aborted,0);
  assert.equal(sim.mooring.edge.key,s.quay.key);
  assert.equal(sim.mooring.side,1);
  assert.ok(s.gapBow>0&&s.gapBow<5&&s.gapStern>0&&s.gapStern<3);
  assert.ok(s.maxApproachKnots<1&&s.contactKnots>0&&s.contactKnots<.15);
  assert.ok(sim.time-s.contactAt>=32);
  assert.ok(!sim.berthing.warningUntil&&!b.throttle&&!b.docking.powered);
});

test('adverse weather, current, excessive speed and traffic latch a hold without snapping to rest',()=>{
  for(const hazard of ['wind','current','speed','traffic']){
    const sim=start(),b=sim.own,s={mode:'berth'};
    if(hazard==='wind')sim.feed.weather=presetWeather('rough',b,sim.epoch);
    if(hazard==='current')sim.current={vx:0,vz:.5};
    if(hazard==='speed')b.speed=5.5*KNOT;
    if(hazard==='traffic')s.danger={emergency:true};
    const before=pose(b);
    autoBerth(sim,s,1/30);
    assert.deepEqual(pose(b),before);
    assert.equal(s.stage,'wait');
    s.danger=null;sim.feed.weather=null;sim.current=null;
    for(let i=0;i<180*10;i++){
      advanceFrame(sim,.1);
      autoBerth(sim,s,.1);
    }
    assert.equal(s.aborted,1);
    assert.equal(s.stage,'wait');
    assert.ok(!sim.ended&&!sim.mooring&&sim.groundSpeed<.05*KNOT);
    releaseAutoBerth(sim);
    assert.ok(!b.docking.powered&&dockingOrder(sim,{bow:.25}));
    assert.equal(b.docking.order.bow,.25);
  }
});
test('handover checks both clearances and closing speed, retaining independent orders and existing lines',()=>{
  const sim=start(),b=sim.own;
  let state={mode:'berth'};
  const runUntil=check=>{
    while(sim.time<2500&&!sim.ended&&!state.done&&!state.hold&&!check()){
      autoBerth(sim,state,.1);
      advanceFrame(sim,.1);
    }
    assert.ok(check(),state.stage);
  };
  runUntil(()=>state.stage==='sway'&&state.gapStern>0&&state.gapStern<6);
  const order={...b.docking.order};
  const before=pose(b);
  const resume=berthResume(sim);
  assert.ok(resume.ok&&resume.final&&resume.gapBow>0&&resume.gapStern>0&&resume.lateralKnots>0);
  const unsafe=berthResume({...sim,groundVx:-1,groundVz:1});
  assert.ok(!unsafe.ok&&unsafe.reason.every(Boolean)&&unsafe.lateralKnots>1);
  assert.ok(unsafe.retreatMetres>0&&unsafe.retreatMetres<=13);
  const obstructed=berthResume({...sim,groundVx:-1,groundVz:1,traffic:[{x:b.x-10,z:b.z}]});
  assert.ok(!obstructed.ok&&!obstructed.retreatMetres);
  assert.deepEqual(b.docking.order,order);
  assert.deepEqual(pose(b),before);
  state={mode:'berth',...resume};
  runUntil(()=>sim.mooring&&sim.time-sim.mooring.work.start>6);
  const lines=sim.mooring,workStart=lines.work.start;
  assert.ok(!berthResume({...sim,mooring:{...lines,work:{...lines.work,release:sim.time}}}).ok);
  state={mode:'berth',...berthResume(sim)};
  assert.ok(state.ok);
  runUntil(()=>state.done);
  assert.equal(sim.mooring,lines);
  assert.equal(sim.mooring.work.start,workStart);
  assert.ok(sim.mooring.work.brake);
  assert.deepEqual(state.log.map(e=>e.stage),['lines','moored']);
});
test('live helm handover can resume twice, including while line handling is underway',()=>{
  const sim=start(),b=sim.own;
  assert.ok(setAutomatic(sim,'berth'));
  advanceFrame(sim,2250);
  assert.equal(sim.automatic.stage,'sway');
  const commands={...b.docking.order},originalPose=pose(b);
  manualControl(sim);
  assert.deepEqual(pose(b),originalPose);
  assert.deepEqual(b.docking.order,commands);
  assert.ok(dockingOrder(sim,{bow:-.1,stern:-.1}));
  advanceFrame(sim,1);
  const position=pose(b);
  assert.ok(setAutomatic(sim,'berth'));
  assert.deepEqual(pose(b),position);
  assert.ok(sim.automatic.final&&sim.automatic.gapBow>0&&sim.automatic.gapStern>0);
  while(sim.time<2450&&!sim.mooring&&!sim.ended)advanceFrame(sim,.25);
  assert.ok(sim.mooring);
  advanceFrame(sim,6);
  const work=sim.mooring.work,started=work.start;
  manualControl(sim);
  assert.ok(work.pilotSecured);
  assert.ok(dockingOrder(sim,{bow:.12}));
  advanceFrame(sim,1);
  assert.equal(sim.mooring.work,work);
  assert.ok(setAutomatic(sim,'berth'));
  advanceFrame(sim,31);
  assert.ok(sim.automatic.done&&work.brake&&!b.docking.powered);
  assert.equal(sim.automatic.interventions,2);
  assert.equal(sim.mooring.work.start,started);
});
