import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reserveYardSpace } from '../build-roofs.mjs';
import { project } from '../src/coordinates.js';
import { bayQuays } from '../src/bay-landmarks-data.js';
import chiba from '../data/chiba-buildings.json' with {type:'json'};

test('Exclude cargo only on occupied slots at both detail levels, even on a rotated quay',()=>{
  const q=['q','box',139.75,35.25,145,90],{x,z}=project(q[2],q[3]);
  const rows=[[8,x-63,z-47,-2,-2,2,-2,2,2,-2,2]];
  const data=[{x,z,side:500,rows}];
  const m=reserveYardSpace(data,{},[q]);
  assert.deepEqual(m.q,{'0':1|(1<<24)});
  reserveYardSpace(data,m,[q]);
  assert.deepEqual(m.q,{'0':1|(1<<24)});
  assert.deepEqual(reserveYardSpace(data,{},[[...q.slice(0,5),0]]),{});
});

test('Chiba terminal stacks leave room for the real waterside shed',()=>{
  const q=bayQuays.find(([name])=>name==='千葉中央');
  const rows=chiba.roofs.filter(([,x,z])=>Math.abs(x-31395)<3&&Math.abs(z+38351)<3);
  assert.ok(rows.length>0);
  const masks=reserveYardSpace([{x:31395,z:-38351,side:2600,rows}],{},[q]);
  assert.ok(Object.values(masks[q[0]]).some(mask=>(mask&0xffffff)&&(mask>>>24)));
});
