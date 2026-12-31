import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readList,collect,extract} from '../scripts/notice-feed.mjs';
const xml='<opt><Member><kanku>04</kanku><number>0008</number><tana>260008</tana><title>試験港 消灯</title></Member></opt>';
const checked='2026-12-31T02:23:00Z';
const detail='航路標識<br>四管区地域航行警報　番号８　１２月２９日２０３０</STRONG><br>';
const item=readList(xml,2026)[0];
const body='灯台 ホ３５−１７−２５．２ ト１３９−３２．４ 消灯';
test('regional list fetches all six years, checks identity, and keeps separate active numbers', async()=>{
  const seen=[];
  const r=await collect(async(path,p)=>{
    if(p.TANA){
      assert.equal(p.TANA,'04260008:');
      return '<STRONG>'+detail+body;
    }
    seen.push(p.YEAR);assert.equal(p.KANKU,0);
    return p.YEAR===2026?xml:'<opt></opt>';
  },checked);
  assert.deepEqual(seen,[2026,2025,2024,2023,2022,2021]);
  assert.equal(r.data.regions.length,11);assert.equal(r.data.regions[3].accepted,1);
  assert.deepEqual(r.data.activeTana,['04260008']);
  const n=r.data.notices[0];
  assert.deepEqual(n.windows,[['2026-12-29T20:30:00+09:00',null]]);
  assert.equal(n.radiusM,0);assert.ok(Math.abs(n.points[0][0]-139.54)<1e-8);
  assert.ok(Math.abs(n.points[0][1]-(35+17/60+25.2/3600))<1e-8);
  assert.throws(()=>readList(xml,2025));assert.throws(()=>readList('<opt><Member>',2026));
  assert.equal(extract(item,detail.replace('四管区','五管区')+body,checked).reason,'header');
});
test('a reference to cancellation of a prior warning does not cancel the replacement',()=>{
  const parse=s=>extract(item,detail+s,checked).entries;
  assert.equal(parse(body+'、四管区地域航行警報 番号7は削除します。').length,1);
  for(const text of [body+'、復旧',body+'、夜間のみ',body+' 予定',body.replace('１７','７０'),body+' 北緯35度',body+' 取消'])assert.equal(parse(text),undefined);
});
test('individual depths remain points, only explicit work limits become a timed area',()=>{
  const multi=extract({...item,title:'浅所'},detail+'浅所(1)北緯35度11分東経140度12分水深約3メートル(2)北緯35度10分東経140度11分水深約4メートル',checked);
  assert.deepEqual(multi.entries.map(n=>n.points.length),[1,1]);
  const job='作業 期間は、12月30日1200から12月31日1200まで、区域は、北緯35度11分東経139度22分 北緯35度22分東経139度22分 北緯35度11分東経139度33分 により囲まれる区域です。';
  const parse=(s,t)=>extract({...item,title:'作業'},detail+s,t).entries;
  assert.equal(parse(job,checked)[0].points.length,3);
  assert.equal(parse(job,'2026-12-30T02:59:59Z'),undefined);
  assert.equal(parse(job,'2026-12-31T03:00:00Z'),undefined);
  assert.equal(parse(job.replace('により囲まれる区域','付近'),checked),undefined);
});
