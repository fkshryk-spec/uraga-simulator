import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {orders} from '../src/orders.js';
import {domesticHull} from '../src/coastal-fleet.js';
import {hiddenShip,excluded,foreign} from '../src/passage-rules.js';
import {regions} from '../src/world.js';
import {performanceTrials,performanceCard} from '../src/performance-card.js';
import {sourceLedger,modelFigures} from '../src/ship-sources.js';
import {canUseWing} from '../src/optics.js';
import {bridgePose,bridgeLook} from '../src/bridge-camera.js';

const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const id='cargoFerry121',spec=ships[id];

test('121 m vehicle ferry has one CPP, separate estimated settings and unbranded credits',()=>{
  assert.deepEqual([spec.length,spec.beam,spec.draft,spec.gt,spec.passengerCapacity],[121,16.5,5.3,2558,12]);
  assert.equal(spec.appearance,id);
  assert.equal(spec.shafts,1);
  assert.equal(spec.propulsion,'diesel-cpp');
  assert.ok(!spec.twinShaft&&spec.handlingEstimate);
  assert.equal(sourceLedger.vessels[id].refs[0].url,spec.draftSource);
  assert.equal(sourceLedger.vessels[id].name[0],spec.name);
  assert.match(modelFigures(id),/旅客定員12名/);
  assert.match(performanceCard(spec),/右舷船尾.*推定/);
  assert.deepEqual(orders(spec).ahead.map(o=>o.v),[4,6,8,10,19,21.5]);
  const {turn,stop12,stopMax}=performanceTrials(spec);
  assert.equal(Math.round(turn.tactical),386);
  assert.deepEqual([stop12,stopMax].map(s=>Math.round(s.metres)),[126,296]);
});

test('domestic-only cargo ferry stays out of international menus and retains handheld binoculars',()=>{
  assert.equal(canUseWing(spec),false);
  assert.ok(domesticHull(spec)&&domesticHull({appearance:id})&&domesticHull({id}));
  assert.equal(excluded('ikiTsushima',id),'');
  for(const mode of [...Object.keys(regions).filter(foreign),'world']){
    assert.ok(hiddenShip(mode,id)&&excluded(mode,id),mode);
  }
});

test('cargo hull matches length, beam and draft, with a single outboard ramp on the aft starboard quarter',()=>{
  const hull=makeBoat(id,spec.length,spec.beam),bounds=new T.Box3().setFromObject(hull,true);
  assert.deepEqual([bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z],[-8.25,8.25,-60.5,60.5]);
  assert.ok(Math.abs(bounds.min.y+5.3)<1e-5);
  const ray=new T.Raycaster();
  const atSide=(sign,z)=>{
    ray.ray.origin.set(sign*10,4.2,z);
    ray.ray.direction.set(-sign,0,0);
    return Math.abs(ray.intersectObject(hull,true)[0].point.x);
  };
  for(const z of [38.51,43.51,47.51]){
    assert.ok(atSide(1,z)>8.2&&atSide(-1,z)<7.96);
  }
  const eye=bridgePose(spec,bridgeLook());
  ray.ray.origin.set(eye.x,eye.y,eye.z);
  ray.ray.direction.set(0,Math.sin(eye.pitch),-Math.cos(eye.pitch));
  assert.equal(ray.intersectObject(hull,true).length,0);
});
