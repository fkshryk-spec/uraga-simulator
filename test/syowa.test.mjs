import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {advanceFrame,tick} from '../src/simulation.js';
import {startWest,itineraries} from '../src/western.js';
import {excluded,hiddenShip} from '../src/passage-rules.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {engageFast,setPilot} from '../src/passage-ocean.js';
import {syowaEpoch,syowaPart,iceYear,polarTimes} from '../src/syowa.js';
import {departureInstant} from '../src/departure-clock.js';
import {unproject} from '../src/coordinates.js';
import {KNOT,setCruise} from '../src/dynamics.js';
import {presetWeather} from '../src/weather.js';
import {commandHelm} from '../src/orders.js';
import * as T from '../vendor/three.module.min.js';
import {makeFremantle} from '../src/fremantle-detail.js';
import {foreignFeatures} from '../src/overseas.js';

const start=(part,epoch)=>startWest(ships,'syowa','icebreaker','archive',part,epoch);
const coords=b=>Object.values(unproject(b));
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b);
test('Syowa · five chart starts, metric terminal scales, one dedicated ship and isolated saves',()=>{
  const b=ships.icebreaker;
  assert.deepEqual([b.length,b.beam,b.draft,b.maxKnots,b.iceLimit,b.iceKnots],[138,28,9.2,19.5,1.5,3]);
  for(const id of Object.keys(itineraries)){
    assert.equal(!!excluded(id,'icebreaker'),id!=='syowa');
    assert.equal(hiddenShip(id,'icebreaker'),id!=='syowa');
  }
  for(const id of Object.keys(ships))if(id!=='icebreaker'){
    assert.ok(hiddenShip('syowa',id));
    assert.throws(()=>startWest(ships,'syowa',id),RangeError);
  }
  for(const part of [0,1,2,128,129]){
    const s=start(part),v=s.west,k=syowaPart(part);
    assert.equal(s.epoch,syowaEpoch(k));
    assert.equal(s.syowa.part,k);
    assert.equal(s.coast.ground(s.own),false);
    const p=v.route.chart.route[v.route.chart.starts[k]];
    coords(s.own).forEach((n,i)=>close(n,p[i],1e-8));
    if(k!==2){
      const {x,z}=v.geography.toLocal(p[0]+.001,p[1]+.001);
      close(x-s.own.x,111.32*Math.cos(p[1]*Math.PI/180),.5);
      close(s.own.z-z,111,.6);
    }
  }
  const polar=start(0),other=startWest(ships,'fremantle','container');
  assert.throws(()=>restore(polar,snapshot(other)),/砕氷船/);
  assert.throws(()=>restore(other,snapshot(polar)),/砕氷船/);
});
test('Syowa · one continuous voyage reaches Fremantle, embarks on 1 December, then reaches fast ice in 21 days',()=>{
  const sim=start(0),s=sim.syowa;
  assert.equal(engageFast(sim,2000),true);
  const seen=new Set();
  let departure,before;
  while(!sim.ended&&!s.moored&&sim.time<44*86400){
    before={x:sim.own.x,z:sim.own.z};
    advanceFrame(sim,.25,2000);
    assert.ok(Math.hypot(before.x-sim.own.x,before.z-sim.own.z)<5200);
    assert.equal(sim.traffic.length,0);
    seen.add(s.phase);
    if(s.phase==='port')assert.equal(sim.own.speed,0);
    if(s.leg&&!departure)departure=sim.epoch+sim.time*1000;
  }
  assert.equal(sim.ended,null);
  assert.equal(s.crewAboard,true);
  assert.deepEqual([...seen],['sea','port','iceberg','ice','arrival','moored']);
  assert.equal(s.ramCount,0);
  close(departure,Date.parse('2026-12-01T02:00Z'),501000);
  close((sim.epoch+sim.time*1000-departure)/86400000,21,.25);
  assert.deepEqual(coords(sim.own),[39.615,-69.005]);
  assert.equal(sim.own.speed,0);
  assert.equal(sim.ocean.fast,false);
  advanceFrame(sim,61);assert.equal(s.hose,1);
});
test('Syowa · automatic ramming over 300 m, pause, restored cycle and yearly ice counts',()=>{
  const sim=start(128),s=sim.syowa,z=sim.own.z;
  advanceFrame(sim,1);
  assert.equal(s.ramState,'back');assert.ok(s.thickness>1.5);
  const save=snapshot(sim);
  advanceFrame(sim,164);
  close(z-sim.own.z,300,3);
  const at=sim.own.z;advanceFrame(sim,3,0);assert.equal(sim.own.z,at);
  advanceFrame(sim,62);assert.equal(s.ramState,'charge');assert.ok(sim.own.speed>0);
  advanceFrame(sim,56);assert.equal(s.ramState,'crush');
  advanceFrame(sim,14);assert.equal(s.ramCount,1);assert.ok(sim.own.z>z);
  restore(sim,save);assert.equal(sim.syowa.ramState,'back');assert.equal(sim.syowa.ramCount,0);
  for(const [year,count] of [[2026,0],[2025,20],[2024,645]]){
    const sim=start(3,Date.UTC(year,11,18));
    assert.ok(engageFast(sim,1000));
    advanceFrame(sim,246,1000);
    assert.equal(sim.ended,null);assert.equal(sim.syowa.ramCount,count);
    assert.equal(sim.syowa.moored,true);
  }
  assert.equal(iceYear(2023).recorded,false);
});
test('Syowa · normal helm handoff, bow slamming depends on heading and speed, warning precedes stopping',()=>{
  const a=start(2);commandHelm(a.own,10);tick(a);assert.equal(a.ocean.pilot,false);
  advanceFrame(a,8);const x=a.own.x,z=a.own.z;
  setPilot(a,true);tick(a);assert.ok(Math.hypot(a.own.x-x,a.own.z-z)<.25);
  function storm(knots,from){
    const sim=start(2);
    setPilot(sim,false);setCruise(sim.own,knots);
    sim.feed.weather={...presetWeather('rough',sim.own,sim.epoch),waveFrom:from};
    advanceFrame(sim,60);
    return sim;
  }
  const fast=storm(19.5,189),slow=storm(7,189),following=storm(19.5,9);
  assert.ok(fast.syowa.slamCount>slow.syowa.slamCount);
  assert.equal(following.syowa.slamCount,0);
  assert.equal(fast.syowa.warning,'slam');assert.equal(fast.ended,null);
  advanceFrame(fast,40);assert.equal(fast.ended,'polar');
  advanceFrame(slow,80);assert.equal(slow.ended,null);
  const s=start(4);s.feed.weather=presetWeather('rough',s.own,s.epoch);
  advanceFrame(s,6);
  assert.ok(s.syowa.blizzard&&s.syowa.windMS>48&&s.syowa.windMS<=50);
  assert.ok(s.own.speed<=3*KNOT);
});
test('Syowa · resuming with the bow past the estimated ice edge does not invent completed rams',()=>{
  const sim=start(3),s=sim.syowa;
  setPilot(sim,false);setCruise(sim.own,2);
  sim.own.z+=3;
  advanceFrame(sim,2);
  assert.ok(sim.ocean.pilot);
  assert.equal(s.ramCount,0);assert.equal(s.ramState,'back');
  advanceFrame(sim,295);
  assert.equal(s.ramCount,1);
});
test('Fremantle · quay faces follow the land side and both mole lights retain their chart positions',()=>{
  const sim=start(1),v=sim.west,chart=v.route.chart;
  const port=makeFremantle(T,v.geography);
  port.updateMatrixWorld(true);
  for(const [name,length] of [['North Quay',1292],['Victoria Quay',1207]]){
    const quay=port.getObjectByName(name);
    assert.ok(quay?.isInstancedMesh);
    for(let i=1;i<10;i++){
      for(const z of [-8,10]){
        const p=quay.localToWorld(new T.Vector3(i*length/10,0,z));
        assert.equal(!!sim.coast.inland(p.x,p.z),z>0);
      }
    }
  }
  assert.equal(chart.buildings.some(b=>b[0]===115.747612),false);
  const {marks}=foreignFeatures(chart);
  for(const [id,lon,lat,light] of [[1764,115.7245,-32.0539,'red'],[1765,115.7325,-32.0559,'green']]){
    const lights=marks.filter(m=>m.source==='NGA · Q '+id);
    assert.equal(lights.length,1);
    assert.deepEqual(coords(lights[0]).map(x=>+x.toFixed(4)),[lon,lat]);
    assert.equal(lights[0].light.tint,light);assert.equal(lights[0].character,'VQ');
  }
});
test('Syowa · date controls use UTC and a freely chosen departure does not wait for December',()=>{
  for(const [part,t] of polarTimes.entries()){
    assert.equal(departureInstant('syowa',...t),syowaEpoch(part));
  }
  const sim=start(0,Date.UTC(2026,4,1));
  engageFast(sim,2000);
  while(sim.time<17*86400&&!sim.ended&&sim.syowa.phase!=='port')advanceFrame(sim,.25,2000);
  assert.equal(sim.syowa.phase,'port');
  assert.equal(sim.syowa.portUntil-sim.syowa.portAt,600);
  advanceFrame(sim,.31,2000);
  assert.equal(sim.syowa.leg,1);assert.ok(sim.syowa.crewAboard);
  assert.equal(sim.ended,null);
});
