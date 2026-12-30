import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {commandSpeed} from '../src/orders.js';
import {setManualRam} from '../src/syowa.js';
import {engageFast} from '../src/passage-ocean.js';
import {iceAdvance,iceControlAvailable} from '../src/manual-ice.js';
import {ramGuide,polarLines} from '../src/polar-panel.js';
import {snapshot,restore} from '../src/voyage-log.js';

const start=(year=2025,part=128)=>startWest(ships,'syowa','icebreaker','archive',part,Date.UTC(year,11,21));
function run(sim,rate=20,astern=86,power=14){
  const step=t=>advanceFrame(sim,t/rate,rate);
  assert.ok(setManualRam(sim,true));
  commandSpeed(sim.own,-7);
  step(astern);
  const m=sim.syowa.manualRam;
  assert.ok(m.gap>0);
  assert.equal(sim.ocean.pilot,false);
  commandSpeed(sim.own,power);
  step(245);
  assert.equal(sim.ended,null);
  assert.equal(sim.syowa.warning,'');
  assert.equal(sim.ocean.pilot,false);
  return m;
}

test('Manual ice · no mode on open water, ice-free year or arrival start',()=>{
  for(const sim of [start(2026),start(2025,0),start(2025,2),start(2025,4)]){
    assert.equal(iceControlAvailable(sim.syowa),false);
    assert.equal(setManualRam(sim,true),false);
    assert.equal(sim.ocean.pilot,true);
  }
});
test('Manual ice · insufficient run stops at the front, no repeat credit, back off and retry',()=>{
  const sim=start(),s=sim.syowa,z=sim.own.z;
  assert.ok(setManualRam(sim,true));
  assert.equal(engageFast(sim,1000),false);
  commandSpeed(sim.own,14);
  advanceFrame(sim,2,20);
  assert.equal(s.ramCount,0);
  assert.equal(sim.ocean.pilot,false);
  assert.equal(sim.own.speed,0);
  assert.ok(Math.abs(sim.own.z-z)<.01);
  assert.match(ramGuide(s),/助走不足/);
  commandSpeed(sim.own,-7);
  advanceFrame(sim,4.7,20);
  assert.match(ramGuide(s),/後退/);
  commandSpeed(sim.own,14);
  advanceFrame(sim,12,20);
  assert.equal(s.ramCount,1);
  assert.equal(s.manualRam.result,'broken');
  assert.ok(s.manualRam.last>25);
  assert.match(polarLines(s,false)[1],/ラミング 1回/);
  const stopped=sim.own.z;
  advanceFrame(sim,5,20);
  assert.equal(s.ramCount,1);
  assert.equal(sim.own.z,stopped);
  assert.equal(sim.ended,null);
});
test('Manual ice · same real orders at 1× and 20×, weaker run and heavier ice give less progress',()=>{
  const sim=start(),a=run(sim,1),b=run(start(),20);
  assert.equal(a.last,b.last);
  assert.ok(a.lastRun>270&&a.lastRun<320);
  assert.ok(a.last>30&&a.last<45);
  assert.ok(a.impact>9&&a.impact<11);
  assert.equal(sim.syowa.ramCount,1);
  assert.ok(a.last>run(start(),20,86,11).last);
  assert.ok(a.last>run(start(2024)).last);
  const n=iceAdvance(ships.icebreaker,1.82,300,5);
  assert.ok(n>iceAdvance(ships.icebreaker,1.82,60,5));
  assert.ok(n>iceAdvance({...ships.icebreaker,draft:7},1.82,300,5));
});
test('Manual ice · takeover, pause and restore preserve the actual retreat and impact',()=>{
  const sim=start();
  advanceFrame(sim,1);
  const {setback,back}=sim.syowa.autoRam;
  advanceFrame(sim,back-1);
  const z=sim.own.z;
  assert.ok(setManualRam(sim,true));
  assert.equal(sim.own.z,z);
  assert.ok(Math.abs(sim.syowa.manualRam.gap-setback)<.01);
  assert.ok(setback>=200&&setback<=300);
  commandSpeed(sim.own,14);
  for(let t=0;t<200&&sim.syowa.ramState!=='crush';t++)advanceFrame(sim,1);
  assert.equal(sim.syowa.ramState,'crush');
  assert.equal(setManualRam(sim,false),false);
  const save=snapshot(sim),impact=sim.own.z;
  advanceFrame(sim,12,0);
  assert.equal(sim.own.z,impact);
  advanceFrame(sim,30);
  const end=sim.own.z;
  restore(sim,save);
  advanceFrame(sim,1.5,20);
  assert.equal(sim.own.z,end);
  assert.equal(sim.syowa.ramCount,1);
  assert.ok(setManualRam(sim,false));
  assert.ok(sim.ocean.pilot);
  assert.equal(sim.own.z,end);
  assert.ok(engageFast(sim,1000));
  advanceFrame(sim,200,1000);
  assert.equal(sim.ended,null);
  assert.ok(sim.syowa.moored);
});

test('Manual ice · show measured setback, impact and gain below, in and beyond the 200–300 m band',()=>{
  let lastSpeed=0,lastGain=0;
  for(const [ticks,nominal] of [[3000,163],[3604,200],[4434,250],[5268,300],[6000,344]]){
    const sim=start(),m=run(sim,20,ticks/60);
    assert.equal(Math.round(m.lastRun),nominal);
    assert.ok(m.impact>lastSpeed&&m.last>lastGain);
    lastSpeed=m.impact;lastGain=m.last;
    const guide=ramGuide(sim.syowa);
    assert.ok(guide.includes('後退 '+nominal+' m'));
    assert.ok(guide.includes('突入 '+m.impact.toFixed(1)+' kt'));
    assert.ok(guide.includes('進出 '+m.last.toFixed(1)+' m'));
  }
});
