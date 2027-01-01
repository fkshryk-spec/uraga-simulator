import test from 'node:test';
import assert from 'node:assert/strict';
import atlas from '../data/port-atlas.json' with {type:'json'};
import {atlasSites,mapGroups,filterSites} from '../src/trial-port-map.js';
const sites=atlasSites(atlas);
const view={cx:135,cy:35,s:13,w:430,h:330};
const groups=(zoom,extra={})=>mapGroups(sites,{...view,zoom,...extra});
const count=gs=>gs.flatMap(g=>g.items);
test('zoom levels, cluster priority and selecting a small port at low zoom',()=>{
  assert.equal(count(groups(1)).length,27);
  assert.ok(groups(1).length<27);
  assert.equal(count(groups(2.5)).length,129);
  assert.equal(new Set(count(groups(6)).map(p=>p.code)).size,509);
  assert.equal(count(groups(1,{chosen:['YWH']})).length,28);
  assert.equal(count(groups(1,{filtered:true})).length,509);
  for(const p of sites){
    const visible=groups(256,{cx:p.xy[0],cy:p.xy[1],s:13*256});
    assert.ok(count(visible).includes(p),p.code);
  }
});
test('combined filters and JP aliases include all matched prefectures',()=>{
  const port=sites.find(p=>p.code==='YWH');
  assert.deepEqual(filterSites(sites,{pref:'愛媛県',query:'ｊｐ ｙｗｈ',sea:port.sea[0],size:'local'}),[port]);
  assert.equal(filterSites(sites,{query:'八幡浜',pref:'青森県'}).length,0);
  assert.ok(filterSites(sites,{query:'YAWATAHAMA'}).length);
  const both=sites.find(p=>p.parts.length===2);
  for(const pref of both.parts)assert.ok(filterSites(sites,{pref}).includes(both));
  assert.ok(filterSites(sites,{size:'unknown'}).length);
});
