import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gradientRate,tideYaw} from '../src/kurushima.js';
import {createBoat,setCruise,stepBoat,KNOT} from '../src/dynamics.js';
import {startWest} from '../src/western.js';
import {presetTime} from '../src/preset.js';
import ships from '../data/ships.json' with {type:'json'};
test('No yaw in a uniform field. Reverse shear or a uniform lateral offset has the expected effect.',()=>{
  for(const length of [10,151,200,364]){
    assert.equal(gradientRate(length,()=>5),0);
    for(const sign of [-1,1])assert.ok(Math.abs(gradientRate(length,s=>5+sign*s*.002)-sign*.002)<1e-12);
  }
});
test('Opposite tidal phases reverse the cross-current yaw at the western bend',()=>{
  const sample=flow=>tideYaw(132.990,34.1285,0,151,flow,0);
  assert.ok(sample('N')<0);
  assert.ok(Math.abs(sample('N')+sample('S'))<1e-10);
  const boat=setCruise(createBoat(ships.escort),12);
  stepBoat(boat,1/60,0,sample('N'));
  assert.equal(boat.actualRudder,0);assert.equal(boat.helm,0);
  assert.ok(boat.yawRate<0&&boat.yawRate>sample('N'));
});
test('Tidal gradient restricted to the Kurushima passage and disabled with tide',()=>{
  for(const [id,enabled] of [['kanmon',false],['akashi',false],['kurushima',true],['kurushimaEast',true]]){
    const sim=startWest(ships,id,'escort','N',1,presetTime(12));
    assert.equal(!!sim.current?.gradient,enabled);
    sim.driftOff=true;
    assert.equal(sim.west.water(sim.epoch,sim.own.x,sim.own.z).gradient,0);
  }
});
test('A stopped ship cannot generate steering at zero through-water speed from the rudder alone',()=>{
  const boat=createBoat(ships.escort);boat.rudder=15;
  for(let i=0;i<600;i++)stepBoat(boat,1/60);
  assert.ok(boat.actualRudder>0);assert.equal(boat.yawRate,0);
  const forward=setCruise(createBoat(ships.escort),12);
  forward.rudder=15;
  for(let i=0;i<600;i++)stepBoat(forward,1/60);
  assert.ok(forward.yawRate>0&&forward.speed>0*KNOT);
});
