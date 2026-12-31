import {test} from 'node:test';
import assert from 'node:assert/strict';
import {regionalBulletins} from '../src/regional-bulletins.js';
import {activeNotices,prepareNotice,noticeGap} from '../src/marine-notices.js';

function item(district,id){
  return prepareNotice(regionalBulletins.find(n=>n.district===district&&n.id===id));
}
function visible(n,date){
  return activeNotices(Date.parse(date+'+09:00'),n.vertices[0],[n])[0]?.near??false;
}
test('District bulletins keep separate point, line and area geometries and publication references',()=>{
  assert.deepEqual([...new Set(regionalBulletins.map(n=>n.district))].sort((a,b)=>a-b),[1,2,4,5,6,7,8,9,10,11]);
  for(const record of regionalBulletins){
    const n=prepareNotice(record);
    assert.ok(n&&n.extent<400000,record.title);
    assert.equal(new URL(record.source).hostname,'www1.kaiho.mlit.go.jp');
    assert.ok(n.intervals.every(([a,b])=>a>=Date.parse(n.issueDate+'T00:00:00+09:00')&&a<b&&Number.isFinite(b)));
    assert.ok(n.points.every(([lon,lat])=>lon>120&&lon<155&&lat>20&&lat<46));
  }
  assert.deepEqual(item(7,'729-1').points[1],[129+45.4/60,32+43/60]);
  assert.equal(item(5,'308-1').points.length,1);
  assert.equal(item(5,'308-2').radiusM,0);
  assert.equal(item(11,'888').openLine,true);
  const area=item(11,'858');
  const mean=name=>area.vertices.reduce((s,p)=>s+p[name],0)/area.vertices.length;
  assert.equal(noticeGap(area,{x:mean('x'),z:mean('z')}),0);
});
test('Nagoya diving excludes reserve days and nights, R2 has its own start date',()=>{
  const diving=item(4,'615');
  assert.equal(visible(diving,'2027-01-12T12:00:00'),true);
  assert.equal(visible(diving,'2027-01-12T21:00:00'),false);
  assert.equal(visible(diving,'2027-01-21T12:00:00'),false);
  const r2=item(4,'608');
  assert.equal(visible(r2,'2027-01-03T12:00:00'),false);
  assert.equal(visible(r2,'2027-01-04T12:00:00'),true);
});
test('Kanoya 08–17 JST and Wajima January-only windows end at the specified time',()=>{
  const kanoya=item(10,'454');
  for(const [t,yes] of [['01-05T07:59:59',false],['01-05T08:00:00',true],['01-05T17:00:00',false],
    ['03-16T16:59:59',true],['03-17T08:00:00',false]])assert.equal(visible(kanoya,'2027-'+t),yes,t);
  const wajima=item(9,'7');
  assert.equal(visible(wajima,'2027-01-31T23:59:59'),true);
  assert.equal(visible(wajima,'2027-02-01T00:00:00'),false);
});
