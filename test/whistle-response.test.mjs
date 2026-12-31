import test from 'node:test';
import assert from 'node:assert/strict';
import {signalTraffic,planTraffic} from '../src/giveway.js';
import {startSim,project,makeCoast,readTraffic,tick} from '../src/simulation.js';
import {unproject} from '../src/coordinates.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {zone} from '../src/zones.js';
import {createBoat} from '../src/dynamics.js';
import ships from '../data/ships.json' with {type:'json'};
import bay from '../data/coast.json' with {type:'json'};
const coast=makeCoast(bay);
function approach(nav=0,sog=0,hdg=90){
  const sim=startSim(ships,{features:[]},coast,'free');
  const point=project(139.817391,35.16936);
  point.x-=60;point.z-=90;
  const {lon,lat}=unproject(point);
  const props={type:37,heading:hdg,cog:hdg,sog,nav_status:nav,kind:'vessel',length:12,beam:4};
  // Snapshot precedes the approach. Never create a contact inside the departure exclusion circle.
  sim.traffic=readTraffic({features:[{id:'fixture',geometry:{type:'Point',coordinates:[lon,lat]},properties:props}]},ships,sim.own,true);
  sim.own=createBoat(ships.ferry73,point.x-195,point.z,Math.PI/2);
  sim.zone=zone(sim.own);sim.signal={};
  return sim;
}
function blow(sim){
  signalTraffic(sim,0);
  planTraffic(sim,1,0);
  assert.equal(sim.traffic[0].whistleLeg,undefined);
  planTraffic(sim,1,1000);
}
test('Hamakanaya · an underway stopped AIS replay clears the bow gradually and stops again',()=>{
  const sim=approach(),t=sim.traffic[0],{x,z}=t;
  assert.ok(!coast.ground(sim.own)&&!coast.ground(t));
  blow(sim);
  assert.equal(sim.signal.response,'moving');
  assert.equal(t.x,x);assert.equal(t.z,z);
  for(let i=0;i<1500;i++){
    const before={...t};
    tick(sim,.1);
    assert.ok(Math.hypot(t.x-before.x,t.z-before.z)<.13);
    assert.ok(t.active&&!sim.ended&&!coast.ground(t));
  }
  assert.ok(Math.abs(t.z-z)>(sim.own.spec.beam+t.spec.beam)/2+5);
  assert.equal(t.speed,0);assert.equal(t.reportedSog,0);
  assert.equal(t.whistleLeg,undefined);
});
test('moving traffic resumes base course, without changing the reported speed or course',()=>{
  const sim=approach(0,3),t=sim.traffic[0],{z,baseHeading,reportedSog}=t;
  blow(sim);
  assert.equal(sim.signal.response,'moving');
  for(let i=0;i<550;i++)tick(sim,.1);
  assert.ok(t.active&&!sim.ended&&!coast.ground(t));
  assert.equal(t.whistleLeg,undefined);
  assert.equal(t.baseHeading,baseHeading);
  assert.equal(t.reportedSog,reportedSog);
  assert.ok(Math.abs(t.z-z)>19&&t.speed>1.5);
});
test('a checkpoint preserves whistle propagation time',()=>{
  const sim=approach();
  sim.signal.start=1000;
  signalTraffic(sim,1000);
  const arrival=sim.traffic[0].whistleDue;
  const entry=snapshot(sim,{},1100);
  restore(sim,entry,30100);
  assert.equal(sim.traffic[0].whistleDue,arrival+(30100-1100));
  planTraffic(sim,1,30101);
  assert.equal(sim.traffic[0].whistleLeg,undefined);
  planTraffic(sim,1,31000);
  assert.ok(sim.traffic[0].whistleLeg);
});
test('Anchored, moored, constrained, unknown stationary, scheduled and shared ships are never commanded',()=>{
  for(const more of [{navStatus:1},{navStatus:2},{moored:true},{navStatus:5},{restricted:true},{ghost:true},{reference:true},{line:true},{navStatus:null},{noBearing:true}]){
    const sim=approach(),t=Object.assign(sim.traffic[0],more);
    signalTraffic(sim,0);
    assert.equal(t.whistleDue,undefined);
  }
});
test('Blocked channels, other hulls, off-axis and astern reports do not get a forced course',()=>{
  for(const type of ['bank','traffic','abeam','astern']){
    const sim=approach(),t=sim.traffic[0];
    if(type==='bank')sim.coast={ground:p=>p.x>t.x+10};
    if(type==='traffic')sim.traffic.push({...t,x:t.x+26,moored:true});
    if(type==='abeam')t.z+=80;
    if(type==='astern')t.x=sim.own.x-100;
    blow(sim);
    assert.equal(t.whistleLeg,undefined);
    assert.equal(t.speed,0);
  }
});
test('only nearest suitable vessel reacts, including moving reports held for lack of a through route',()=>{
  const sim=approach(15,3),t=sim.traffic[0];
  Object.assign(t,{routeHeld:true,speed:0,dx:0,dz:0});
  sim.traffic.push({...t,x:t.x+130});
  blow(sim);
  assert.ok(t.whistleLeg&&t.speed>0);
  assert.equal(sim.traffic[1].whistleDue,undefined);
  assert.equal(t.reportedSog,3);
});
