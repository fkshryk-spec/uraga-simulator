import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rateGuard,runAtRate} from '../src/passage-rate.js';
import {startWest} from '../src/western.js';
import {advanceFrame,makeCoast} from '../src/simulation.js';
import {commandHelm,commandSpeed} from '../src/orders.js';
import {setDocking,dockingOrder} from '../src/docking-drive.js';
import ships from '../data/ships.json' with {type:'json'};

function start(){
  const s=startWest(ships,'ryukyu','ferry199','archive',0);
  s.traffic=[];s.driftOff=true;s.groundVx=0;s.groundVz=-2;
  Object.assign(s.own,{heading:0,speed:2,helm:0,rudder:0});
  s.coast=makeCoast({polygons:[],bounds:s.coast.bounds});
  return s;
}
const guard=s=>rateGuard(s,5,()=>60);
test('沿岸・港内で2倍、15秒以内の接触見込みと浅瀬警報で等倍',()=>{
  const s=start(),b=s.own,x=b.x+b.spec.beam/2+20,z=b.z;
  s.coast=makeCoast({bounds:s.coast.bounds,polygons:[[[x,z-600],[x+50,z-600],[x+50,z+600],[x,z+600]]]});
  assert.equal(guard(s).rate,2);
  assert.equal(rateGuard(s,2,()=>60).note[0],'陸岸接近');
  assert.equal(rateGuard(s,2,()=>b.spec.draft).rate,1);
  s.shallowWarning=true;assert.equal(guard(s).rate,1);
  s.shallowWarning=false;s.groundVx=2;
  assert.equal(guard(s).rate,1);
  assert.match(guard(s).note[0],/接触/);
});

test('並航は2倍、接触予測と切迫したCPA警報は等倍',()=>{
  const s=start(),b=s.own,t={...b,x:b.x+100,active:true};
  s.traffic=[t];
  assert.equal(guard(s).rate,2);
  assert.equal(guard(s).note[0],'他船接近');
  s.contactAlert={seconds:46};assert.equal(guard(s).rate,2);
  s.contactAlert.seconds=45;assert.equal(guard(s).rate,1);
  s.contactAlert=null;t.dx=-8;
  assert.equal(guard(s).rate,1);
});

test('倍速中も舵・機関・スラスターの運動積分は等倍と同じ',()=>{
  for(const drive of [false,true]){
    const s=start(),normal=start();
    for(const sim of [s,normal]){
      const b=sim.own;
      if(drive){setDocking(sim,true);dockingOrder(sim,{bow:.65});assert.ok(b.docking);}
      else{commandHelm(b,5);commandSpeed(b,4);}
    }
    advanceFrame(normal,1);
    assert.equal(runAtRate(s,.5,2).rate,2);
    assert.ok(Math.abs(s.time-1)<1e-8);
    for(const k of ['x','z','speed','heading','rudder'])assert.ok(Math.abs(s.own[k]-normal.own[k])<1e-8,k);
  }
});
