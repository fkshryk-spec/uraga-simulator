import test from 'node:test';
import assert from 'node:assert/strict';
import {regions} from '../src/world.js';
import {internationalVTS} from '../src/vts-registry.js';
import {routeStation,passageEvent,vtsFeatures} from '../src/vts-reports.js';

test('海外全収録設定の出典か未確認表記を検証。国内は適用外',()=>{
  for(const [key,region] of Object.entries(regions)){
    if(region.domestic){assert.equal(internationalVTS[key],undefined);continue;}
    if(key==='blackFree'||key==='redSea')continue;
    const entry=internationalVTS[key];
    assert.ok(entry?.ja&&entry.en,key);
    if(entry.sources.length)for(const source of entry.sources)assert.ok(/^https?:\/\//.test(source),key);
    else assert.match(entry.ja,/確認|資料/);
  }
  assert.equal(routeStation('redSea',{lat:37,lon:27}),null);
  assert.equal(routeStation('redSea',{lat:30,lon:32.4}).station,internationalVTS.suez.station);
  assert.equal(routeStation('blackFree',{lat:44.16,lon:28.8}).station,internationalVTS.blacksea.station);
});
test('GIBREPの通報線は入域方向だけ検出',()=>{
  const go=(from,to,lat=36)=>passageEvent('gibraltar',{lon:from,lat},{lon:to,lat});
  assert.match(go(-5.2,-5.3),/Tarifa/);
  assert.match(go(-6,-5.9),/Tangier/);
  assert.equal(go(-5.3,-5.2),'');
  assert.equal(go(-5.2,-5.3,38),'');
  assert.equal(go(-5.25,-5.28),'');
});
test('シンガポールのセクター境界と位置通報線を混同しない',()=>{
  for(const mode of ['malacca','singaporeStrait','singapore']){
    for(const [lon,channel] of [[103.6,73],[103.8,14],[104.1,10]]){
      assert.ok(routeStation(mode,{lon,lat:1.2}).station.endsWith(String(channel)));
    }
    assert.equal(passageEvent(mode,{lon:103.7,lat:1.2},{lon:103.8,lat:1.2}),'');
    assert.match(passageEvent(mode,{lon:103.4,lat:1.2},{lon:103.5,lat:1.2}),/Piai/);
  }
});
test('ダーウィン通報点への接近で一度のみ表示。出典未確認の地点は自作しない',()=>{
  const p={lon:130+46.64/60,lat:-(12+25.28/60)};
  assert.equal(passageEvent('darwin',{lon:p.lon+0.01,lat:p.lat},p),'Darwin B');
  assert.equal(passageEvent('darwin',p,p),'');
  for(const [k,v] of Object.entries(internationalVTS))if(!v.sources.length)assert.equal(vtsFeatures(k).length,0);
});

