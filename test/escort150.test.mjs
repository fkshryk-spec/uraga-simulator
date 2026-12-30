import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startSim,makeCoast,tick} from '../src/simulation.js';
import {nearbyQuays} from '../src/coastal-berth.js';
import {castSequence} from '../src/mooring-work.js';
import {regions} from '../src/world.js';
import {excluded,foreign} from '../src/passage-rules.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
const land=makeCoast(coast);
const start=mode=>startSim(ships,{features:[]},land,mode);

test('150 m domestic escort is distinct from the 151 m vessel and keeps its own particulars',()=>{
  const s=ships.escort150;
  assert.notEqual(s.name,ships.escort.name);
  assert.deepEqual([s.length,s.beam,s.draft,s.depthM,s.displacementTons,s.gasTurbines,s.shafts,s.powerPS,s.maxKnots],
    [150,16.4,4.8,9.8,4600,4,2,72000,30]);
  assert(s.handlingEstimate&&!s.sternMark&&!s.draftSource);
  for(const key of Object.keys(regions).filter(foreign))assert.ok(excluded(key,'escort150'),key);
  const sim=start('escort150'),z=sim.own.z;
  assert.equal(sim.mode,'north');
  for(let i=0;i<1800;i++)tick(sim);
  assert.equal(sim.own.spec.appearance,'escort150');
  assert(sim.own.z<z-150&&!sim.ended);
});

test('150 m hull can secure to a normal quay in Yokosuka and release the lines',()=>{
  const sim=start('taura-escort150'),b=sim.own;
  const e=nearbyQuays(sim,2000).find(e=>e.key==='-9197,-7592.3,-8990.5,-7291.5');
  assert(e);
  const offset=b.spec.beam/2+1.4;
  Object.assign(b,{x:(e.x+e.u)/2+offset*e.nx,z:(e.z+e.v)/2+offset*e.nz,heading:Math.atan2(e.u-e.x,e.z-e.v)});
  for(let i=0;i<2800;i++)tick(sim);
  assert.equal(sim.mooring?.edge.key,e.key);
  assert(sim.mooring.work.brake&&!sim.ended);
  assert(castSequence(sim));
  for(let i=0;i<1100;i++)tick(sim);
  assert(!sim.mooring&&!sim.ended);
});
