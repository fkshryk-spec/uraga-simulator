import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import data from '../data/coast.json' with {type:'json'};
import {createBoat,setCruise,stepBoat,KNOT} from '../src/dynamics.js';
import {propFlow,shaftState,shaftBrake} from '../src/shaft-flow.js';
import {setDocking,dockingOrder,dockingStep} from '../src/docking-drive.js';
import {sailingQuality} from '../src/webgl.js';
import {canHold,davitPose,davitLabel,launchBoat,tenderBlock,tenders,tenderStep,recall} from '../src/tender.js';
import {startSim,makeCoast,advanceFrame,tick} from '../src/simulation.js';

test('Emergency neutral dissipates steerage while a driven propeller still feeds its rudder',()=>{
  const run=stop=>{
    const b=setCruise(createBoat(ships.escort150),12);
    if(stop)b.throttle=0;
    b.rudder=30;
    for(let i=0;i<1800;i++)stepBoat(b,1/60);
    return b;
  };
  const idle=run(true),drive=run(false);
  assert.ok(idle.speed>7*KNOT&&Math.abs(idle.heading)<Math.PI/180);
  assert.ok(drive.heading>.4&&drive.portFlow>idle.portFlow*4);
  const b=createBoat(ships.escort);
  assert.ok(propFlow(b,'port',1,.5)>propFlow(b,'starboard',1,-.5));
});
test('Independent lock requires low RPM, zero pitch, idle, no overspeed; asymmetric resistance reverses sign',()=>{
  for(const side of ['port','starboard']){
    const b=setCruise(createBoat(ships.escort150),12);
    assert.equal(shaftBrake(b,side),false); b.throttle=0;
    b[side+'RPM']=75;b[side+'Pitch']=0;
    assert.equal(shaftBrake(b,side),false);
    b[side+'RPM']=50;b.speed=13*KNOT;
    assert.equal(shaftBrake(b,side),false);
    b.speed=11*KNOT;
    for(let i=0;i<100;i++)stepBoat(b,.1);
    assert.ok(shaftBrake(b,side));assert.equal(shaftState(b,side).rpm,0);
    for(let i=0;i<100;i++)stepBoat(b,.1);
    assert.ok((side==='port'?-1:1)*b.heading>0);
    assert.ok(shaftBrake(b,side));
  }
  assert.equal(shaftBrake(createBoat(ships.ropax),'port'),false);
});
test('Locked side is unavailable when docking; linked rudders stay together',()=>{
  const s={own:createBoat(ships.escort)};
  assert.ok(setDocking(s,true));assert.ok(shaftBrake(s.own,'port'));
  assert.equal(dockingOrder(s,{port:.2}),false);
  assert.ok(dockingOrder(s,{starboard:.2,starboardRudder:10}));
  for(let i=0;i<120;i++)dockingStep(s.own,.1);
  assert.equal(s.own.docking.actual.portRudder,10);
  assert.equal(s.own.portRPM,0);assert.ok(s.own.starboardFlow>s.own.portFlow);
});
test('Fixed graphics levels ignore slow frames, auto recovers with sustained fast frames',()=>{
  const q=sailingQuality();
  for(const [name,n] of [['high',0],['medium',2],['light',3]]){
    q.set(name);for(let i=0;i<200;i++)q.sample(.1);assert.equal(q.level,n);
  }
  q.set('auto');for(let i=0;i<80;i++)q.sample(.1);assert.equal(q.level,3);
  for(let i=0;i<2400;i++)q.sample(.01);assert.equal(q.level,0);
});
const coast=makeCoast(data);
function fixture(){
 const s=startSim(ships,{features:[]},coast,'yoshikura-escort150');s.feed={weather:{wind:2}};return s;
}
test('No launch while making way, offshore, in rough sea or from an unsupported hull',()=>{
 const s=fixture();assert.equal(tenderBlock(s),null);
 s.own.speed=.001;assert.ok(tenderBlock(s));s.own.speed=0;
 s.feed.weather.wind=12;assert.ok(tenderBlock(s));s.feed.weather.wind=0;
 s.own.x=14500;assert.ok(tenderBlock(s));
 for(const key of ['coastal499','box499','oil499','jetfoil','pleasure'])assert.deepEqual(tenders(ships[key]),[]);
});
test('Davit sequence locks parent, handles astern helm and retraces the track to hoist',()=>{
 const s=fixture(),b=s.own;
 assert.ok(launchBoat(s,'launch'));advanceFrame(s,.2,60);tick(s,1);assert.equal(s.time,0);
 for(let i=0;i<110;i++)tenderStep(s,.1);
 const q=s.tender;assert.equal(q.phase,'ride');q.throttle=1;
 for(let i=0;i<100;i++)tenderStep(s,.1);
 assert.ok(q.speed>0&&q.speed<=9*KNOT);
 q.throttle=-1;q.helm=1;
 for(let i=0;i<90;i++)tenderStep(s,.1);
 assert.ok(q.speed<0&&q.turn<0);
 recall(s);for(let i=0;i<400;i++)tenderStep(s,.1);
 assert.equal(s.tender,undefined);assert.equal(b.speed,0);assert.ok(Math.abs(q.x-q.base.sx)<3);
});

test('Both falls seat at eye height until waterborne, then clear the boat before it moves off',()=>{
  const s=fixture();
  assert.ok(launchBoat(s,'launch'));const q=s.tender;
  const check=()=>{
    const p=davitPose(q);
    if(p.detach===0)assert.ok(Math.abs(p.hookY-q.y-1.1)<1e-6);
    if(p.detach>0)assert.equal(q.y,0);
    if(p.away>0)assert.ok(p.painter===0&&p.detach===1);
    assert.ok(p.tipY>p.hookY+.4);
    if(q.phase==='lower'&&q.y===0)assert.notEqual(davitLabel(q)[0],'降下中');
  };
  const stages=new Set();
  while(q.phase==='lower'&&q.clock<12){check();stages.add(davitLabel(q)[0]);tenderStep(s,.05);}
  assert.deepEqual([...stages],['格納位置','振り出し','降下中','着水','フック外し','ペインターを放す','離脱']);
  assert.ok(Math.hypot(q.x-q.base.x,q.z-q.base.z)<.01);
  recall(s);while(s.tender&&q.clock<25){check();tenderStep(s,.05);}
  assert.ok(!s.tender);
});
test('All seven boat shapes can be launched at the Yoshikura starts, clear of the coast',()=>{
  const seen=new Set();
  for(const sfx of ['','-escort','-escort150','-escort161','-escort133','-cruise230']){
    const sim=startSim(ships,{features:[]},coast,'yoshikura'+sfx);sim.feed={weather:{wind:2}};
    assert.ok(!coast.ground(sim.own),sfx);assert.equal(tenderBlock(sim),null);
    for(const key of new Set(tenders(sim.own.spec))){
      assert.ok(launchBoat(sim,key),sfx+key);
      seen.add(key);delete sim.tender;
    }
  }
  assert.deepEqual([...seen].sort(),['fast','launch','rapid','rescue','rib','shuttle','work']);
});
test('Only a tiny residual wind yaw may be held, never a manoeuvring or moving parent',()=>{
  const s=fixture(),b=s.own;
  b.windSway=.00001002;b.yawRate=5.33e-8;
  assert.ok(canHold(s));assert.ok(tenderBlock(s));
  b.yawRate=.0005;assert.ok(!canHold(s));
  b.yawRate=0;b.speed=.002;assert.ok(!canHold(s));
});
