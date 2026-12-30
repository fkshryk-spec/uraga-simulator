import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {KNOT} from '../src/units.js';
import {commandSpeed,commandHelm} from '../src/orders.js';
import {advanceFrame} from '../src/simulation.js';
import {atGoal} from '../src/passage.js';
import {canAdjustAlongside,adjustAlongside,nearbyQuays} from '../src/coastal-berth.js';
import {manualControl,pilotOptions,setAutomatic} from '../src/auto-steering.js';
import {dockingOrder,setDocking} from '../src/docking-drive.js';
import {mayUnberth,startDeparture,departureOrder,tugProgress} from '../src/unberth.js';
import {tugBlock,tugOrder} from '../src/tug.js';
import {runAtRate} from '../src/passage-rate.js';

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

test('Niigata West · at 2x the lines and departure tug accept commands and keep their interlocks',()=>{
  const s=niigata(),run=seconds=>assert.equal(runAtRate(s,seconds/2,2).rate,2);
  run(3);assert.ok(s.mooring&&adjustAlongside(s));
  run(1);assert.ok(!s.mooring&&adjustAlongside(s));
  run(36);assert.ok(s.mooring.work.brake&&mayUnberth(s));
  assert.equal(adjustAlongside(s),false);
  assert.ok(startDeparture(s,true)&&departureOrder(s,'call'));
  run(20);assert.ok(tugProgress(s).ready>=1);assert.ok(departureOrder(s,'direct'));
  assert.equal(s.ended,null);
});

test('Niigata West · a manual approach retains the helm, telegraph and bow thruster after heading hold',()=>{
  const s=niigata('ferry144',17,2),b=s.own;
  assert.ok(s.freeSailing);
  assert.equal(atGoal(s),false);
  assert.ok(pilotOptions(s).includes('hold'));
  assert.ok(setAutomatic(s,'hold'));advanceFrame(s,1);
  manualControl(s);
  assert.ok(!s.automatic&&setDocking(s,true));
  assert.ok(dockingOrder(s,{bow:.4}));advanceFrame(s,2);
  assert.ok(b.docking.actual.bow>0);
  assert.ok(dockingOrder(s,{bow:0})&&setDocking(s,false));
  commandHelm(b,5);commandSpeed(b,4);advanceFrame(s,2);
  assert.equal(b.helm,5);assert.ok(b.throttle>0&&b.rudder>0);
  assert.equal(s.ended,null);assert.ok(!s.mooring);
});

test('Niigata West · postpone auto lines before a stop or abort only the initial handoff',()=>{
  for(const elapsed of [0,3]){
    const s=niigata(),b=s.own;
    advanceFrame(s,elapsed);
    assert.equal(!!s.mooring,elapsed===3);
    assert.ok(adjustAlongside(s));assert.ok(!s.mooring);
    advanceFrame(s,36);assert.ok(s.castOff&&!s.mooring);
    commandHelm(b,5);commandSpeed(b,4);advanceFrame(s,2);
    assert.ok(b.speed>0&&b.helm===5&&b.rudder>0&&b.throttle>0);
    assert.equal(s.ended,null);
  }
});

test('Niigata West · re-arm after manual adjustment, or automatically when the quay is left',()=>{
  const s=niigata(),b=s.own;
  assert.ok(adjustAlongside(s));advanceFrame(s,3);
  assert.ok(adjustAlongside(s));advanceFrame(s,2);
  assert.ok(s.mooring&&adjustAlongside(s));
  const {nx,nz}=s.berthFace.edge;
  b.x+=nx*12;b.z+=nz*12;advanceFrame(s,1);
  assert.ok(!s.castOff&&!canAdjustAlongside(s)&&!s.mooring);
});

test('Niigata West · guarded lines reject independent thrust, keep progressing and permit the tug-assisted departure',()=>{
  const s=niigata(),b=s.own;
  advanceFrame(s,10);assert.ok(s.mooring.work.guardTugs);
  assert.equal(adjustAlongside(s),false);
  assert.ok(setDocking(s,true));
  dockingOrder(s,{bow:.4});advanceFrame(s,.2);
  assert.ok(!b.docking.powered&&s.mooring);
  setDocking(s,false);commandSpeed(b,4);advanceFrame(s,1);
  assert.equal(b.throttle,0);
  advanceFrame(s,24);
  assert.ok(s.mooring.work.brake&&mayUnberth(s));
  assert.ok(startDeparture(s,true));
  assert.equal(tugProgress(s).need,1);
  assert.ok(departureOrder(s,'call'));
  advanceFrame(s,20);
  assert.ok(tugProgress(s).ready>=1);assert.ok(departureOrder(s,'direct'));
  advanceFrame(s,20);assert.ok(!s.mooring);
  commandHelm(b,5);commandSpeed(b,4);advanceFrame(s,2);
  assert.ok(b.speed>0&&b.helm===5&&b.throttle>0);assert.equal(s.ended,null);
});

test('Niigata West · speed, pilot-secured line, collision and anchoring guards remain in force',()=>{
  const s=niigata('ferry144',17,5);
  assert.equal(tugBlock(s),'speed');assert.equal(tugOrder(s,'sb','call'),false);
  const m=niigata();advanceFrame(m,2);
  m.mooring.work.pilotSecured=true;assert.equal(adjustAlongside(m),false);
  assert.ok(m.mooring);
  const a=niigata();a.anchor={};assert.equal(adjustAlongside(a),false);
  const crash=niigata('ferry144',-3,5);assert.equal(crash.ended,'land');
  assert.equal(adjustAlongside(crash),false);assert.equal(setDocking(crash,true),false);
});
