import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLand,isLand,shoreCrosses} from '../src/north-land.js';
import {routes,ports} from '../src/north-routes.js';
import {chart,initial,embark,advance} from '../src/north-voyage.js';
import {assistBerth,stepBerth} from '../src/gulf-berth.js';
import {startWest,westInfo} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {bisanGeometry,segmentCut,inside} from '../src/bisan-geometry.js';
import {shodoCurrent} from '../src/shodo-current.js';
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
test('Ikeda · perpendicular passage between the same two waypoints on both sides of the channel',()=>{
 const {byId:{bisanEast:lane},prohibited}=bisanGeometry();
 const [a,b]=lane.axis,dx=b.x-a.x,dz=b.z-a.z;
 const path=shodoStart('bisan',251).points.map(q=>project(...q));
 const cuts=[];
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i];
  for(const [j,r] of lane.ring.entries()){
   if(segmentCut(p,q,r,lane.ring[(j+1)%lane.ring.length])!=null)cuts.push(i);
  }
  for(const ring of prohibited){
   assert.ok(!inside(p,ring));
   assert.ok(ring.every((r,j)=>segmentCut(p,q,r,ring[(j+1)%ring.length])===null));
  }
 }
 assert.deepEqual(cuts,[9,9]);
 const [p,q]=path.slice(8,10);
 assert.notEqual(segmentCut(p,q,a,b),null);
 const dot=(q.x-p.x)*dx+(q.z-p.z)*dz;
 const angle=Math.acos(Math.abs(dot)/Math.hypot(q.x-p.x,q.z-p.z)/Math.hypot(dx,dz))*180/Math.PI;
 assert.ok(angle>89.99,angle);
});
test('Ikeda · archive and current saves keep their own guide and vessel state over repeated resumes',()=>{
 const init=()=>startWest(ships,'bisan','ferry73','archive',251);
 const game=init(),opts={id:'bisan',part:251,key:'ferry73',weather:'fair',drift:true};
 const now=gameEntry(game,opts),old=structuredClone(now);
 delete old.west.islandRev;
 Object.assign(old.own,project(134.175,34.41684));
 old.time=2350;
 const legacy=[...game.west.route.points.slice(0,7),[134.167,34.413],...game.west.route.points.slice(9)];
 for(const entry of [old,now]){
  const resumed=init();
  restoreGame(resumed,entry);
  const again=init();
  restoreGame(again,gameEntry(resumed,opts));
  const expected=entry===old?legacy:game.west.route.points;
  assert.deepEqual(again.west.route.points,expected);
  assert.deepEqual(again.west.path,expected.map(pt=>project(...pt)));
  assert.deepEqual(again.west.path,again.west.main);
  assert.equal(again.time,entry.time);
  assert.equal(again.own.x,entry.own.x);
  assert.equal(again.own.z,entry.own.z);
  assert.equal(again.own.heading,entry.own.heading);
  assert.equal(again.own.speed,entry.own.speed);
  if(entry===old)assert.match(westInfo(again,(ja,en)=>en).cue,/Legacy/);
 }
 assert.deepEqual(init().west.path,game.west.path);
});
test('Shodoshima · local flow reverses, tapers off, and never leaks into mooring practice',()=>{
 const point=[134+13.2/60,34+23.7/60];
 const clock=hhmm=>Date.parse('2026-12-25T'+hhmm+':00+09:00');
 const west=shodoCurrent(...point,clock('09:02')),east=shodoCurrent(...point,clock('15:07'));
 assert.ok(Math.abs(west.knots-1.92)<1e-6&&Math.abs(west.bearing-303)<1e-6);
 assert.ok(Math.abs(east.knots-1.2)<1e-6&&Math.abs(east.bearing-119)<1e-6);
 assert.ok(shodoCurrent(...point,clock('12:15')).knots<1e-6);
 assert.equal(shodoCurrent(134.052,34.355,clock('09:02')),null);
 for(const i of [251,261,274]){
  const sim=startWest(ships,'bisan','ferry73','archive',i),p=project(...point);
  assert.equal(sim.west.water(clock('09:02'),p.x,p.z).speed>0,i===251);
 }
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
