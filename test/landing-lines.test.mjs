import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {tick,advanceFrame} from '../src/simulation.js';
import {setCruise} from '../src/dynamics.js';
import {demand,landingAt,cargoStatus,releaseLines} from '../src/coastal-berth.js';
import {ikiPorts} from '../src/iki-ports.js';
import {snapshot,restore} from '../src/voyage-log.js';

for(const id of ['coastal499','oil499','box499','cement499'])test('Chiba Chuo · '+id+' moves in, makes fast, holds and casts off',()=>{
  const s=startWest(ships,'chiba',id,'archive',127),b=s.own;
  s.driftOff=true;
  const gap=landingAt(s).gap;
  assert.ok(gap>5);
  assert.ok(!s.coast.ground(b));
  demand(s,1);
  advanceFrame(s,b.spec.joystick?18:6);
  demand(s);
  advanceFrame(s,9);
  assert.ok(s.berthFace.gap<3.8&&s.berthFace.gap>0);
  assert.equal(s.mooring.side,1);
  // Head and stern winches still take up slack after the first line is sent.
  // Check that motion before testing that the secured ship holds against current.
  const initial=s.berthFace.gap;
  advanceFrame(s,33);
  assert.ok(s.mooring.work.brake);
  assert.ok(s.berthFace.gap>0&&s.berthFace.gap<=initial+.001&&!s.coast.ground(b));
  const at=[b.x,b.z],log=snapshot(s);
  s.driftOff=false;s.current={vx:1,vz:.2};s.refreshAt=s.time+100;
  advanceFrame(s,15);assert.deepEqual([b.x,b.z],at);
  releaseLines(s);
  assert.ok(!s.mooring);
  restore(s,log);assert.equal(s.mooring.side,1);
  setCruise(s.own,1);tick(s);
  assert.ok(!s.mooring);assert.equal(s.ended,null);
});
function berth(key,angle=0){
  const s=startWest(ships,'ikiTsushima'),{a,b}=ikiPorts[key];
  const toLocal=s.west.geography.toLocal,p=toLocal(...a),q=toLocal(...b);
  const yaw=Math.atan2(q.x-p.x,p.z-q.z);
  const offset=Math.abs(Math.sin(angle))>.9?64:10;
  Object.assign(s.own,{x:(p.x+q.x)/2-offset*Math.cos(yaw),z:(p.z+q.z)/2-offset*Math.sin(yaw),heading:yaw+angle});
  setCruise(s.own,0);s.driftOff=true;s.traffic=[];
  tick(s);return s;
}
for(const key of ['hakata','gonoura','izuhara'])test('121 m · secure starboard landing at '+key,()=>{
  const s=berth(key);
  assert.equal(cargoStatus(s),'pending');
  advanceFrame(s,3);
  assert.equal(s.ended,null);
  assert.equal(cargoStatus(s),'ready');
  assert.equal(s.mooring.edge.key,key);
  releaseLines(s);
  assert.equal(cargoStatus(s),'pending');
  if(key==='gonoura')assert.equal(s.west.toIzuhara,true);
});
test('121 m · ramp cannot be used port-side, bow-to or stern-to, Ashibe does not accept lines',()=>{
  for(const [a,status] of [[Math.PI,'port'],[Math.PI/2,'bow'],[-Math.PI/2,'stern']]){
    const s=berth('gonoura',a);advanceFrame(s,2);
    assert.equal(cargoStatus(s),status);
  }
  const s=berth('ashibe');advanceFrame(s,3);
  assert.equal(cargoStatus(s),'ashibe');
  assert.ok(!s.mooring);assert.equal(s.ended,null);
});
