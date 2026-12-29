import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {tick} from '../src/simulation.js';
import {setCruise} from '../src/dynamics.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {demand,berthAt,berthStatus,effect} from '../src/coastal-berth.js';
import {KNOT} from '../src/units.js';

function trial(id='coastal499',aomori=true){
  const s=startWest(ships,aomori?'aomori':'hakodate',id,'archive',aomori?15:16);
  s.traffic=[];s.driftOff=true;
  return s;
}
function run(s,n){
  for(let i=0;i<60*n;i++)tick(s);
  assert.equal(s.ended,null);
  assert.equal(s.coast.ground(s.own),false);
}
test('499 GT | steel carrier crabs into the berth, touches a fender and remains controllable',()=>{
  const s=trial(),b=s.own,heading=b.heading;
  assert.ok(berthAt(s).gap>19);
  demand(s,-1);
  run(s,51);
  assert.ok(Math.abs(b.heading-heading)<.001);
  assert.equal(berthStatus(s),'touch');
  assert.ok(s.berthFace.gap>0&&s.berthFace.gap<1);
  run(s,5);
  assert.equal(berthStatus(s),'rest');
  demand(s,1);run(s,21);demand(s);
  assert.ok(s.berthFace.gap>7);
});
test('499 GT | vectoring permits a pivot and slow ahead / astern; no held order on resume',()=>{
  const s=trial(),b=s.own,{x,z,heading}=b;
  demand(s,0,0,1);run(s,8);
  assert.ok(b.heading>heading+.08);
  assert.ok(Math.hypot(x-b.x,z-b.z)<.05);
  demand(s,0,1);run(s,12);assert.ok(b.speed>.5);
  demand(s);run(s,19);assert.ok(b.speed<.02);
  demand(s,0,-1);run(s,13);assert.ok(b.speed<-.45);
  restore(s,snapshot(s));
  assert.equal(s.own.throttle,0);
  assert.equal(s.berthing.assisted,false);
  run(s,18);assert.ok(Math.abs(s.own.speed)<.02);
});
test('499 GT | conventional models use independent bow thrust and retain the engine order',()=>{
  for(const key of ['box499','oil499','cement499']){
    const s=trial(key,false),b=s.own,{heading}=b;
    demand(s,-1,1,1);run(s,9);
    assert.equal(b.throttle,0);
    assert.ok(b.heading<heading-.05);
    assert.ok(s.berthFace.gap>0);
  }
  assert.equal(effect(0),1);
  assert.ok(effect(2*KNOT)>effect(3*KNOT));
  assert.equal(effect(-4*KNOT),0);
});
test('499 GT | firm contact is warned, outside the quay the ordinary ground rule stands',()=>{
  const s=trial(),b=s.own,f=berthAt(s);
  b.x+=22*f.nx;b.z+=22*f.nz;b.heading-=Math.PI/2;setCruise(b,8);
  run(s,3);
  assert.equal(berthStatus(s),'hard');
  assert.equal(b.speed,0);
  const plain=trial('container');
  assert.equal(berthAt(plain),null);
  const t=trial();
  t.coast={...t.coast,nearbyEdges:()=>[],ground:()=>true};
  tick(t);assert.equal(t.ended,'land');
});
