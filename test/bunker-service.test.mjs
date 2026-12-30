import test from 'node:test';
import assert from 'node:assert/strict';
import {startSim,advanceFrame,makeCoast} from '../src/simulation.js';
import {supplyStatus,supplyAction,receiverId} from '../src/bunker-service.js';
import {castSequence} from '../src/mooring-work.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

const shore=makeCoast(coast);
function runTo(sim,time,rate=1){
  while(sim.time<time-.0001&&!sim.ended)advanceFrame(sim,Math.min(.2,(time-sim.time)/rate),rate);
  assert.equal(sim.ended,null);
}
function exercise(){
  const sim=startSim(ships,{features:[]},shore,'bunkerPractice');
  runTo(sim,.4);
  return sim;
}
test('ship-to-ship training is isolated from AIS, live players, cargo vessels and regular routes',()=>{
  const sim=exercise();
  const {name,length,beam,draft}=sim.own.spec;
  assert.deepEqual([name,length,beam,draft],['燃料補給船95m級',95.6,15.8,4.4]);
  assert.equal(sim.traffic.length,1);
  const [host]=sim.traffic;
  assert.equal(host.id,receiverId);
  assert.equal(host.spec.appearance,'ferry145');
  for(const bad of [{observed:true},{exercise:false},{active:false},{moored:false},{spec:ships.container},{speed:2},{id:'ghost'}]){
    assert.ok(!supplyStatus({...sim,traffic:[{...host,...bad}]}));
  }
  for(const bad of [{mode:'chiba'},{ended:true},{own:{...sim.own,spec:ships.container}},{traffic:[]}]){
    assert.equal(supplyAction({...sim,...bad}),false);
  }
});
test('alongside assist is reversible and respects helm and engine input',()=>{
  const s=exercise();
  assert.equal(supplyStatus(s).phase,'approach');
  assert.equal(supplyAction(s),true);
  assert.equal(supplyAction(s),true);
  assert.ok(!s.swayAssist);
  s.own.throttle=.1;
  assert.equal(supplyAction(s),false);
  s.own.throttle=0;
  assert.equal(supplyAction(s),true);
  s.own.helm=12;
  runTo(s,1);
  assert.ok(!s.swayAssist);
});
for(const speed of [1,5,20])test('ferry alongside at '+speed+'× · secure lines before hose, stow and unmoor',()=>{
  const s=exercise(),old=s.own.x;
  assert.equal(supplyAction(s),true);
  runTo(s,6,speed);
  assert.ok(Math.abs(s.own.x-old)<2);
  runTo(s,24,speed);
  assert.equal(supplyStatus(s).phase,'lines');
  assert.equal(supplyAction(s),false);
  runTo(s,56,speed);
  assert.equal(supplyStatus(s).phase,'ready');
  assert.ok(!s.swayAssist);
  assert.equal(supplyAction(s),true);
  const start=s.time;
  for(const [t,phase,percent,reach] of [[3,'connect',0,.5],[24,'pump',.5,1],[45,'clear',1,.5],[49,'complete',1,0]]){
    runTo(s,start+t,speed);
    const st=supplyStatus(s);
    assert.equal(st.phase,phase);
    assert.ok(Math.abs(st.p-percent)<.01);
    assert.ok(Math.abs(st.reach-reach)<.01);
    assert.equal(supplyAction(s),false);
  }
  assert.equal(castSequence(s),true);
  assert.ok(!supplyStatus(s));
  runTo(s,start+68,speed);
  assert.ok(!s.mooring);
});
