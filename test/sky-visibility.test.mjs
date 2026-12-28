import assert from 'node:assert/strict';
import test from 'node:test';
import {celestial} from '../src/celestial.js';
import {skyGlow,nightVisibility} from '../src/sky-visibility.js';
import {starCatalog} from '../src/star-catalog.js';

test('magnitude threshold responds to twilight, the local sky and lunar elevation',()=>{
  const haneda={lon:139.833,lat:35.539},uraga={lon:139.781,lat:35.224},sea={lon:149,lat:27.5};
  const [urban,mixed,dark]=[haneda,uraga,sea].map(skyGlow);
  assert.ok(urban>mixed&&mixed>dark);
  const vis=(time,p)=>nightVisibility(celestial(Date.parse(time),p),skyGlow(p));
  const sunset=vis('2026-12-28T17:01:00+09:00',haneda);
  const night=vis('2026-12-26T20:47:00+09:00',uraga);
  const ocean=vis('2026-06-14T21:20:00+09:00',sea);
  assert.ok(starCatalog.filter(([, ,mag])=>mag<=sunset.limit).length<10);
  assert.ok(sunset.limit<night.limit&&night.limit<ocean.limit);
  assert.ok(ocean.galaxy>.9&&night.galaxy<.15&&sunset.galaxy<.01);
  const sky={sun:[0,-1,0],moon:[0,1,0],phase:1};
  const bright=nightVisibility(sky,dark);
  const below=nightVisibility({...sky,moon:[0,-1,0]},dark);
  assert.ok(bright.limit<below.limit&&bright.galaxy<below.galaxy);
  assert.equal(below.limit,nightVisibility({...sky,phase:0},dark).limit);
  assert.equal(skyGlow({lon:-181.595,lat:-18.15}),skyGlow({lon:178.405,lat:-18.15}));
});
