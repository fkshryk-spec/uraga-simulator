import {test} from 'node:test';
import assert from 'node:assert/strict';
import {notices} from '../src/notice-data.js';
import {activeNotices,noticeGap,prepareNotice} from '../src/marine-notices.js';
import {project} from '../src/coordinates.js';

const item=notices.find(n=>n.id==='936');
const base=prepareNotice(item);
const at=Date.parse('2026-12-31T15:00:00Z');
const point=project(139+39/60+23/3600,35+17/60+16/3600);
const edge=x=>({...point,x:point.x+x});
const seen=(epoch,p=point)=>activeNotices(epoch,p).find(r=>r.n.id==='936');
test('936: five minutes after midnight in Japan, not a prohibition, not a recurring calendar event',()=>{
  assert.equal(item.kind,'fireworks');
  assert.equal(item.issueDate,'2026-12-11');
  assert.equal(item.radiusM,150);
  assert.match(item.source,/202647\.pdf#page=8$/);
  assert.equal(seen(at-1),undefined);
  assert.equal(seen(at).near,true);
  assert.equal(seen(at+299999).near,true);
  assert.equal(seen(at+300000),undefined);
  assert.equal(seen(at+86400000),undefined);
  assert.equal(seen(at+12000).near,true);
  assert.ok(Math.abs(noticeGap(base,edge(153))-3)<1e-5);
  assert.equal(seen(at,edge(1075)).near,true);
  assert.equal(seen(at,edge(1077)).near,false);
});
test('Areas, incomplete coastal boundaries and point hazards are distinct',()=>{
  const ring=[{x:0,z:0},{x:100,z:0},{x:100,z:100},{x:0,z:100}];
  const p={x:10,z:35};
  assert.equal(noticeGap({vertices:ring},p),0);
  assert.equal(noticeGap({vertices:ring,openLine:true},p),35);
  assert.equal(noticeGap({vertices:ring},{x:-8,z:-6}),10);
  assert.equal(noticeGap({vertices:[{x:0,z:0}],radiusM:0},{x:6,z:8}),10);
  for(const points of [[],[[null,35]],[[139,90.01]],[[139,35],[140,35]]])
    assert.equal(prepareNotice({...item,points}),null);
});
test('Multiple windows respect breaks and the solar restriction uses the site date',()=>{
  const windows=[['2026-12-31T09:00:00+09:00','2026-12-31T11:00:00+09:00'],
    ['2026-12-31T12:00:00+09:00','2026-12-31T21:00:00+09:00']];
  const a=prepareNotice({...item,windows,daylightOnly:true});
  const check=h=>activeNotices(at-(24-h)*3600000,point,[a]).length;
  assert.deepEqual([8,10,11,13,20,21].map(check),[0,1,0,1,0,0]);
});
test('Every displayed record has dates, a public source and a renderable geometry',()=>{
  assert.equal(new Set(notices.map(n=>n.id)).size,notices.length);
  for(const n of notices){
    assert.ok(n.title&&n.en&&n.issueDate);
    assert.ok(!n.note||n.noteEn);
    assert.ok(new URL(n.source).hostname.endsWith('.kaiho.mlit.go.jp'));
    assert.equal(prepareNotice(n)?.intervals.length,n.windows.length,n.id);
  }
});

test('Open-ended reports are a dated snapshot, not an unending hazard or clearance',()=>{
  const n=prepareNotice(notices.find(n=>n.id==='968'));
  assert.equal(activeNotices(at-1,n.vertices[0],[n]).length,1);
  assert.equal(activeNotices(at,n.vertices[0],[n]).length,0);
  const incomplete=prepareNotice(notices.find(n=>n.id==='242'));
  assert.equal(incomplete.openLine,true);
  assert.equal(incomplete.vertices.length,7);
  assert.equal(new Set(notices.map(n=>n.kind)).size,6);
});
