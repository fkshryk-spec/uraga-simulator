import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {riverLimits,riverId,riverCheck} from '../src/black-rivers.js';

for(const [id,lon,lat] of [['danube',28.84,45.32],['bug',32.005,46.925],['dnipro',32.61,46.61]]){
  test(id+' uses inclusive length, beam and draft limits and the active draft override',()=>{
    const p={lon,lat},limit=riverLimits[id];
    assert.equal(riverId(p),id);
    assert.equal(riverCheck({spec:ships.ferry144},p),'');
    assert.equal(riverCheck({spec:limit},p),'');
    for(const key of ['length','beam','draft']){
      const spec={...limit,[key]:limit[key]+.01};
      assert.match(riverCheck({spec},p,true),new RegExp(key));
      assert.ok(riverCheck({spec},p).includes(limit.name));
    }
    assert.match(riverCheck({spec:ships.container},p),/喫水/);
    assert.equal(riverCheck({spec:ships.ferry224},p)==='',id==='bug');
    assert.match(riverCheck({spec:ships.ferry144},p,false,11),/喫水/);
  });
}

test('river checks leave the Black Sea and shared estuary open',()=>{
  for(const [lon,lat] of [[29.85,45.35],[31.3,46.26],[31.94,46.56],[32.12,46.52],[36.44,44.93]]){
    assert.equal(riverCheck({spec:ships.vlcc},{lon,lat}),'');
  }
});
