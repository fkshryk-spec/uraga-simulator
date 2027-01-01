import assert from 'node:assert/strict';
import test from 'node:test';
import {patrolRoutes,startSim,makeCoast,STEP,tick,touch} from '../src/simulation.js';
import {merchantGear,KNOT} from '../src/dynamics.js';
import {dockingGear} from '../src/docking-drive.js';
import {orders,commandSpeed} from '../src/orders.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import records from '../data/ship-sources.json' with {type:'json'};

const shore=makeCoast(coast);
function launch(id='patrol428'){
  const sim=startSim(ships,{features:[]},shore,id);
  sim.traffic=[];
  return sim;
}
test('42.8 m patrol vessel uses published particulars, merchant helm and a bow jet only',()=>{
  const b=ships.patrol428;
  assert.deepEqual([b.length,b.beam,b.draft,b.serviceKnots,b.maxKnots,b.shafts,b.engineKw],[42.8,7,2.8,14,25,2,4992]);
  assert.ok(b.handlingEstimate&&merchantGear(b));
  const rig=dockingGear(b);
  assert.deepEqual([rig.kind,rig.pitch,rig.bow,rig.stern],['twin','CPP',true,false]);
  assert.deepEqual(orders(b).ahead.slice(-2).map(x=>[x.en,x.v]),[['Cruise',14],['Max',25]]);
  assert.equal(records.vessels.patrol428.refs[0].url,b.draftSource);
});
test('six patrol starts preserve Uraga direction, hull and intended speed',()=>{
  for(const key of Object.keys(ships).filter(k=>ships[k].patrol)){
    assert.deepEqual(patrolRoutes.filter(r=>r.key===key).map(e=>e.route),['north','south','free','inbound','outbound','harumiRun'],key);
  }
  for(const {scenario,route,key} of patrolRoutes){
    const sim=launch(scenario);
    assert.equal(sim.own.spec,ships[key]);
    assert.equal(sim.mode,route);
    assert.equal(sim.own.speed/KNOT,route==='free'?0:12);
    for(let i=0;i<60;i++)tick(sim,STEP);
    assert.equal(sim.ended,null);
    assert.ok(Number.isFinite(sim.own.heading+sim.own.x+sim.own.z));
    assert.ok(!sim.patrolHold);
  }
});
test('patrol stops clear of traffic and can move away under its own power',()=>{
  const sim=launch(),b=sim.own;
  const t={id:'fixture',active:true,x:b.x,z:b.z-62,heading:0,spec:{length:60,beam:9},speed:0,dx:0,dz:0};
  sim.traffic.push(t);
  tick(sim);
  assert.ok(sim.patrolHold>0);
  assert.ok(t.active&&!touch(b,t));
  assert.equal(b.speed,0);
  assert.equal(b.throttle,0);
  const z=b.z;
  commandSpeed(b,-4);
  for(let i=0;i<360;i++)tick(sim);
  assert.ok(b.z>z&&!touch(b,t));
  assert.equal(sim.ended,null);
});
test('shore hold cancels thrust before contact, without changing the merchant rules',()=>{
  for(const id of ['patrol428','north']){
    const sim=launch(id),b=sim.own,z=b.z;
    sim.coast={...shore,ground:h=>h.z<z-6};
    tick(sim);
    if(id==='north')assert.equal(sim.ended,'land');
    else{
      assert.ok(sim.patrolHold>0);
      assert.equal(sim.ended,null);
      assert.deepEqual([b.z,b.throttle,b.yawRate,b.speed],[z,0,0,0]);
    }
  }
});
