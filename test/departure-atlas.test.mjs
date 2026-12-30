import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasCatalogue,detailsFor,fold,fits,photo,sizeBand} from '../src/atlas-index.js';
import {validEntry,decodeEntry,seaEntry,gameEntry,restoreGame} from '../src/atlas-store.js';
import {routes} from '../src/north-routes.js';
import {initial,chart,embark,advance,fleet} from '../src/north-voyage.js';
import {restricted} from '../src/globe-geo.js';
import {existsSync} from 'node:fs';

const items=atlasCatalogue();
test('国内と国外の航路・港を一意に登録、世界マップの除外地点を守る',()=>{
  assert.equal(new Set(items.map(p=>p.uid)).size,items.length);
  assert.equal(items[0].id,'cargo');
  for(const p of items){
    assert.ok(Number.isFinite(p.lat+p.lon+p.nm));
    assert.ok(p.search.includes(fold(p.name)),p.name);
    assert.equal(restricted(p.lon,p.lat),false);
    assert.ok(existsSync(new URL('../assets/atlas/'+photo(p).id+'.webp',import.meta.url)),p.name);
    if(p.route&&!p.terminal)assert.ok(fleet(p.region).some(v=>!fits(p,v.id)),p.name);
    if(p.region==='jp')assert.equal(p.z,'jp');
  }
  for(const r of routes)assert.ok(items.some(p=>!p.port&&p.id===r.id),r.id);
  assert.ok(items.find(p=>p.id==='syowa').both);
  assert.ok(items.find(p=>p.search.includes('bergen')));
  assert.ok(items.find(p=>p.search.includes('yokohama')));
  assert.ok(fits(items.find(p=>p.id==='syowa'),'container'));
  assert.ok(fits(items.find(p=>p.id==='panama'),'container400'));
});
test('県名・船長・標準航路の有無と吉倉・田浦への導線',()=>{
  assert.deepEqual([49,50,99,100,199.99,200].map(sizeBand),['s','m','m','l','l','xl']);
  for(const [id,key] of [['jp-hokkaido','Hokkaido'],['jp-miura','神奈川県']]){
    const area=items.find(p=>p.id===id);
    assert.ok(area.search.includes(fold(key)));assert.equal(area.hasStandard,false);
  }
  for(const id of ['yoshikura','taura']){
    const p=items.find(q=>q.id===id);
    assert.ok(p.alongside&&!p.hasStandard);
    for(const key of ['ropax','coastal499','escort','escort150'])assert.equal(fits(p,key),'');
    assert.ok(fits(p,'container400'));
  }
});
test('選択港の模擬岸壁と航路の制限を両方照合し、出典と推定範囲を表示',()=>{
  const pier=(name,region)=>items.find(p=>p.terminal&&p.name===name&&p.region===region);
  for(const p of items.filter(p=>p.terminal)){
    assert.equal(p.kind,'port');assert.notEqual(p.terminal.kind,'port');
    const d=detailsFor(p);
    assert.ok(existsSync(new URL('../'+d.source+'.md',import.meta.url)),d.source);
    assert.equal(d.routeNote,p.route.note);
    if(p.dockable)assert.equal(p.dockPort,p.terminal);
    if(!fleet(p.region).some(v=>!fits(p,v.id)))assert.equal(p.name,'ボニー','未説明の対象船なし '+p.name);
  }
  const fj=pier('小樽・フェリー','jp');
  assert.equal(fits(fj,'cruise230'),'');
  assert.match(fits(fj,'tour'),/230 m.*279 m/);
  assert.match(detailsFor(fj).size,/230 m/);assert.equal(detailsFor(fj).depth,null);
  const oil=pier('ドラレ石油ターミナル','me');
  assert.match(fits(oil,'aframax'),/218 m/);
  assert.match(fits(oil,'shortsea'),/タンカー/);
  assert.match(fits(oil,'lpg'),/タンカー/);
  assert.equal(fits(oil,'product'),'');
  assert.equal(fits(pier('ルイジアナ沖・海上原油港','gulf'),'vlcc'),'');
  assert.match(fits(pier('ルイジアナ沖・海上原油港','gulf'),'lng'),/原油/);
  const gas=pier('フリーポート','gulf');
  assert.equal(fits(gas,'lng'),'');assert.match(fits(gas,'crude'),/LNG/);
  assert.match(detailsFor(gas).depth,/14.17/);
  const route=items.find(p=>!p.port&&p.route?.key==='freeport');
  assert.equal(fits(route,'crude'),'');assert.match(fits(route,'crude','dock'),/LNG/);
  const bonny=pier('ボニー','af');assert.match(fits(bonny,'tanker'),/30 m/);
  assert.match(fits(bonny,'pleasure'),/タンカー/);
  assert.equal(fits(items.find(p=>!p.port&&p.route===bonny.route),'pleasure'),'');
});
test('通常操船の保存は位置、時刻、機関・舵を保存し、AISや自船の差替えを含めない',()=>{
  const s={epoch:Date.UTC(2026,11,30),time:62,own:{x:355,z:-52,heading:1,speed:5,rudder:29.1,throttle:.23,spec:{length:124}},
    trip:{entered:true},traffic:[{id:'omit'}],feed:{weather:{wind:3}}};
  const a=gameEntry(s,{id:'cargo',key:'container',part:0,weather:'fair'});
  const text=JSON.stringify({name:'復帰試験',at:Date.now(),version:1,data:a});
  assert.ok(!text.includes('omit')&&!text.includes('spec'));
  const restored={own:{spec:{length:166}},trip:{},feed:{weather:Object.freeze({wind:0})}};
  restoreGame(restored,decodeEntry(text).data);
  assert.equal(restored.time,62);assert.equal(restored.own.x,355);assert.equal(restored.own.rudder,29.1);
  assert.equal(restored.own.spec.length,166);assert.equal(restored.feed.weather.wind,3);assert.equal(restored.trip.entered,true);
  assert.throws(()=>decodeEntry('{"constructor":false}'));
  assert.throws(()=>decodeEntry(text.replace('"x":355','"x":1e90')));
});
test('遠洋からの保存は現在時刻・現在地・主機指令・舵角を維持する',()=>{
  for(const route of routes){
    const t=chart(route),o=initial(t),s=embark(o,t);
    advance(s,t,{},40);
    const data=seaEntry(s,o);assert.ok(validEntry(data),route.id);
    assert.equal(data.state.epoch,s.epoch);assert.equal(data.state.order,s.order);
    assert.equal(data.state.rudder,s.rudder);assert.equal(data.state.lon,s.lon);
  }
});
