import test from 'node:test';
import assert from 'node:assert/strict';
import {watchPlace,needsLatin,watchLanguage} from '../src/watch-language.js';
import {globeAreas} from '../src/globe-areas.js';
import {gulfPorts} from '../src/gulf-ports.js';
import {westMarks,world} from '../src/area-data.js';
import marks from '../data/marks.json' with {type:'json'};
import {atlasPoints} from '../src/globe-labels.js';

test('All globe places, named beacons and lighthouses have English labels',()=>{
  const ports=atlasPoints([],globeAreas.concat(gulfPorts));
  const aids=[...marks,...westMarks,...Object.values(world).flatMap(o=>o.marks??[])]
    .filter(p=>p.name&&(p.type==='lighthouse'||p.type==='beacon'));
  assert.ok(ports.length>200&&aids.length>1000);
  for(const p of [...ports,...aids]){
    const label=watchPlace(p);
    assert.ok(label&&!needsLatin(label),p.name);
  }
});
test('Latest AIS status relocalizes without repeating a network request',()=>{
  let english=false;
  const tr=watchLanguage(()=>english),node={};
  const update=tr.message(node);
  update(()=>tr('受信','Report'));
  update(()=>tr('欠測','Gap'));
  assert.equal(node.textContent,'欠測');
  english=true;tr.refresh();
  assert.equal(node.textContent,'Gap');
  english=false;tr.refresh();
  assert.equal(node.textContent,'欠測');
});