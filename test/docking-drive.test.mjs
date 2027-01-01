import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {dockingGear,dockingActive,dockingOrder,setDocking,dockingStep} from '../src/docking-drive.js';
import {thrusterGains,effect,localThrusters} from '../src/coastal-berth.js';
import {soundings} from '../src/depth.js';
import {unproject} from '../src/coordinates.js';
import {createBoat,setCruise,stepBoat,KNOT} from '../src/dynamics.js';
import {startWest} from '../src/western.js';
import {tick,advanceFrame} from '../src/simulation.js';
import {snapshot,restore} from '../src/voyage-log.js';

const twin=['ropax','ferry144','ferry199','roro','cable'];
const withoutJets=['destroyer134','destroyer118c','opv90','transport80','lha257','cadetNippon','cadetKaiwo','escort','escort197','escort248','escort161','escort150','escort133','escort190','usCruiser','icebreaker',
  'historic132','destroyer129','destroyer118a','destroyer118b','light205b','light205a','light216','light193a','light193b','carrier219a','carrier219b'];
const single=['cadetGinga','cadetSeiun','cargoFerry121','container','container364','container400','tanker','vlcc','lng','bulk190','cape290','pctc'];
function trial(key,order={},kt=0){
  const b=setCruise(createBoat(ships[key]),kt),s={own:b};
  assert.ok(setDocking(s,true));
  if(Object.keys(order).length)assert.ok(dockingOrder(s,order));
  return b;
}
function move(b,n=45){
  for(let i=0;i<60*n;i++)dockingStep(b,1/60);
  return b;
}
function quay(key){
  const s=startWest(ships,'aomori',key,'archive',15);
  s.traffic=[];s.driftOff=true;
  assert.ok(setDocking(s,true));
  assert.ok(dockingOrder(s,{bow:-1,stern:-1}));
  return s;
}
test('Dock · gear follows the vessel. The 499 GT joystick and unpaired historic ships are isolated',()=>{
  for(const [id,p] of Object.entries(ships)){
    const kind=p.guardType?(p.pitch==='jet'?'jet':'twin'):id==='patrol428'||id==='bunker95'||id==='ferry73'||id==='transport120'||twin.includes(id)||withoutJets.includes(id)?'twin':single.includes(id)?'single':['ferry224','izu118'].includes(id)?'pod':id==='ferry145'?'singleDual':id==='cruise230'?'electric':id==='jetfoil30'?'jet':undefined;
    const gear=dockingGear(p);
    assert.equal(gear?.kind,kind,id);
    assert.equal(!!gear?.stern,twin.includes(id)||id==='ferry145',id);
    if(gear){
      assert.equal(gear.bow,p.guardType?p.bowJet:!withoutJets.includes(id),id);
      assert.ok(gear.rpm>0,id);
    }
    else assert.equal(setDocking({own:createBoat(p)},true),false);
  }
});
test('Dock · the two transverse thrusters translate without rotating, or yaw in opposition',()=>{
  for(const id of [...twin,'ferry145']){
    for(const sign of [-1,1]){
      const b=move(trial(id,{bow:sign,stern:sign}));
      assert.ok(b.x*sign>8,id);
      assert.equal(b.z,0);
      assert.equal(b.heading,0);
      const c=move(trial(id,{bow:sign,stern:-sign}));
      assert.ok(c.heading*sign>.08);
      assert.equal(Math.hypot(c.x,c.z),0);
    }
  }
});
test('Dock · differential shaft thrust turns in place. The ahead-side rudder adds propeller wash',()=>{
  for(const id of twin){
    const right={port:.7,starboard:-.7},b=move(trial(id,right));
    assert.ok(b.heading>.01&&b.x===0&&b.z===0,id);
    const wash=move(trial(id,{...right,portRudder:25}));
    const astern=move(trial(id,{...right,starboardRudder:25}));
    assert.ok(wash.heading>b.heading*1.5);
    assert.equal(astern.heading,b.heading);
    const left=move(trial(id,{port:-.7,starboard:.7,rudder:-25}));
    assert.ok(left.heading<0&&left.docking.actual.starboardRudder===-25);
  }
});
test('Dock · single screw and bow jet, declining effect with speed, entry interlocks',()=>{
  for(const id of single){
    const b=move(trial(id,{bow:1}));
    assert.ok(b.x>0&&b.heading>0);
    assert.ok(!dockingOrder({own:b},{stern:1}));
    assert.ok(!dockingOrder({own:b},{main:NaN}));
    const fast=move(trial(id,{bow:1},5),2);
    assert.ok(fast.heading>0&&fast.x>0&&fast.docking.actual.bow>0);
    const slow=move(trial(id,{bow:1},2),2);
    assert.ok(fast.docking.actual.bow<slow.docking.actual.bow);
    assert.ok(slow.docking.actual.bow>0&&slow.docking.actual.bow<b.docking.actual.bow);
    assert.ok(!setDocking({own:setCruise(createBoat(ships[id]),6.1)},true));
    assert.ok(!setDocking({own:b,anchor:{}},true));
    const motor=move(trial(id,{main:-1}));
    assert.ok(motor.speed<0&&motor.z>0);
  }
});
test('Dock · smooth speed loss across 4 kt, halving at 2.25 kt, separate coaster interlock',()=>{
  const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b].join(' vs '));
  for(const sign of [1,-1]){
    const g=kt=>thrusterGains(sign*kt*KNOT,60,10);
    almost(g(0).gain,1);
    almost(g(2.25).gain,.5);almost(g(2.25).yawGain,.5);
    almost(effect(sign*2.25*KNOT),.5);
    assert.equal(effect(sign*4*KNOT),0);
    assert.ok(g(4).gain>0&&g(3.99).gain-g(4.01).gain<.005);
    assert.ok(g(6).gain>0&&g(6).gain<=.2);
    const b=trial('ferry145',{bow:1,stern:-1},sign*6);
    dockingStep(b,1/60);
    assert.ok(b.docking.actual.bow>0&&b.docking.actual.stern<0);
    assert.ok(b.docking.gain<=.2&&b.yawRate>0);
  }
});
test('Dock · separate lateral force and yaw factors combine with speed, with no assumed depth for gaps',()=>{
  for(const k of [0,1.4,2.25,6]){
    const g=(depth,draft=10)=>thrusterGains(k*KNOT,depth,draft),deep=g(60),shoal=g(12);
    assert.ok(Math.abs(shoal.gain/deep.gain-.7)<1e-10);
    assert.ok(Math.abs(shoal.yawGain/deep.yawGain-.5)<1e-10);
    assert.ok(g(20).gain>shoal.gain&&g(20).gain<deep.gain);
    assert.equal(g(8).yawGain,shoal.yawGain);
    assert.equal(g(null).gain,deep.gain);
    assert.equal(g(NaN).depthRatio,null);
    assert.equal(g(12,0).yawGain,deep.yawGain);
  }
});
test('Dock · speed and shallow-water losses act on tunnel jets, not the main shaft or rudder',()=>{
  const motion=(order,ratio)=>{
    const s=startWest(ships,'bayKisarazu','container364');
    // Use the depth before the draft-dependent passage allowance. The test
    // then imposes its own draft to isolate the two depth/draft ratios.
    const depth=soundings(unproject(s.own),s.epoch,0).depth;
    assert.ok(depth>0);
    s.draft=depth/ratio;
    setCruise(s.own,1.4);
    assert.ok(setDocking(s,true));
    assert.ok(dockingOrder(s,order));
    dockingStep(s.own,.1,0,0,s);
    assert.ok(Math.abs(s.own.docking.depthRatio-ratio)<1e-9);
    return s.own;
  };
  const a=motion({bow:1},1.2),b=motion({bow:1},6);
  assert.ok(Math.abs(a.docking.sway/b.docking.sway-.7)<1e-9);
  assert.ok(Math.abs(a.yawRate/b.yawRate-.5)<1e-9);
  const c=motion({main:1,rudder:15},1.2),d=motion({main:1,rudder:15},6);
  assert.equal(c.speed,d.speed);
  assert.equal(c.yawRate,d.yawRate);
  const gap=startWest(ships,'aomori','box499','archive',15);
  assert.equal(localThrusters(gap.own,gap).depthRatio,null);
  const s=startWest(ships,'bayKisarazu','container364');
  setCruise(s.own,2.25);
  assert.ok(setDocking(s,true));
  s.draft=soundings(unproject(s.own),s.epoch,0).depth/1.2;
  assert.ok(dockingOrder(s,{bow:1}));
  tick(s);
  assert.ok(Math.abs(s.own.docking.gain-.35)<.001);
  assert.ok(Math.abs(s.own.docking.yawGain-.25)<.001);
});
test('Dock · 224 m CRP is a centreline main propeller and a single slewing pod',()=>{
  const b=trial('ferry224',{pod:1,podAngle:90});
  assert.ok(!dockingOrder({own:b},{port:1,starboard:-1}));
  move(b,1);
  assert.ok(b.docking.actual.podAngle>0&&b.docking.actual.podAngle<10);
  move(b);
  assert.ok(b.heading>0&&b.x<0);
  const left=move(trial('ferry224',{pod:1,podAngle:-90}),46);
  assert.equal(left.heading,-b.heading);
  const straight=move(trial('ferry224',{main:1}));
  assert.ok(straight.speed>0&&straight.heading===0);
  const turn=trial('ferry224',{podAngle:170});
  move(turn,20);
  assert.ok(dockingOrder({own:turn},{podAngle:-170}));
  move(turn,1);
  assert.ok(turn.docking.actual.podAngle>170);
});
test('Dock · a real berth accepts the fender contact, makes fast and releases when thrust returns',()=>{
  for(const id of twin){
    const s=quay(id);
    for(let i=0;i<60*60&&!s.mooring&&!s.ended;i++)tick(s);
    assert.equal(s.ended,null,id);
    assert.equal(s.mooring?.side,-1,id);
    assert.ok(!s.coast.ground(s.own)&&s.berthFace.gap<1);
    assert.equal(s.own.docking.powered,false);
    dockingOrder(s,{bow:1,stern:1});
    assert.equal(s.mooring,null);
    for(let i=0;i<60*30;i++)tick(s);
    assert.ok(s.berthFace.gap>6&&!s.ended);
  }
});
test('Dock · deterministic at 1x and 20x. Restoring a page never repeats a held input',()=>{
  const a=quay('ferry144'),b=quay('ferry144');
  for(let i=0;i<200;i++)advanceFrame(a,.1,1);
  for(let i=0;i<10;i++)advanceFrame(b,.1,20);
  assert.deepEqual(a.own,b.own);
  const saved=snapshot(a);
  restore(a,saved);
  assert.ok(dockingActive(a));
  assert.equal(a.own.docking.order.bow,0);
  assert.equal(saved.state.own.docking.order.bow,-1);
  setDocking(a,false);
  assert.equal(dockingActive(a),false);
});
test('Dock · inactive mode leaves the existing cruise integration untouched',()=>{
  for(const id of [...single,...twin,'ferry224']){
    const a=setCruise(createBoat(ships[id]),10),b=structuredClone(a);
    assert.ok(setDocking({own:b},false));
    for(let i=0;i<120;i++){
      stepBoat(a,1/60);stepBoat(b,1/60);
    }
    assert.deepEqual(a,b,id);
  }
});
