import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gear} from '../src/anchor.js';
import {windStep} from '../src/wind-drift.js';
import ships from '../data/ships.json' with {type:'json'};

for(const key of ['cutter9','cutterWhite'])test(key+' uses open-boat windage in a beam wind',()=>{
  const spec=ships[key],{side,mass}=gear(spec);
  assert.equal(side,9);
  assert.equal(mass,1500);
  const b={spec,x:0,z:0,heading:0,speed:0};
  for(let i=0;i<600;i++)windStep(b,{wind:8,from:90,wave:0},1/60);
  assert.ok(b.windSway<0&&b.windSway>-.5);
  assert.ok(b.x<0&&b.x>-5);
  assert.equal(b.z,0);
  windStep(b,null,1/60);
  assert.equal(b.windSway,0);
});
