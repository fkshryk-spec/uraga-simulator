import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {readVoyageSave} from '../src/embassy-save.js';
import {voyages} from '../src/embassy-route.js';
import {embassyRig} from '../src/embassy-sail.js';

test('historic course keys, tagged hulls, rig and selectable models agree',()=>{
  const root=new URL('../assets/embassy/',import.meta.url);
  const ids=['paddle7732','corvette4880','frigate8040','frigate10023','frigate7280',
    'paddle783336','paddle697992','benten','wasen','kobune'];
  assert.deepEqual(readdirSync(root).filter(f=>f.endsWith('.glb')).sort(),ids.map(id=>id+'.glb').sort());
  assert.equal(voyages.mission[0].ship,ids[0]);
  assert.equal(voyages.crossing[0].ship,ids[1]);
  for(const leg of Object.values(voyages).flat())assert.ok(ids.includes(leg.ship));
  for(const id of ids){
    const b=readFileSync(new URL(id+'.glb',root));
    assert.equal(b.readUInt32LE(8),b.length);
    const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    const names=doc.nodes.map(n=>n.name);
    assert.ok(names.includes('Hull'));
    if(id.startsWith('paddle'))assert.ok(names.includes('Wheels'));
    if(/^(corvette|frigate)/.test(id))assert.ok(names.includes('Screw'));
    const state={route:'crossing',a:{rig:embassyRig(id,65)},completed:['mission-1','crossing-3']};
    assert.deepEqual(readVoyageSave(JSON.stringify(state)),state);
  }
});
