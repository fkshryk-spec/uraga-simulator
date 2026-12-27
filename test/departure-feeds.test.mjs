import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedEpoch,project} from '../src/coordinates.js';
import {createDepartureFeeds,applyCapture,fallbackTraffic,AISLimit} from '../src/feeds.js';
import {withinDeadline} from '../src/ais.js';
import {advanceFrame,makeCoast,startSim,START_CLEARANCE_YD} from '../src/simulation.js';
import {itineraries,startWest} from '../src/western.js';
import simulated from '../src/training-traffic.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

const own=project(139.781,35.218);
const preset={at:fixedEpoch,ids:[]};
const reply=data=>({ok:true,json:async()=>data});
// Only generated test traffic. Exercise the provider filter on both APIs.
const mockProvider='AISHub';
const vessel=(id,coordinates=[139.7,35.4],age=0)=>({
  type:'Feature',id,geometry:{type:'Point',coordinates},
  properties:{kind:'vessel',source:mockProvider,seen:new Date(Date.now()-age).toISOString()}
});
const collection=features=>({type:'FeatureCollection',features});

test('pending area snapshot survives three departures; no client cap or repeated list on a clock change',async t=>{
  const gate=Promise.withResolvers(),calls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    calls.push(url);
    assert.equal(opts.cache,'no-store');
    if(url.includes('openwaters'))return gate.promise;
    return {ok:false};
  });
  const begin=createDepartureFeeds();
  assert.equal(calls.length,0);
  const jobs=[own,project(139.71,35.32),own].map(pos=>begin(pos,'morning',preset,'fair',fixedEpoch));
  await Promise.resolve();
  assert.equal(calls.length,1);
  assert.match(calls[0],/vessels\?bbox=/);
  assert.doesNotMatch(calls[0],/limit=/);
  const features=Array.from({length:615},(_,i)=>vessel(i+1));
  features.push(vessel(1,[139.781,35.218],15000),vessel(616,[139.781,35.218]),
    vessel(617,[139.7,35.4],31*60000),vessel(618,[130,34]));
  const other=vessel(619);
  other.properties.source='other';
  gate.resolve(reply({...collection([...features,other]),truncated:true}));
  const [record,...others]=await Promise.all(jobs.map(j=>j.record));
  assert.equal(record.snapshot.features.length,616);
  assert.ok(others.every(o=>o.snapshot===record.snapshot));
  assert.equal(record.truncated,true);
  const sim=startSim(ships,simulated,makeCoast(coast),'cargo');
  sim.time=2.375;
  applyCapture(sim,record);
  assert.equal(sim.feed.received,616);
  assert.equal(sim.feed.placed,615);
  assert.equal(sim.time,2.375);
  assert.equal(sim.epoch,fixedEpoch);
  assert.equal(sim.feed.presetTime,true);
  const later={...preset,at:fixedEpoch+12*3600000,custom:true};
  assert.equal((await begin(own,'morning',later,'rain',later.at).record).snapshot,record.snapshot);
  const live=begin(own,'capture',preset,'auto',Date.now());
  await Promise.all([live.weather,live.record]);
  const count=calls.length;
  const again=begin(own,'capture',preset,'auto',Date.now()+3600000);
  await again.weather;
  assert.equal((await again.record).snapshot,record.snapshot);
  assert.equal(live.start,again.start);
  assert.equal(calls.length,count);
  assert.equal(calls.filter(url=>url.includes('openwaters')).length,1);
});

test('only named vessels use history; partial results are cached, failed tracks consume quota',async t=>{
  let stamp=0,requests=0;
  const start=createDepartureFeeds(()=>stamp);
  t.mock.method(globalThis,'fetch',async url=>{
    const id=Number(url.match(/vessels\/(\d+)\/track/)[1]);
    requests++;
    if(id===1)return {ok:false,status:503};
    return reply({geometry:{type:'Point',coordinates:[139.7,35.4]},
      properties:{mmsi:id,times:[new Date(fixedEpoch).toISOString()],source:mockProvider}});
  });
  const launch=ids=>start(own,'morning',{...preset,ids},'fair',fixedEpoch).record;
  const ids=Array.from({length:12},(_,i)=>i+1);
  const r=await launch(ids);
  assert.equal(r.failures,1);
  assert.equal(r.snapshot.features.length,11);
  assert.equal((await launch([...ids])).snapshot,r.snapshot);
  await assert.rejects(launch([13]),AISLimit);
  assert.equal(requests,12);
  stamp=61000;
  await launch([13]);
  assert.equal(requests,13);
});

test('western voyages share one full chart including both ends of a long passage',async t=>{
  let calls=0;
  const start=createDepartureFeeds();
  t.mock.method(globalThis,'fetch',async url=>{
    const [s,w,n,e]=new URL(url).searchParams.get('bbox').split(',').map(Number);
    calls++;
    assert.ok(w<=130.8&&e>=135.6&&s<=33.4&&n>=34.8);
    return reply(collection([vessel(1,[130.95,33.96]),vessel(2,[135.3,34.6])]));
  });
  const launch=lon=>start(project(lon,34.1),'morning',preset,'fair',fixedEpoch).record;
  for(const lon of [131,131.03,132.5,133.6,135.3]){
    const r=await launch(lon);
    assert.equal(r.snapshot.features.length,2);
  }
  assert.equal(calls,1);
});

test('an offline departure does not refetch AIS on three home round trips',async t=>{
  let requests=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('openwaters'))requests++;
    return {ok:false,status:503};
  });
  const begin=createDepartureFeeds();
  for(let i=0;i<=3;i++)await assert.rejects(begin(own,'morning',preset,'fair',fixedEpoch).record,/503/);
  assert.equal(requests,1);
});

test('deadline releases even when a client ignores abort',async()=>{
  let signal;
  await assert.rejects(withinDeadline(5,s=>{signal=s;return new Promise(()=>{});}),/timed out/);
  assert.ok(signal.aborted);
});

test('fallback has traffic beyond the current 1,000 yd circle on Tokyo and western departures',()=>{
  function check(sim){
    const reserve=sim.traffic;
    sim.traffic=[];
    advanceFrame(sim,.1);
    fallbackTraffic(sim,reserve);
    assert.ok(sim.traffic.length>0,sim.mode);
    assert.ok(sim.traffic.every(t=>Math.hypot(t.x-sim.own.x,t.z-sim.own.z)>START_CLEARANCE_YD*.9144));
    advanceFrame(sim,.1);
    assert.ok(sim.traffic.some(t=>t.active),sim.mode);
  }
  check(startSim(ships,simulated,makeCoast(coast),'cargo'));
  for(const id of Object.keys(itineraries))for(const part of [0,1,2]){
    check(startWest(ships,id,'container','N',part));
  }
});
