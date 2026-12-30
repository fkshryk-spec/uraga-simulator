import test from 'node:test';
import assert from 'node:assert/strict';
import {tugOrder,tugStep,bollardPull} from '../src/tug.js';
import {KNOT} from '../src/dynamics.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {beginManualLines} from '../src/manual-lines.js';
import {demand} from '../src/coastal-berth.js';
const port=(speed=0)=>({west:{tide:{}},own:{x:0,z:0,speed,heading:0,yawRate:0,
  spec:{model:'cargo',beam:21,length:145,draft:6.3,displacementTons:14000}}});
function step(s,seconds){
  for(let i=0;i<seconds*20;i++){
    s.own.z-=s.own.speed*.05;
    tugStep(s,.05);
  }
}
test('Tug power is calibrated at exact half, strong and full bollard pull',()=>{
  for(const action of ['push','pull']){
    const rated=bollardPull('head',action,4);
    assert.equal(bollardPull('head',action,2),rated*.5);
    assert.equal(bollardPull('head',action,3),rated*.79);
    const s=port();
    tugOrder(s,'pm','call');
    assert.ok(tugOrder(s,'pm',action,2));
    step(s,52);
    assert.ok(Math.abs(Math.abs(s.tugs.sideForce)-rated*.5)<.02);
    assert.equal(s.tugs.moment,0);
    assert.ok(tugOrder(s,'pm',action,4));step(s,25);
    assert.ok(Math.abs(Math.abs(s.tugs.sideForce)-rated)<.02);
    assert.equal(tugOrder(s,'pm','release'),false);
    tugOrder(s,'pm','stop');step(s,6);
    assert.ok(tugOrder(s,'pm','release'));
  }
});
test('Ship advance and station approach share a single world speed budget; cast-off is independent',()=>{
  const s=port(4*KNOT);
  assert.ok(tugOrder(s,'sb','call'));
  const t=s.tugs.boats[0],phases=new Set();
  let p=t.pose;
  for(let i=0;i<31*20;i++){
    step(s,.05);
    assert.ok(Math.hypot(p.x-t.pose.x,p.z-t.pose.z)<=6*KNOT*.05+1e-8);
    p=t.pose;phases.add(t.phase);
  }
  assert.deepEqual([...phases],['approach','rig','ready']);
  assert.ok(tugOrder(s,'sb','release'));
  const a=s.tugs.leaving[0],start={...a.pose};
  step(s,1);
  assert.ok(a.pose.x>start.x&&a.pose.x-start.x<3);
  assert.equal(a.pose.z,start.z);assert.equal(s.tugs.sideForce,0);
  step(s,30);assert.equal(s.tugs.leaving.length,0);
});
test('Only push stations accept a head tug, paired loads cancel torque, abrupt rotation releases',()=>{
  const s=port();
  assert.equal(tugOrder(s,'fore','call',2,'head'),false);
  for(const slot of ['pb','pa']){
    assert.ok(tugOrder(s,slot,'call'));
    assert.ok(tugOrder(s,slot,'push',2));
  }
  step(s,38);assert.equal(s.tugs.moment,0);assert.ok(s.tugs.sideForce>50);
  s.own.heading+=.02;step(s,.05);
  assert.equal(s.tugs.boats.length,0);assert.equal(s.tugs.sideForce,0);
});
test('Tugs make fast and work while manually handling mooring lines at Chiba',()=>{
  const s=startWest(ships,'chiba','coastal499','archive',127);
  s.driftOff=true;s.traffic=[];s.feed={weather:null};
  demand(s,1);advanceFrame(s,18);demand(s);advanceFrame(s,44);
  assert.ok(beginManualLines(s));
  const work=s.mooring.work.manual,side=s.mooring.side>0?'pm':'sm';
  assert.ok(tugOrder(s,side,'call'));
  assert.ok(tugOrder(s,side,'pull',2));
  const p={x:s.own.x,z:s.own.z};
  advanceFrame(s,28);
  const t=s.tugs.boats[0];
  assert.equal(t.phase,'ready');assert.ok(t.tension>10);
  assert.equal(s.mooring.work.manual,work);
  assert.ok(Math.hypot(s.own.x-p.x,s.own.z-p.z)>.02);
});
