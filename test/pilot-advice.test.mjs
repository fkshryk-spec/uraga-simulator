import test from 'node:test';
import assert from 'node:assert/strict';
import {pilotAdvice} from '../src/pilot-display.js';
import {KNOT} from '../src/units.js';
import ships from '../data/ships.json' with {type:'json'};

const ship=()=>({mode:'cargo',pilotStation:{},time:0,zone:{limit:false},
  own:{spec:ships.container,x:0,z:0,speed:12*KNOT}});
const turn=next=>({current:0,next,turnDistance:100});

test('20×: hold for eight real seconds, drop superseded turns and never replay a queue',()=>{
  const s=ship();
  const show=(t,next)=>{s.time=t*20;return pilotAdvice(s,next?turn(next):null,false,'minimal',t);};
  const first=show(0,25);
  assert.match(first,/025\.0°/);
  assert.equal(show(4,50),first);
  assert.equal(show(7.999,80),first);
  assert.match(show(8,80),/080\.0°/);
  assert.match(show(15.9,110),/080\.0°/);
  assert.equal(show(16,null),'');
  assert.equal(show(30,null),'');
});

test('a closing contact preempts an advisory but condition changes cannot bypass the five-minute rule',()=>{
  const s=ship();
  assert.match(pilotAdvice(s,turn(340)),/左/);
  s.time=1;s.contactAlert={id:1};
  const warn=pilotAdvice(s,null);
  assert.match(warn,/接近船/);
  s.time=2;s.contactAlert=null;
  assert.equal(pilotAdvice(s,null),'');
  s.time=300.999;s.contactAlert={id:2};
  assert.equal(pilotAdvice(s,null,true,'normal'),'');
  s.contactAlert=null;pilotAdvice(s,null);
  s.time=301;s.contactAlert={id:1};
  assert.equal(pilotAdvice(s,null),warn);
  s.time=613;
  assert.equal(pilotAdvice(s,null),'');
  assert.equal(pilotAdvice(s,null,false,'none'),'');
  assert.deepEqual(s.contactAlert,{id:1});
});

test('no timer-driven, duplicate, multilingual or cross-voyage turn cues',()=>{
  const s=ship();
  assert.equal(pilotAdvice(s,turn(4)),'');
  assert.match(pilotAdvice(s,turn(4),true,'normal'),/starboard/);
  s.time=120;assert.equal(pilotAdvice(s,turn(4),true,'normal'),'');
  s.time=320;assert.equal(pilotAdvice(s,turn(4),true,'normal'),'');
  assert.match(pilotAdvice(ship(),turn(25)),/右/);
  assert.equal(pilotAdvice(ship(),turn(25),true,'none'),'');
  assert.equal(pilotAdvice(ship(),{...turn(40),turnDistance:1200}),'');
  assert.equal(pilotAdvice(ship(),{...turn(358),current:3}),'');
});

test('new speed zones and eligible slow harbour approaches only, with alert banners taking priority',()=>{
  const s=ship();
  assert.equal(pilotAdvice(s,null),'');
  s.zone.limit=true;s.time=100;
  assert.match(pilotAdvice(s,null),/対水12 kt/);
  s.time=101;s.over=true;
  assert.equal(pilotAdvice(s,null),'');
  s.time=500;s.over=false;
  assert.equal(pilotAdvice(s,null),'');
  s.mode='niigata';s.west={path:[{x:0,z:-300}]};s.zone.limit=false;
  assert.equal(pilotAdvice(s,null),'');
  s.own.speed=2*KNOT;
  assert.match(pilotAdvice(s,null),/タグボート/);
  s.shallowWarning=true;
  assert.equal(pilotAdvice(s,null),'');
  assert.ok(s.shallowWarning);
  assert.ok(s.pilotStation);
  assert.equal(s.tugs,undefined);
});
