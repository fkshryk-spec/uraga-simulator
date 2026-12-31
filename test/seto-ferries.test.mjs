import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLand,isLand,shoreCrosses} from '../src/north-land.js';
import {routes,ports} from '../src/north-routes.js';
import {chart,initial,embark,advance} from '../src/north-voyage.js';
import {assistBerth,stepBerth} from '../src/gulf-berth.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {shodoStarts,shodoTide,shodoStart,shodoNote,shodoFits} from '../src/shodo.js';
import {westernLanes} from '../src/traffic-west.js';
import {KNOT} from '../src/units.js';
import {gameEntry,restoreGame,validEntry} from '../src/atlas-store.js';
import {otakeClock} from '../src/atata-route.js';
import {ogataActivity} from '../src/ogata.js';
import {atGoal} from '../src/passage.js';
import {atlasCatalogue} from '../src/atlas-index.js';
import ships from '../data/ships.json' with {type:'json'};
const atlas=atlasCatalogue();
for(const s of shodoStarts){
 test('Seto · '+s.part+' '+s.en+' · launch',()=>{
  const {mode,part,ship}=s;
  assert.equal(shodoStart(mode,part),s);
  if(!s.near&&!s.quay)assert.ok(atlas.some(p=>p.part===part&&p.z==='jp'));
  const g=startWest(ships,mode,ship,'archive',part);
  assert.equal(g.west.part,part);
  assert.ok(!g.coast.ground(g.own));
  advanceFrame(g,1);
  assert.equal(g.ended,null);
  assert.equal(atGoal(g),false);
 });
}
test('Shodoshima · seven port pairs, 14 directed full voyages, approaches separate',()=>{
 const pairs=atlas.filter(p=>p.uid.startsWith('local.shodo-')&&p.kind==='route');
 assert.equal(pairs.length,14);
 assert.equal(new Set(pairs.map(p=>p.uid)).size,14);
 for(let i=0;i<7;i++){
  const out=shodoStart('bisan',250+i),back=shodoStart('bisan',300+i);
  assert.equal(out.opposite,back.part);
  assert.equal(back.opposite,out.part);
  assert.equal(back.returning,true);
  assert.equal(back.port,out.port);
  assert.deepEqual(back.points[0],out.points.at(-1));
  assert.deepEqual(back.points.at(-1),out.points[0]);
  assert.match(shodoNote(back,false),/模擬復路/);
  assert.match(shodoNote(back,true),/Simulated return/);
  assert.doesNotMatch(back.en+shodoNote(back,true),/[ぁ-龯]/);
  assert.equal(shodoFits(back,'jetfoil30'),back.port==='tonosho');
  for(const route of [out,back]){
   const p=pairs.find(q=>q.part===route.part);
   assert.deepEqual(p.line,route.points);
   assert.deepEqual([p.lon,p.lat],route.points.at(-1));
   assert.deepEqual(shodoStart('bisan',route.part+10).points,route.points.slice(-3));
  }
 }
});
test('Shodoshima · westbound Bisan and eastbound Akashi are directional',()=>{
 const kobe=shodoStart('bisan',305).points;
 const east=westernLanes().find(l=>l.id==='harimae-akashie').points;
 assert.deepEqual(kobe.filter(([x])=>x>=134.93&&x<=135.071),east);
 for(const i of [0,1,2,5]){
  assert.notDeepEqual(shodoStart('bisan',300+i).points,shodoStart('bisan',250+i).points.toReversed());
 }
 assert.match(shodoNote(shodoStart('bisan',251),false),/直角/);
 assert.match(shodoStart('bisan',304).ja,/唐櫃・家浦/);
});
test('Shodoshima · returning starts at four knots and resumes in the same direction',()=>{
 const init=()=>startWest(ships,'bisan','ferry73','archive',305);
 const s=init();
 assert.equal(s.own.speed/KNOT,4);
 advanceFrame(s,1);
 const entry=gameEntry(s,{id:'bisan',part:305,key:'ferry73',weather:'fair',drift:true});
 assert.equal(validEntry(entry),true);
 const resumed=init();
 restoreGame(resumed,entry);
 assert.equal(resumed.west.part,305);
 assert.equal(resumed.own.x,s.own.x);
 assert.deepEqual(resumed.west.path,s.west.path);
});
test('Angel Road · presets and a half tidal cycle',()=>{
 const h=(p,t)=>shodoTide(shodoStart('bisan',p),0,t);
 assert.equal(h(270,0),h(272,22350));assert.equal(h(271,58),h(272,0));assert.ok(h(270,0)<0&&h(271,0)>0);
});
test('Ogata · boarding and winter pickup only at the stated local times',()=>{
 const start=Date.parse('2026-12-31T13:05:00+09:00');
 assert.equal(ogataActivity(start,-1).alongside,false);
 assert.equal(ogataActivity(start,10).down,1);
 assert.equal(ogataActivity(start,34).cars,0);
 assert.equal(ogataActivity(start,35).cars,1);
 assert.equal(otakeClock(start,35).phase,3);
 assert.equal(ogataActivity(start,550).cars,12);
 assert.equal(ogataActivity(start,86400+550).cars,0);
 for(const m of ['2026-11-22','2026-11-25','2027-03-01']){
  const t=Date.parse(m);assert.equal(ogataActivity(t).season,otakeClock(t,0).shipping);
 }
});
for(const id of ['jp-muroran','jp-tomakomai','jp-tomakomai-east']){
 test('Hokkaido · '+id+' · coastal edges, reverse route and lines',async()=>{
  const route=routes.find(r=>r.id===id), pts=route.points.map(([lon,lat])=>({lon,lat}));
  assert.deepEqual(routes.find(r=>r.id===id+'-back').points,route.points.toReversed());
  assert.ok(route.localOnly);
  await loadLand('jp',k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64'),{jp:'jp'});
  for(const [i,p] of pts.entries()){
   assert.ok(!isLand(p.lon,p.lat),'land at '+i);
   if(i)assert.equal(shoreCrosses(pts[i-1],p,16),false,'shore at '+i);
  }
  const track=chart(route),s=embark({...initial(track),start:0,weather:'manual',phenomenon:'晴れ'},track);
  advance(s,track,{},19,isLand);
  const d=assistBerth(s,ports,track);
  assert.equal(d.error,undefined);
  assert.equal(d.target,route.points.at(-1)[2]);
  for(let i=0;i<7200&&s.dock?.phase!=='connected';i++){
   stepBerth(s,1);assert.ok(!isLand(s.lon,s.lat),'berth step '+i);
  }
  assert.equal(s.dock?.phase,'connected');
 });
}
