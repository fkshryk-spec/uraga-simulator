import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {cargoOrder,landingAllowed,beachPart} from '../src/transport-landing.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
const start=(part,id='transport120')=>startWest(ships,'izuRun',id,'archive',part);
for(const [id,part] of [['transport80',beachPart],['transport120',329]]){
  test(id+' · practice landing, deploy, unload, reload, retract and leave',()=>{
    const s=start(part,id),b=s.own;
    advanceFrame(s,3);
    if(part!==beachPart){assert.ok(!landingAllowed(s));advanceFrame(s,31);}
    assert.ok(!s.ended&&landingAllowed(s));
    assert.equal(s.mooring?.side,part===beachPart?undefined:1);
    assert.equal(cargoOrder(s,'unload'),false);
    assert.ok(cargoOrder(s,'open'));
    const {x,z}=b;
    b.throttle=1;
    advanceFrame(s,6);
    assert.ok(b.ramp>.4&&b.ramp<.6);
    assert.equal(cargoOrder(s,'unload'),false);
    advanceFrame(s,7);
    assert.equal(b.ramp,1);
    assert.ok(cargoOrder(s,'unload'));
    advanceFrame(s,30);
    assert.ok(Math.abs(b.unloaded-.5)<.001);
    assert.equal(cargoOrder(s,'close'),false);
    advanceFrame(s,31);
    assert.equal(b.unloaded,1);
    assert.ok(cargoOrder(s,'load'));
    advanceFrame(s,61);
    assert.equal(b.unloaded,0);
    assert.ok(cargoOrder(s,'close'));
    advanceFrame(s,13);
    assert.equal(b.ramp,0);
    assert.ok(!s.ended&&Math.hypot(b.x-x,b.z-z)<.5);
    b.throttle=-1;
    advanceFrame(s,8);
    assert.ok(!s.ended&&b.speed<0&&!s.mooring);
  });
}
test('transport · reject large beaching, underway or port side discharge',()=>{
  assert.throws(()=>start(beachPart));
  for(const part of [309,330]){
    const s=start(part);
    advanceFrame(s,3);
    assert.equal(landingAllowed(s),false);
    assert.equal(cargoOrder(s,'open'),false);
  }
});
