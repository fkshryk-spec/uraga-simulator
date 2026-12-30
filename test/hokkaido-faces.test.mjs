import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes,ports} from '../src/north-routes.js';
import {loadLand,isLand,shoreCrosses} from '../src/north-land.js';
import {chart,embark,initial} from '../src/north-voyage.js';
import {berthPlan,positionAt,startBerth,stepBerth,releaseBerth,linePoints,assistBerth} from '../src/gulf-berth.js';
import {apronIssue,postXs} from '../src/atlantic-plans.js';
const district=ports.filter(p=>p.berth);
test('Hokkaido · individual faces and channels',async()=>{
 assert.equal(district.length,15);
 assert.equal(new Set(district.map(p=>p.key)).size,district.length);
 assert.equal(new Set(district.map(p=>p.berth.code)).size,district.length);
});
for(const port of district)test('Hokkaido · '+port.name+' · final approach, six lines and cast off',async()=>{
 await loadLand('jp',k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64'),{jp:'jp'});
 const track=chart(routes.find(r=>r.points[0][2]===port.name));
 const s=embark({...initial(track),weather:'manual'},track);
 const q=port.berth,plan=berthPlan(port.key,s.ship,port);
 assert.equal(plan.error,undefined);
 assert.equal(apronIssue(port,{...s.ship,draft:q.depth+.2}).length>0,true);
 assert.equal(plan.t.width,q.width);
 assert.ok(Math.abs(q.heading-plan.heading)<.001);
 startBerth(s,plan);let seconds=0;
 while(s.dock.phase!=='connected'&&seconds++<700){
   const before={lon:s.lon,lat:s.lat};
   stepBerth(s,1);assert.equal(isLand(s.lon,s.lat),false);
   assert.ok(!shoreCrosses(before,s,0));
 }
 assert.equal(s.dock.lines,1);
 const xs=postXs(q.width),led=linePoints(s.dock,s.ship);
 assert.equal(led.length,6);
 for(const [,x]of led)assert.ok(xs.includes(x)&&Math.abs(x)<q.width/2);
 assert.ok(releaseBerth(s));stepBerth(s,390);assert.equal(s.dock,undefined);
 const rejected={...s,ship:{...s.ship,draft:q.depth+.2}};
 assert.ok(assistBerth(rejected,district,track).error);
 assert.equal(rejected.dock,undefined);
 const d=assistBerth(s,district,track);
 assert.equal(s.dock?.target,port.name);
 assert.equal(d.error,undefined);
 stepBerth(s,800);assert.equal(s.dock.phase,'connected');
});
