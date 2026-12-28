import test from 'node:test';
import assert from 'node:assert/strict';
import {starCatalog} from '../src/star-catalog.js';

test('HYG J2000 magnitude-6 sample omits the Sun and preserves absent colour indices',()=>{
  assert.equal(starCatalog.length,5070);
  assert.equal(starCatalog.filter(v=>v[3]===null).length,23);
  let previous=-1.44;
  for(const [ra,dec,mag,bv] of starCatalog){
    assert.ok(ra>=0&&ra<360&&dec>=-90&&dec<=90);
    assert.ok(mag>=previous&&mag<=6);
    assert.ok(bv===null||(bv>=-.5&&bv<3.46));
    previous=mag;
  }
});

test('Sirius, Canopus and Polaris retain catalogue positions in degrees within half a quantization step',()=>{
  const tolerance=180/65536;
  for(const [a,d,m] of [[101.287215,-16.716116,-1.44],[95.987925,-52.69566,-.62],[37.94625,89.264109,1.97]]){
    assert.ok(starCatalog.some(([ra,dec,mag])=>Math.abs(ra-a)<tolerance&&Math.abs(dec-d)<tolerance&&mag===m));
  }
});
