import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasCatalogue,englishRows,fold,photo,zones,kinds} from '../src/atlas-index.js';
import {atlasText,atlasShip} from '../src/atlas-en.js';
import {routes,marks,ports} from '../src/north-routes.js';
import {northPlaces} from '../src/north-places.js';
import {fleet,groupFor} from '../src/north-voyage.js';

const english=s=>{
  assert.ok(typeof s==='string'&&s.trim().length,'Missing English label');
  assert.doesNotMatch(s,/[\u3040-\u30ff\u3400-\u9fff]/);
};
test('English place names remain searchable and reference details are translated',()=>{
  const all=atlasCatalogue();
  for(const p of all){
    english(p.en);
    assert.ok(p.search.includes(fold(p.en)),p.uid);
    for(const row of englishRows(p))row.forEach(english);
    if(p.routeTitle)english(p.routeTitle);
  }
  assert.equal(photo(all.find(p=>p.portId==='uragaPort')).id,'uragaPort');
  assert.match(englishRows(all.find(p=>p.portId==='uragaPort'))[0][1],/30 m/);
});
test('Map captions, fleet and route points are translated without altering Japanese mode',t=>{
  const previous=globalThis.document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  globalThis.document={documentElement:{lang:'en'}};
  const mapLabels=['← スタートへ','出航準備','地図から選ぶ','本編','特別編','浦賀水道・東京湾','東京湾','幕末航路 1860',
    'おまけ機能・鑑賞','絞り込み','絞り込みを解除','世界マップ・AIS船舶鑑賞','海のライブカメラ','周辺の地点数','押すと内訳を表示',
    '内訳を閉じる','コースの有無','コース','コースあり','コースなし'];
  const labels=[...mapLabels,...Object.values(kinds),...Object.values(zones),...atlasCatalogue().map(p=>photo(p).caption)];
  for(const l of labels)english(atlasText(l));
  for(const id of new Set(routes.map(groupFor)))for(const v of fleet(id))english(atlasShip(v,true));
  for(const p of [...ports,...marks,...routes])if(/[ぁ-龠]/.test(p.name))english(northPlaces[p.name]);
  for(const r of routes)for(const [, ,name] of r.points)if(/[ぁ-龠]/.test(name))english(northPlaces[name]);
  globalThis.document.documentElement.lang='ja';
  for(const l of labels)assert.equal(atlasText(l),l);
});
