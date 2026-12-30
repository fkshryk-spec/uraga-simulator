import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes,ports} from '../src/north-routes.js';
import {loadLand,isLand} from '../src/north-land.js';
import {chart,initial,embark,advance,offset} from '../src/north-voyage.js';
import {berthPlan,positionAt,startBerth,stepBerth,assistBerth,releaseBerth,berthStatus} from '../src/gulf-berth.js';

async function prepare(routeId,leg=0){
 const track=chart(routes.find(r=>r.id===routeId));
 const region=track.route.region;
 await loadLand(region,k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64'),{[region]:region});
 const s=embark({...initial(track),start:leg,weather:'manual',phenomenon:'晴れ'},track);
 return {s,track};
}
const anchor=s=>({lat:s.lat,lon:s.lon,heading:s.heading});
function depart(s,track){
 const d=s.dock;
 assert.equal(d.phase,'connected');assert.equal(d.lines,1);
 const start=anchor(s);
 assert.ok(releaseBerth(s));assert.deepEqual(anchor(s),start);
 if(!d.linesOnly){
   assert.equal(d.phase,'disconnecting');
   stepBerth(s,16);assert.ok(d.extension>0&&d.extension<1);assert.equal(d.lines,1);
   stepBerth(s,d.buoy?34:24);assert.equal(d.extension,0);
 }
 assert.equal(d.phase,'casting');
 stepBerth(s,12);assert.ok(d.lines>0&&d.lines<1);assert.deepEqual(anchor(s),start);
 stepBerth(s,48);assert.equal(d.phase,'outbound');assert.equal(d.lines,0);
 assert.ok(d.gap>d.stop);
 stepBerth(s,320);
 assert.equal(s.dock,undefined);assert.equal(s.speed,0);assert.equal(s.pilot,false);
 assert.ok(Math.abs(offset(start,s).d-d.travel)<.01);
 assert.ok(offset(positionAt(d,s.ship,d.stop+d.travel),s).d<.001);
 const p=anchor(s);s.order=3;advance(s,track,{},12,isLand);
 assert.ok(offset(p,s).d>.25&&s.speed>0);
}
for(const [id,leg,name] of [
 ['jp-hokkaido',0,'小樽'],['jp-hidaka',3,'釧路'],['jp-ice',0,'網走']
]){
 test(id+' · berth assistance preserves initial coordinates, follows a water path and returns helm control',async()=>{
   const {s,track}=await prepare(id,leg);
   advance(s,track,{},19,isLand);
   const p=anchor(s),d=assistBerth(s,ports,track);
   assert.equal(d.error,undefined);assert.deepEqual(anchor(s),p);assert.ok(d.target.includes(name));
   const statuses=new Set();let time=0;
   while(s.dock&&s.dock.phase!=='connected'&&time<7200){
     const before=anchor(s);stepBerth(s,1);time++;
     assert.ok(offset(before,s).d<6);assert.ok(!isLand(s.lon,s.lat));
     assert.ok(Math.abs((s.heading-before.heading+540)%360-180)<=1.801);
     assert.ok(berthStatus(d));statuses.add(d.phase);
   }
   assert.deepEqual([...statuses],['transit','approach','mooring','connected']);
   assert.ok(offset(positionAt(d,s.ship,d.stop),s).d<.002);depart(s,track);
 });
}
for(const key of ['freeport','loop']){
 test(key+' · release hose or arms before letting the moorings go, including a paused resume',async()=>{
   const {s,track}=await prepare('gulf-'+key+'-east');
   const plan=berthPlan(key,s.ship);startBerth(s,plan);stepBerth(s,620);
   const saved=structuredClone(s);saved.paused=true;stepBerth(saved,230);
   assert.equal(saved.dock.phase,'connected');saved.paused=false;depart(saved,track);
   const p=anchor(saved);const d=assistBerth(saved,ports,track);
   assert.ok(!d.error);assert.equal(d.key,key);assert.deepEqual(anchor(saved),p);
   stepBerth(saved,1000);assert.equal(d.phase,'connected');
 });
}
test('cancel transit without moving, and reject an incompatible berth',async()=>{
 const {s,track}=await prepare('jp-hidaka');
 const d=assistBerth(s,ports,track);assert.ok(!d.error);
 stepBerth(s,24);const p=anchor(s);
 assert.equal(releaseBerth(s),true);assert.deepEqual(anchor(s),p);
 assert.equal(s.pilot,false);assert.equal(s.dock,undefined);
 const big={...s,ship:{...s.ship,length:2600}};
 assert.ok(assistBerth(big,ports,track).error);assert.equal(big.dock,undefined);
});
