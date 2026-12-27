import test from 'node:test';
import assert from 'node:assert/strict';
import {fromTrack,morningIds} from '../src/morning.js';
import {publicEdition} from '../src/edition.js';
import {exerciseFleet} from '../src/training-traffic.js';
import {readFileSync,existsSync} from 'node:fs';
import {fixedEpoch} from '../src/coordinates.js';

test('the build has no default individual vessel list and has simulated fallback traffic',()=>{
  assert.equal(publicEdition,true);
  assert.deepEqual(morningIds,[]);
  assert.ok(exerciseFleet().length>0);
  for(const path of ['src/personal-traffic.js','data/ais-snapshot-sample.json'])assert.ok(!existsSync(path));
});
test('accept a single credited track or exact report credit, reject mixed or absent attribution',()=>{
  const item={id:7,properties:{}};
  const track={properties:{mmsi:item.id,times:[new Date(fixedEpoch).toISOString()]},
    geometry:{type:'Point',coordinates:[139.7,35.4]}};
  assert.equal(fromTrack(track,item),null);
  track.attribution={aishub:'credit'};
  assert.equal(fromTrack(track,item).properties.source,'aishub');
  track.attribution.other='another source';
  assert.equal(fromTrack(track,item),null);
  track.properties.source=['aishub'];
  assert.equal(fromTrack(track,item).properties.source,'aishub');
  track.properties.source=['other'];
  assert.equal(fromTrack(track,item),null);
});
test('the page has unique IDs for voyage tools and the helm controls',()=>{
  const shell=readFileSync('src/shell.html','utf8');
  const ids=[...shell.matchAll(/\sid=["']([^"']+)["']/g)].map(m=>m[1]);
  assert.deepEqual(ids.filter((id,i)=>ids.indexOf(id)!==i),[]);
  assert.ok(ids.includes('voyageTools')&&ids.includes('deckTools'));
});
test('the static site loads an inline script and includes the public notice and credits',()=>{
  const doc=readFileSync('docs/index.html','utf8');
  assert.match(doc,/data-edition="public"/);
  assert.match(doc,/Data: AISHub contributors/);
  assert.match(doc,/実航海には使用不可/);
  assert.doesNotMatch(doc,/<script[^>]+\bsrc=|<link rel="stylesheet" href=|file:\/\/\/|personal-traffic|ais-snapshot/);
});


test('both project and Three.js notices travel with the standalone HTML',()=>{
  const doc=readFileSync('docs/index.html','utf8');
  const license=readFileSync('LICENSE','utf8').trim();
  const thirdParty=readFileSync('THREE-LICENSE.txt','utf8').trim();
  assert.match(license,/^MIT License\s+Copyright \(c\) 2026 Uraga Simulator\s+/);
  assert.ok(doc.includes(license)&&doc.includes(thirdParty));
  assert.match(readFileSync('README.md','utf8'),/\[MIT License\]\(LICENSE\)/);
});
