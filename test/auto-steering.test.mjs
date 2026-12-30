import test from 'node:test';
import assert from 'node:assert/strict';
import {startSim,makeCoast,advanceFrame,setWater} from '../src/simulation.js';
import {setAutomatic,manualControl,pilotOptions} from '../src/auto-steering.js';
import {commandHelm,commandSpeed} from '../src/orders.js';
import {KNOT} from '../src/units.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

const chart=makeCoast(coast);
function start(mode='north'){
  const sim=startSim(ships,{features:[]},chart,mode);
  sim.traffic=[];
  setWater(sim,Date.UTC(2026,4,20),()=>null);
  return sim;
}
const motion=b=>[b.x,b.z,b.heading,b.speed,b.rudder,b.actualRudder,b.throttle,b.yawRate];
test('a moving manual ship retains every control and momentum during an autopilot handover',()=>{
  const sim=start(),b=sim.own;
  assert.equal(sim.automatic,undefined);
  assert.deepEqual(pilotOptions(sim),['manual','hold','route','avoid']);
  commandHelm(b,15);commandSpeed(b,9);
  advanceFrame(sim,1,3);
  const before=motion(b);
  assert.ok(setAutomatic(sim,'hold'));
  assert.deepEqual(motion(b),before);
  const target=sim.automatic.targetHeading;
  advanceFrame(sim,1/60,1);
  assert.ok(Math.abs(b.rudder-before[4])<=4/60+1e-8);
  assert.equal(b.throttle,before[6]);
  advanceFrame(sim,1,10);
  assert.equal(target,sim.automatic.targetHeading);
  const now=motion(b);manualControl(sim);
  assert.deepEqual(motion(b),now);
  assert.equal(b.steady,null);
  assert.equal(sim.automatic,undefined);
  commandHelm(b,-15);
  assert.ok(setAutomatic(sim,'route'));
  advanceFrame(sim,1/60,1);
  assert.ok(b.rudder< -14.9);
  assert.ok(Math.abs(b.throttle-now[6])<.001);
  assert.equal(sim.automatic.interventions,1);
});
test('a lateral deviation gets a downstream intercept, and an obstructed return orders a stop',()=>{
  const sim=start(),b=sim.own;
  b.x+=290;
  assert.ok(setAutomatic(sim,'route'));advanceFrame(sim,.1,1);
  const s=sim.automatic;
  assert.equal(s.stage,'rejoin');
  assert.ok(s.intercept.z<b.z-530);
  assert.ok(s.targetKnots<=6);
  assert.ok(s.targetHeading>325&&s.targetHeading<360);
  sim.coast={...chart,ground:p=>p.z<b.z-250};
  advanceFrame(sim,1,2);
  assert.ok(s.blocked);
  assert.equal(s.targetKnots,0);
  assert.equal(s.stage,'wait');
  assert.ok(!sim.ended);
});
test('south transit follows the western approach all the way to the E line',()=>{
  const sim=start('south');
  assert.ok(setAutomatic(sim,'route'));
  for(let k=0;k<490&&!sim.ended;k++)advanceFrame(sim,1,10);
  assert.equal(sim.ended,'passed');
  assert.ok(sim.trip.exited&&sim.trip.crossedE);
  assert.ok(!sim.trip.offSide);
});
test('restricted equipment and unrelated routes cannot accidentally run a berth program',()=>{
  const sim=start();
  assert.equal(setAutomatic(sim,'berth'),false);
  sim.anchor={};
  assert.deepEqual(pilotOptions(sim),['manual']);
  delete sim.anchor;
  sim.own.speed=.5*KNOT;
  assert.equal(setAutomatic(sim,'hold'),false);
  assert.equal(setAutomatic(sim,'missing'),false);
  sim.freeSailing=true;
  assert.equal(setAutomatic(sim,'avoid'),false);
});
