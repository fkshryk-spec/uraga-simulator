import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame,STEP,tick} from '../src/simulation.js';
import {skipLock} from '../src/locks.js';
import {KNOT} from '../src/dynamics.js';
import {snapshot,restore} from '../src/voyage-log.js';

const start=(part=7)=>startWest(ships,'panama','container','archive',part);
const near=(actual,expected,tolerance=1e-5)=>assert.ok(Math.abs(actual-expected)<tolerance,
  `${actual} differs from ${expected}`);

test('Panama starts use the water surface on their own side of the gates',()=>{
  for(const [part,next,level] of [[0,0,0],[7,0,0],[8,1,26],[1,1,26],[2,3,0]]){
    const sim=start(part);
    assert.equal(sim.west.nextLock,next);
    assert.equal(sim.west.waterLevel,level);
    assert.equal(sim.west.lock,null);
    assert.equal(sim.draft,12);
    assert.ok(!sim.coast.ground(sim.own));
    assert.equal(skipLock(sim),false);
  }
  const sim=startWest(ships,'suez','container');
  tick(sim);
  assert.equal(sim.west.lock,undefined);
  assert.equal(skipLock(sim),false);
});

test('The six chambers take turns moving the vessel and changing the water level',()=>{
  const sim=start(),v=sim.west,b=sim.own;
  const seen=[];
  for(const [index,l] of v.locks.entries()){
    // Between flights place the ship on the approach for this unit test.
    const entry=l.totalLength/2+210;
    Object.assign(b,{x:l.x-l.sin*entry,z:l.z+l.cos*entry,heading:l.heading*Math.PI/180});
    assert.equal(v.waterLevel,l.from);
    let last=l.from,lifted=false;
    for(let i=0;i<Math.round(12/STEP);i++){
      tick(sim);
      assert.equal(sim.ended,null);
      assert.ok(sim.sog<=8.501);
      if(!v.lock)break;
      const {step,progress}=v.lock;
      assert.equal(v.lock.index,index);
      const key=index+'-'+step;
      if(seen.at(-1)!==key)seen.push(key);
      assert.ok(progress>=0&&progress<=1);
      assert.ok((v.waterLevel-last)*(l.to-l.from)>=-1e-10);
      if(Math.abs(last-v.waterLevel)>1e-6){
        lifted=true;
        const along=(b.x-l.x)*l.sin-(b.z-l.z)*l.cos;
        const side=(b.x-l.x)*l.cos+(b.z-l.z)*l.sin;
        near(along,l.totalLength*((step+.5)/l.steps-.5));
        assert.ok(Math.abs(side)+b.spec.beam/2<l.width/2);
        near(b.speed,0);
      }
      last=v.waterLevel;
    }
    assert.ok(lifted);
    assert.equal(v.lock,null);
    assert.equal(v.nextLock,index+1);
    assert.equal(v.waterLevel,l.to);
    near(b.speed,8.5*KNOT);
    const x=b.x,z=b.z;
    advanceFrame(sim,1);
    assert.ok(Math.hypot(b.x-x,b.z-z)>4);
  }
  assert.deepEqual(seen,['0-0','0-1','0-2','1-0','2-0','2-1']);
});

test('A saved lock sequence can resume, pause or skip and release at the same position',()=>{
  const sim=start();
  advanceFrame(sim,.1,200);
  assert.ok(sim.west.lock);
  advanceFrame(sim,2,200);
  assert.ok(sim.west.waterLevel>0&&sim.west.waterLevel<26/3);
  const page=snapshot(sim);
  const p=sim.west.lock.progress;
  advanceFrame(sim,2,0);
  assert.equal(sim.west.lock.progress,p);
  assert.ok(skipLock(sim));
  assert.equal(sim.west.waterLevel,26);
  assert.equal(sim.west.nextLock,1);
  assert.equal(sim.west.lock,null);
  const {x,z}=sim.own;
  assert.equal(skipLock(sim),false);
  restore(sim,page);
  assert.equal(sim.west.lock.progress,p);
  for(let i=0;i<720&&sim.west.lock;i++)tick(sim);
  near(sim.own.x,x);
  near(sim.own.z,z);
  near(sim.sog,8.5);
  assert.equal(sim.west.waterLevel,26);
});

test('Pickup requires a forward approach to the correct lock',()=>{
  const sim=start();
  sim.own.heading+=Math.PI;
  tick(sim);
  assert.equal(sim.west.lock,null);
  sim.own.heading-=Math.PI;
  sim.own.speed=0;
  tick(sim);
  assert.equal(sim.west.lock,null);
});
