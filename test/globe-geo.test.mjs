import assert from 'node:assert/strict';
import test from 'node:test';
import {camera,mercator,longitude,latitude} from '../src/watch-geo.js';
import {sunPosition,earthZoom,globeProjection,flight,restricted,nearestArea,omitTerrain,omittedRects} from '../src/globe-geo.js';
import {atlasPoints,sailingAt} from '../src/globe-labels.js';
import {globeAreas} from '../src/globe-areas.js';
import {observerAIS} from '../src/observer-ais.js';

test('excluded islands are masked in neighbouring views, including partial tiles',()=>{
 for(const [x,y,r,b] of omittedRects){
   for(const n of [4096,16384]){
     assert.ok(omitTerrain(Math.floor(x*n),Math.floor(y*n),n));
     assert.ok(omitTerrain(Math.floor(r*n),Math.floor(b*n),n));
     assert.ok(!omitTerrain(Math.floor(x*n)-1,Math.floor(y*n),n));
   }
 }
 for(const g of globeAreas){
   const p=mercator(g.lon,g.lat);
   assert.ok(!omitTerrain(Math.floor(p.x*4096),Math.floor(p.y*4096),4096),g.name);
 }
});

test('orthographic picking respects limb, rotation, date line and polar latitudes',()=>{
 for(const [lon,lat] of [[138,22],[179.9,30],[-177,79],[0,-69]]){
   for(const bearing of [0,43,-139]){
     const cam=camera({...mercator(lon,lat),zoom:earthZoom(1380,760),tilt:0,bearing},1380,760);
     const sphere=globeProjection(cam);
     assert.equal(sphere.project(lon-180,-lat),null);
     assert.equal(sphere.pick(0,0),null);
     const p=sphere.pick(...sphere.project(lon+2,lat-1));
     assert.ok(Math.abs((longitude(p.x)-lon-2+540)%360-180)<1e-7);
     assert.ok(Math.abs(latitude(p.y)-lat+1)<1e-7);
   }
 }
});
test('the same pixel remains under the target across the close-up transition',()=>{
 const p=mercator(139.76,35.3),offset=mercator(139.761,35.301);
 const cam=camera({...p,zoom:10.8,tilt:0,bearing:33},1440,810);
 const near=cam.project(offset.x,offset.y),far=globeProjection(cam).project(139.761,35.301);
 assert.ok(Math.hypot(far[0]-near[0],far[1]-near[1])<.02);
 const from={...mercator(179,49),zoom:14},to=mercator(-179,49);
 assert.ok(Math.abs(longitude(flight(from,to,14,.5).x))>179.9);
 assert.ok(Math.abs(flight(from,to,14,1).x-to.x)<1e-10);
});
test('subsolar point follows UTC, equinox and solstice',()=>{
 const noon=sunPosition(Date.UTC(2026,2,20,12)),mid=sunPosition(Date.UTC(2026,2,20));
 assert.ok(noon[2]>.998&&mid[2]<-.998);
 assert.ok(sunPosition(Date.UTC(2026,5,21))[1]>.39);
 assert.ok(sunPosition(Date.UTC(2026,11,21))[1]<-.39);
});
test('only nearby implemented areas can offer a departure',()=>{
 assert.ok(nearestArea(globeAreas,139.75,35.27)?.id);
 assert.equal(nearestArea(globeAreas,0,-10),undefined);
 assert.ok(globeAreas.every(a=>!restricted(a.lon,a.lat)));
 assert.ok(restricted(131.87,37.24)&&restricted(123.5,25.73));
});
test('a named strait stays connected at its vista and departure point',()=>{
 const stops=[['ジブラルタル海峡','Gibraltar',-5.4,36.07],['伊良湖水道','Irago',136.988,34.581],
   ['竹島','',131.87,37.24],['尖閣','',123.5,25.73]];
 const points=atlasPoints(stops,globeAreas);
 for(const [i,id] of ['gibraltar','irago'].entries()){
   const [, ,lon,lat]=stops[i];
   assert.equal(sailingAt(points,lon,lat)?.id,id);
 }
 assert.ok(points.every(a=>!restricted(a.lon,a.lat)));
 assert.equal(sailingAt(points,0,-10),undefined);
});
test('AIS location missing and out-of-scope never become a guessed position',async t=>{
 const pos=[[123.5,25.73],[123.1,25.6],[null,25.6],[128,91]];
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({type:'FeatureCollection',
 features:pos.map((coordinates,i)=>({type:'Feature',id:i+1,geometry:{type:'Point',coordinates},
 properties:{kind:'vessel',type:70,source:'station',seen:new Date().toISOString()}}))})}));
 const snapshot=await observerAIS([122,24,125,27]);
 assert.equal(snapshot.unlocated,2);
 assert.deepEqual(snapshot.ships.map(s=>s.id),[2]);
 assert.equal(snapshot.ships[0].reportedCog,null);
});
