import test from 'node:test';
import assert from 'node:assert/strict';
import {vesselLighting} from '../src/vessel-signals.js';

const lights=(navStatus,speed=0,spec={})=>vesselLighting({navStatus,speed,spec:{length:65,...spec}});
test('AIS NUC, RAM, CBD have different day shapes and night lights',()=>{
  for(const [code,shapes,special] of [[2,'BB','RR'],[3,'BDB','RWR'],[4,'C','RRR']]){
    const v=lights(code);
    assert.equal(v.shapes,shapes);assert.equal(v.special,special);
    assert.equal(v.running,code===4);
    const moving=lights(code,5);
    assert.ok(moving.running);
    assert.equal(moving.foreCount,code===2?0:1);
    assert.equal(moving.aftMast,code!==2);
  }
  const report=vesselLighting({navStatus:3,speed:0,spec:{length:110},routeHeld:true,reportedSog:6});
  assert.ok(report.running);
});
test('anchored, moored, aground, fishing, sailing, towing and ordinary profiles',()=>{
  assert.equal(lights(0).shapes,'');
  assert.equal(lights(1).shapes,'B');
  assert.ok(lights(1,0,{length:100}).deck);
  assert.equal(lights(5).visible,false);
  assert.equal(lights(6).shapes,'BBB');
  assert.equal(lights(6).special,'RR');
  assert.equal(lights(6,0,{length:11}).special,'');
  assert.ok(lights(6).anchor);
  assert.equal(lights(7).shapes,'H');
  assert.equal(lights(7).special,'RW');
  assert.equal(lights(7,0,{fishingMethod:'trawl'}).special,'GW');
  assert.equal(lights(8).foreCount,0);
  assert.equal(lights(11,5,{towLengthM:201}).shapes,'D');
  assert.equal(lights(11,5,{towLengthM:201}).foreCount,3);
  assert.ok(lights(11).towingLight);
  assert.equal(lights(12).towingLight,false);
});
