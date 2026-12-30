import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {KNOT} from '../src/units.js';
import {commandSpeed,commandHelm} from '../src/orders.js';
import {advanceFrame} from '../src/simulation.js';
import {canAdjustAlongside,releaseLines,nearbyQuays} from '../src/coastal-berth.js';

import {beginManualLines,lineOrder,manualLineStep} from '../src/manual-lines.js';
import {mayUnberth,startDeparture} from '../src/unberth.js';
import {lineEnds,leadPlan} from '../src/line-stations.js';

// Place a parallel test ship off the long Yamanoshita edge in the actual
// Niigata simulation. This is not a measured berth or an AIS track.
function niigata(key='ferry199',gap=2,knots=0){
  const s=startWest(ships,'niigata',key,'archive',0),b=s.own;
  Object.assign(b,project(139.065,37.942));
  const e=nearbyQuays(s,550).find(e=>Math.hypot(e.u-e.x,e.v-e.z)>500);
  const d=b.spec.beam/2+gap;
  Object.assign(b,{x:(e.x+e.u)/2+e.nx*d,z:(e.z+e.v)/2+e.nz*d,
    heading:Math.atan2(e.x-e.u,e.v-e.z),speed:knots*KNOT,helm:0,rudder:0,
    throttle:0,thrust:0,portThrust:0,starboardThrust:0});
  s.driftOff=true;s.current=null;s.traffic=[];
  commandHelm(b,0);commandSpeed(b,knots);
  advanceFrame(s,.2);
  return s;
}


function start(key='ferry144'){
  const s=niigata(key);advanceFrame(s,1.9);
  assert.ok(beginManualLines(s));
  advanceFrame(s,5);return s;
}
test('Manual breast closes the fender gap, slack stops the pull, guards prevent early release',()=>{
  const s=start(),m=s.mooring.work.manual;
  assert.equal(m.rows.length,6);
  assert.equal(canAdjustAlongside(s),false);
  assert.equal(mayUnberth(s),false);
  assert.ok(s.mooring.work.stations.every(r=>!r.ja.includes('番')));
  assert.ok(lineOrder(s,'take',4));
  assert.equal(lineOrder(s,'take',5),false);
  advanceFrame(s,5.1);
  const gap=m.gap,h=s.own.heading;
  assert.ok(lineOrder(s,'haul',4));advanceFrame(s,3);
  assert.ok(m.gap<gap);assert.ok(Math.abs(s.own.heading-h)>.0002);
  assert.ok(lineOrder(s,'ease',4));assert.ok(m.rows[4].slack>=.5);
  commandSpeed(s.own,3);advanceFrame(s,.25);
  assert.ok(s.mooring);assert.equal(s.own.throttle,0);
  releaseLines(s);assert.ok(s.mooring);
  for(const i of [4,0]){assert.ok(lineOrder(s,'let',i));advanceFrame(s,3);}
  assert.ok(lineOrder(s,'clear'));assert.ok(!s.mooring&&s.castOff);
});
test('Manual escort stations have central chocks, side breasts, crossing pairs and opposite longitudinal forces',()=>{
  for(const i of [0,6,7,3]){
    const s=start('escort'),f=s.mooring,b=s.own;
    assert.equal(f.work.manual.rows.length,8);
    const p=leadPlan(b,f,lineEnds(b,f,0),0);
    const along=q=>(q.x-b.x)*Math.sin(b.heading)-(q.z-b.z)*Math.cos(b.heading);
    const abeam=q=>(q.x-b.x)*Math.cos(b.heading)+(q.z-b.z)*Math.sin(b.heading);
    for(const j of [1,2])assert.ok(Math.abs(abeam(p[j].fairlead))<.001);
    for(const j of [4,5])assert.ok(Math.abs(abeam(p[j].fairlead))>b.spec.beam*.25);
    for(const [j,k] of [[0,6],[7,3]])assert.ok(along(p[j].fairlead)>along(p[k].fairlead)&&along(p[j].shore)<along(p[k].shore));
    if(i!==0){assert.ok(lineOrder(s,'ease',0));assert.ok(lineOrder(s,'take',i));advanceFrame(s,5.1);}
    const at={x:b.x,z:b.z};assert.ok(lineOrder(s,'haul',i));advanceFrame(s,2);
    assert.ok((i===0||i===7?1:-1)*along(at)>.08);
  }
});
test('Auto finishing can pause and resume without dropping lines or skipping tug requirements',()=>{
  for(const key of ['ferry144','ferry199','escort']){
    const s=start(key),w=s.mooring.work;
    if(key==='ferry199')assert.equal(lineOrder(s,'let',0),false);
    assert.ok(lineOrder(s,'auto'));advanceFrame(s,7);
    assert.ok(lineOrder(s,'auto'));assert.ok(w.manual.rows[1].age>=5);
    assert.ok(lineOrder(s,'auto'));advanceFrame(s,95);
    assert.ok(!w.manual&&w.brake&&w.finished,key+' gap '+w.manual?.gap);
    if(key==='ferry199')assert.ok(mayUnberth(s)&&startDeparture(s,true));
  }
});
test('An unavailable pad does not create a false success or orphan the tug-assisted departure',()=>{
  const s=start('ferry199'),w=s.mooring.work;
  s.coast={...s.coast,ground:()=>true};
  assert.ok(lineOrder(s,'auto'));for(let j=0;j<1250;j++)manualLineStep(s,.1);
  assert.ok(w.manual?.blocked&&!w.finished);
  assert.ok(lineOrder(s,'exit')&&mayUnberth(s));
});
test('Manual takeover unavailable during pilot control, service, rafting and unberthing',()=>{
  const s=niigata('ferry144');advanceFrame(s,35);
  const f=s.mooring;
  for(const [object,key,val] of [[f.work,'service',true],[f.work,'pilotSecured',true],[s,'automatic',{}],[s,'departure',{}],[f.edge,'raftId',123]]){
    const before=object[key];object[key]=val;
    assert.equal(beginManualLines(s),false);
    object[key]=before;
  }
  assert.ok(beginManualLines(s));assert.ok(f.work.manual.rows.every(r=>r.age===5));
});
