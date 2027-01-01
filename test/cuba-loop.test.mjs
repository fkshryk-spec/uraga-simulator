import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {cubaStarts} from '../src/cuba-stages.js';
import {startWest,westInfo} from '../src/western.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {hazardNear} from '../src/cuba-coast.js';
import {courseGuide,courseOf} from '../src/passage.js';
import {applyCapture,createDepartureFeeds,fallbackTraffic} from '../src/feeds.js';
import {boundsAt} from '../src/ais.js';
import {project,unproject} from '../src/coordinates.js';
import {routePacks} from '../src/area-loader.js';
import {engageFast} from '../src/passage-ocean.js';
import {advanceFrame} from '../src/simulation.js';
import {excluded,inBoundary} from '../src/passage-rules.js';
const start=part=>startWest(ships,'cubaLoop','container','archive',part);
const ja=text=>text;

test('Cuba loads a separate pack, restricts selection and has two complete loops plus 12 reversible legs',()=>{
  assert.deepEqual(routePacks('cubaLoop'),['cubaLoop']);
  assert.ok(!routePacks('cargo').includes('cubaLoop'));
  assert.equal(Object.keys(cubaStarts).length,28);
  const coastal=start(0).west.path;
  const combined=[];
  for(let n=0;n<12;n++){
    const fwd=start(n?25+n:1),rev=start(50+n);
    assert.deepEqual(fwd.west.path,rev.west.path.toReversed());
    if(n)assert.deepEqual(fwd.west.path[0],combined.at(-1));
    combined.push(...fwd.west.path.slice(n?1:0));
    for(const sim of [fwd,rev]){
      assert.equal(sim.west.arrived,false);
      assert.equal(courseGuide(sim).index,1);
      assert.equal(sim.coast.ground(sim.own),false);
      assert.ok(!sim.coast.outside(sim.own));
      Object.assign(sim.own,sim.west.path.at(-1));
      sim.west.water(sim.epoch,sim.own.x,sim.own.z);
      assert.ok(sim.west.arrived);
    }
  }
  assert.deepEqual(combined,coastal);
  assert.deepEqual(start(2).west.path,coastal.toReversed());
  assert.deepEqual(start(63).west.path,start(62).west.path.toReversed());
  for(const key of ['escort','escort161','escort197','escort248','usCarrier','usCruiser','escort190']){
    assert.ok(excluded('cubaLoop',key));
    assert.throws(()=>startWest(ships,'cubaLoop',key),RangeError);
  }
});

test('Loop closure requires progress. All coastal and offshore headings are whole degrees, in both directions',()=>{
  for(const part of [0,2,62,63]){
    const sim=start(part),v=sim.west;
    assert.ok(v.loop&&!v.arrived&&!v.started);
    assert.deepEqual(v.path[0],v.path.at(-1));
    for(let i=1;i<v.path.length;i++){
      const a=v.path[i-1],b=v.path[i];
      const deg=courseOf(a,b);
      assert.ok(Math.abs(Math.round(deg)-deg)<.001);
      Object.assign(sim.own,{x:(a.x+b.x)/2,z:(a.z+b.z)/2});
      v.water(sim.epoch,sim.own.x,sim.own.z);
      assert.equal(courseGuide(sim).current,Math.round(deg)%360);
      assert.equal(v.arrived,false);
    }
    Object.assign(sim.own,v.path.at(-1));v.water(sim.epoch,sim.own.x,sim.own.z);
    assert.ok(v.arrived);
  }
});

test('Offshore starts enable 1000× and 2000× immediately. Havana rejects both without a time jump',()=>{
  for(const part of [0,2,62,63])for(const rate of [1000,2000]){
    const sim=start(part);
    fallbackTraffic(sim,[]);
    assert.equal(engageFast(sim,rate),part>=62);
    assert.equal(advanceFrame(sim,.1,rate),part>=62?6*rate:6);
    assert.equal(sim.ended,null);
  }
});

test('Cuba snapshot is scoped to departure, filters naval reports and falls back to civilian traffic',async t=>{
  const sim=start(0),box=boundsAt(sim.own);
  assert.notDeepEqual(box,boundsAt(start(29).own));
  assert.ok(box[2]-box[0]<=1&&box[3]-box[1]<=1);
  const [lon,lat]=sim.west.route.chart.route[2];
  const features=[70,35,0].map((type,i)=>({type:'Feature',id:1+i,
    geometry:{type:'Point',coordinates:[lon,lat]},properties:{kind:'vessel',source:'aishub',type,
      length:105,beam:17,name:'TEST',seen:new Date().toISOString(),cog:80,sog:11}}));
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return {ok:true,json:async()=>({type:'FeatureCollection',features})};});
  const record=await createDepartureFeeds()(sim.own,'capture',{},'fair',Date.now()).record;
  assert.equal(calls,1);assert.deepEqual(record.snapshot.features.map(f=>f.id),[1]);
  applyCapture(sim,record);
  assert.ok(sim.feed.real&&sim.traffic.length===1&&!sim.feed.requestTrace);
  assert.throws(()=>applyCapture(sim,{...record,snapshot:{features:features.slice(1)}}),/No merchant/);
  fallbackTraffic(sim,[{spec:{model:'escort'}}]);
  assert.ok(sim.traffic.length&&sim.traffic.every(t=>t.exercise&&['cargo','tanker'].includes(t.spec.model)));
});

test('Both types of banks and the chart edge warn without imposing port rules',()=>{
  const sim=start(0),v=sim.west,c=v.route.chart;
  for(const type of ['shoal','reef']){
    const p=c.hazards.filter(b=>b.type===type).map(b=>project(...b.ring[0])).find(p=>
      !sim.coast.outside(p)&&hazardNear(c,p,1852)?.type===type);
    assert.ok(p);Object.assign(sim.own,p);
    const info=westInfo(sim,ja);
    assert.ok(info.warn);assert.match(info.cue,type==='reef'?/サンゴ礁/:/浅瀬/);
    assert.equal(sim.ended,null);
  }
  sim.own.x=v.geography.bounds[0]-1;
  assert.match(westInfo(sim,ja).cue,/エリア外/);
});

test('Both Florida crossings stay clear of NOAA avoidance areas. No invented TSS or six knot cap',()=>{
  for(const mode of ['havana','mariel'])for(const part of [0,2]){
    const sim=startWest(ships,mode,'container','archive',part),v=sim.west;
    assert.equal(rulesFor(mode).status,'部分確認');
    assert.ok(!v.route.chart.tss&&!v.speedLimit);
    assert.ok(v.route.chart.avoidance.length);
    for(let j=1;j<v.path.length;j++){
      const a=v.path[j-1],b=v.path[j],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/25);
      for(let i=0;i<=n;i++){
        const ll=unproject({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});
        assert.ok(v.route.chart.avoidance.every(r=>!inBoundary(ll,r)));
      }
    }
    Object.assign(sim.own,project(-80.095,25.44));
    assert.match(westInfo(sim,ja).cue,/船舶回避区域/);
  }
});
