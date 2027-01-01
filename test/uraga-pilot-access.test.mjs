import test from 'node:test';
import assert from 'node:assert/strict';
import {startSim,makeCoast,advanceFrame,setWater,merchantRoutes} from '../src/simulation.js';
import {pilotOptions,setAutomatic,manualControl} from '../src/auto-steering.js';
import {courseHint} from '../src/auto-panel.js';
import {applyPilotBoarding,pilotBoarding} from '../src/pilot-boarding.js';
import {installScene} from '../src/departure-traffic.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

const chart=makeCoast(coast);
function launch(id){
  const s=startSim(ships,{features:[]},chart,id);
  applyPilotBoarding(s);
  setWater(s,Date.UTC(2026,4,20,3),()=>null);
  s.traffic=[];
  return s;
}
const ja=s=>courseHint(s,pilotOptions(s),j=>j);
const en=s=>courseHint(s,pilotOptions(s),(_,e)=>e);
test('Uraga | all four merchant transits accept both modes at the actual launch point',()=>{
  const cases=merchantRoutes.filter(v=>v.route!=='harumiRun');
  const keys=new Set(cases.map(v=>v.key));
  assert.ok(keys.size>=24&&keys.has('jetfoil30'));
  assert.equal(cases.length,4*keys.size);
  for(const {scenario,route,key} of cases){
    const s=launch(scenario);
    if(route==='north'&&key==='jetfoil30'){
      // The small hydrofoil starts west of the fairway, without an
      // offshore pilot leg. Both navigation modes must still be available.
      assert.equal(pilotBoarding(scenario),null);
      assert.equal(s.zone.id,null);
      assert.ok(s.trip.foilWest);
      assert.ok(!s.pilotStation&&!s.trip.pilotApproach&&!s.trip.pilotLeg);
      assert.match(ja(s),/浦賀水道航路の西側/);
      assert.match(en(s),/west of the Uraga fairway/i);
    }else if(route==='north'){
      assert.equal(s.zone.id,null,scenario);
      assert.ok(s.trip.pilotApproach,scenario);
      assert.match(ja(s),/水先人/);
      assert.match(en(s),/pilot station/i);
    }
    assert.deepEqual(pilotOptions(s),['manual','hold','route','avoid'],scenario);
    for(const mode of ['route','avoid']){
      assert.equal(setAutomatic(s,mode),true,scenario);
      advanceFrame(s,.1,1);
      assert.equal(s.automatic?.mode,mode,scenario);
      assert.notEqual(s.automatic.stage,'wait',scenario);
      manualControl(s);
    }
  }
});
test('Uraga | the hydrofoil passes the north exit from the south entrance without a pilot leg',()=>{
  const s=launch('jetfoil30');
  assert.ok(setAutomatic(s,'route'));
  advanceFrame(s,480);
  assert.equal(s.zone.id,null);
  assert.ok(s.own.speed>12*.51445);
  assert.equal(s.automatic?.mode,'route');
  manualControl(s);
  assert.ok(setAutomatic(s,'avoid'));
  advanceFrame(s,1800);
  assert.equal(s.ended,'passed');
  assert.equal(s.automatic?.mode,'avoid');
  assert.equal(s.trip.offSide,false);
});
test('Uraga | a boarded container ship resumes offshore and passes the south gate without an autopilot dropout',()=>{
  const s=launch('cargo');
  installScene(s,'closeMeeting');
  assert.ok(setAutomatic(s,'route'));
  advanceFrame(s,30);
  manualControl(s);
  assert.ok(setAutomatic(s,'avoid'));
  advanceFrame(s,800);
  assert.equal(s.zone.id,'uraga');
  assert.equal(s.zone.north,true);
  assert.equal(s.trip.pilotApproach,false);
  assert.equal(s.automatic?.mode,'avoid');
  assert.ok(s.automatic.log.some(d=>d.kind==='head-on'));
  advanceFrame(s,2700);
  assert.equal(s.ended,'passed');
});
test('Uraga | both Line E transits proceed on the designated side and cross E',()=>{
  for(const id of ['cargo-inbound','cargo-outbound']){
    const s=launch(id);
    assert.match(ja(s),/E線/);
    assert.ok(setAutomatic(s,'route'));
    advanceFrame(s,5300);
    assert.equal(s.ended,'passed',id);
    assert.ok(s.trip.crossedE,id);
    assert.equal(s.trip.offSide,false,id);
  }
});
test('Uraga | unsupported branches and a free voyage show a specific reason in both languages',()=>{
  for(const [id,j,e] of [['cargo-harumiRun',/晴海/,/Harumi/],['yokosuka',/横須賀/,/Yokosuka/]]){
    const s=launch(id);
    assert.deepEqual(pilotOptions(s),['manual','hold']);
    assert.match(ja(s),j);
    assert.match(en(s),e);
  }
  const s=launch('cargo');
  s.freeSailing=true;
  assert.match(ja(s),/自由航行/);
  assert.match(en(s),/Free sailing/);
  assert.equal(setAutomatic(s,'route'),false);
});

import {courseGuide} from '../src/passage.js';
import {bayTrialLine} from '../src/bay-trial-line.js';
import {zone,routes} from '../src/zones.js';
import {KNOT,setCruise} from '../src/dynamics.js';

test('Foil | both simulated west tracks stay outside the two fairways under automatic control',()=>{
  for(const id of ['jetfoil30','jetfoil30-south']){
    const s=launch(id);
    assert.ok(setAutomatic(s,'route'));
    const guide=courseGuide(s);
    assert.equal(guide.source,guide.path);
    assert.equal(guide.path.length,bayTrialLine(s.mode,'jetfoil30').length);
    let max=0;
    for(let i=0;i<1300&&!s.ended;i++){
      advanceFrame(s,1);
      assert.equal(s.zone.id,null);
      assert.ok(s.zone.distance>300);
      assert.ok(!s.over);
      max=Math.max(max,s.own.speed/KNOT);
    }
    assert.equal(s.ended,'passed');
    assert.ok(max>=25);
  }
});

test('Foil | warning uses own speed through water inside either route, never target speed',()=>{
  for(const r of routes)for(const knots of [11.8,12,12.3,12.9,13,13.1]){
    const s=launch('jetfoil30'),b=s.own;
    const [a,q]=r.axis;
    Object.assign(b,{x:(a.x+q.x)/2+150,z:(a.z+q.z)/2,heading:Math.atan2(q.x-a.x,a.z-q.z),speed:knots*KNOT});
    setCruise(b,knots);
    s.zone=zone(b);
    assert.equal(s.zone.id,r.id);
    setWater(s,Date.UTC(2026,4,20,3),()=>({vx:0,vz:knots>=13?2:-2}));
    advanceFrame(s,1/60);
    assert.equal(s.over,knots>=13,`${r.id} ${knots} kt -> ${b.speed/KNOT}`);
    assert.equal(s.ended,null);
  }
});
