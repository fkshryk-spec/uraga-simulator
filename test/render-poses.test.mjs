import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {STEP} from '../src/simulation.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hooks=registerHooks({resolve(id,c,next){return id==='three'?{url,shortCircuit:true}:next(id,c)}});
const {renderPoses}=await import('../src/view.js');
hooks.deregister();
const near=(v,expected)=>assert.ok(Math.abs(v-expected)<1e-9,`${v} ≠ ${expected}`);

test('own ship and contacts move smoothly on intermediate frames without changing physics',()=>{
  const at=renderPoses(),sim={time:0,frameRemainder:0};
  const own={x:0,z:0,heading:0,speed:6},other={x:10,z:10,heading:0};
  const a=at(own,sim),b=at(other,sim);
  sim.time=STEP;own.x=.1;own.heading=.01;other.z=9.8;
  assert.equal(a,at(own,sim));
  near(a.x,0);
  sim.frameRemainder=.5;
  assert.equal(a,at(own,sim));
  assert.equal(b,at(other,sim));
  near(a.x,.05);near(a.heading,.005);near(b.z,9.9);
  assert.deepEqual(own,{x:.1,z:0,heading:.01,speed:6});
  assert.deepEqual(other,{x:10,z:9.8,heading:0});
  assert.deepEqual(sim,{time:STEP,frameRemainder:.5});
  sim.time=4*STEP;sim.frameRemainder=.25;own.x=.4;own.speed=5;
  near(at(own,sim).x,.325);
  assert.equal(a.speed,5);
});

test('visual heading takes the short arc and discards motion on relocation, rewind and end',()=>{
  const at=renderPoses(),sim={time:0,frameRemainder:0};
  const ship={x:0,z:0,heading:179*Math.PI/180};
  at(ship,sim);
  sim.time=STEP;sim.frameRemainder=.5;ship.heading*=-1;
  near(Math.abs(at(ship,sim).heading),Math.PI);
  sim.time=2*STEP;ship.x=1000;
  near(at(ship,sim).x,1000);
  sim.time=0;ship.x=999.9;
  near(at(ship,sim).x,999.9);
  for(const flag of ['cover','atPark','ended']){
    sim[flag]=true;
    assert.equal(at(ship,sim),ship);
    delete sim[flag];
    sim.time+=STEP;ship.x+=.1;
    near(at(ship,sim).x,ship.x);
  }
});
