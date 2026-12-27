import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise,stepBoat} from '../src/dynamics.js';
import {merchantRoutes} from '../src/simulation.js';
import {sourceLedger} from '../src/ship-sources.js';

test('1912 passenger liner keeps its anonymous display name and trial settings',()=>{
  const p=ships.liner1912;
  assert.equal(p.name,'1912年 大型客船');
  assert.equal(sourceLedger.vessels.liner1912.name[0],p.name);
  assert.equal(merchantRoutes.filter(o=>o.key==='liner1912').length,4);
  const boat=setCruise(createBoat(p),20);
  boat.throttle=-1;
  let i=0;
  while(boat.speed>0&&i<6000){stepBoat(boat,.05);i++}
  assert.ok(Math.abs(-boat.z/.9144-850)<1,-boat.z/.9144);
  assert.ok(Math.abs(i*.05-195)<.2,i*.05);
});
