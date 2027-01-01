import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import geometry from '../data/coast.json' with {type:'json'};
import {KNOT,setCruise} from '../src/dynamics.js';
import {LIMIT,WARNING_KNOTS,makeCoast,startSim,setWater,tick} from '../src/simulation.js';
import {zone} from '../src/zones.js';
const coast=makeCoast(geometry);
test('Uraga keeps the lane direction and 12 kt limit with a 13 kt game warning',()=>{
  const sim=startSim(ships,{features:[]},coast,'cargo');
  assert.equal(sim.own.spec.length,200);
  assert.equal(LIMIT,12);assert.equal(WARNING_KNOTS,13);
  assert.equal(zone(sim.own).id,'uraga');
  assert.equal(zone(sim.own).wrong,false);
  assert.equal(zone({...sim.own,heading:Math.PI}).wrong,true);
  for(const k of [12,12.01,12.5,12.9,12.999,13,13.01,14,12.9,12]){
    const drift=k>13?-2:2;
    setCruise(sim.own,k);
    setWater(sim,0,()=>({vx:0,vz:-drift*KNOT}));
    tick(sim);
    assert.equal(sim.zone.limit,true);
    assert.ok(Math.abs(sim.sog-k-drift)<.0001);
    assert.equal(sim.over,k>=13,`STW ${k} kt`);
    assert.equal(sim.ended,null);
  }
});
test('the 200 m container vessel sails north under its own power without unintended scenario flags',()=>{
  const sim=startSim(ships,{features:[]},coast,'cargo');
  const start=sim.own.z;
  for(let i=0;i<60*150;i++)tick(sim);
  assert.equal(sim.ended,null);
  assert.equal(sim.zone.wrong,false);
  assert.equal(sim.over,false);
  assert.ok(start-sim.own.z>900);
});
