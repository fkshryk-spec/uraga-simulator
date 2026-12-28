import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cubaBounds,cubaFit,cubaStops,cubaCoast,cubaClear,cubaTerrainOnly} from '../src/watch-cuba.js';
import {camera,mercator} from '../src/watch-geo.js';
import {observerAIS} from '../src/observer-ais.js';
import {merchantReport} from '../src/merchant-port.js';
import {prepareHull,pickHull,visibleHulls} from '../src/watch-vessels.js';

const data=JSON.parse(readFileSync(new URL('../data/cubaLoop.json',import.meta.url),'utf8'));
const coast=cubaCoast(data.polygons);
const view=([,,lon,lat,z],width=1280,height=720)=>camera({
  ...mercator(lon,lat),zoom:z??cubaFit(width,height),bearing:0,tilt:z?60:0
},width,height);

test('Cuba fits a desktop, ultrawide and either phone orientation within one AIS query',()=>{
  for(const size of [[1280,720],[3840,1080],[390,844],[844,390]]){
    const cam=view(cubaStops[0],...size);
    assert.deepEqual(cubaBounds(cam.bounds),data.bounds);
    const [w,s,e,n]=data.bounds;
    assert.ok((e-w)*(n-s)<100);
    for(const lon of [w,e])for(const lat of [s,n]){
      const p=mercator(lon,lat),[x,y]=cam.project(p.x,p.y);
      assert.ok(x>0&&y>0&&x<cam.width&&y<cam.height);
    }
  }
  const elsewhere=[139,35,140,36];
  assert.equal(cubaBounds(elsewhere),elsewhere);
});

test('Cuba local coast identifies land, port viewpoints and the terrain-only bay',()=>{
  for(const [,,lon,lat] of cubaStops.slice(1)){
    assert.equal(coast.water(lon,lat),true);
    assert.equal(cubaTerrainOnly(lon,lat),false);
  }
  assert.equal(coast.water(-82.38,23.09),false);
  assert.equal(coast.water(-82.83,21.74),false);
  assert.equal(coast.water(139.75,35.25),undefined);
  assert.equal(cubaTerrainOnly(-75.15,20),true);
});

test('Cuba observer checks raw AIS classifications and operator flags before vessel display',async t=>{
  const features=[{type:70},{type:35},{type:80,operator:'Navy'},{type:60,isMilitary:true},
    {type:0},{type:37},{type:30},{type:60},{type:80},{type:52}].map((p,i)=>({
    type:'Feature',id:i+1,geometry:{type:'Point',coordinates:[-82.364,23.15]},
    properties:{...p,kind:'vessel',seen:new Date().toISOString(),source:'station:demo'}
  }));
  t.mock.method(globalThis,'fetch',async()=>Response.json({type:'FeatureCollection',features}));
  const {ships,fallback}=await observerAIS(data.bounds,undefined,coast.water);
  assert.equal(fallback,false);
  assert.deepEqual(ships.map(s=>s.id),[1,6,7,8,9,10]);
  assert.equal(fetch.mock.callCount(),1);
});

test('offline Cuba presets never place fictional shipping on unknown water or the local coast',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline');});
  for(const stop of cubaStops){
    const cam=view(stop),bounds=cubaBounds(cam.bounds);
    const {ships,fallback}=await observerAIS(bounds,undefined,coast.water);
    assert.equal(fallback,true);
    assert.ok(ships.length>0);
    assert.ok(ships.every(s=>!s.observed&&merchantReport(s,true)&&
      cubaClear(coast.water,s.lon,s.lat,s.length,s.beam,s.cog)));
    const hulls=ships.map(s=>({...prepareHull(s),...mercator(s.lon,s.lat)}));
    const hits=visibleHulls(cam,hulls);
    assert.ok(hits.length>0);
    const selected=pickHull(hits,hits[0].x,hits[0].y,7);
    assert.ok(selected.kind&&selected.name&&selected.length>0);
  }
  assert.deepEqual((await observerAIS(data.bounds)).ships,[]);
});

test('fictional traffic checks hull dimensions and intermediate positions between accelerated frames',()=>{
  const strip=(x,y)=>Math.abs(y-21)>.00013;
  assert.equal(cubaClear(strip,-81,21.0005,150,30,0),false);
  assert.equal(cubaClear(strip,-81,21.0005,20,5,0),true);
  assert.equal(cubaClear(strip,-81,21.0005,20,5,0,-81,20.9995),false);
  assert.equal(cubaClear((x)=>x<-81,-81.00005,20,100,25,0),false);
});
