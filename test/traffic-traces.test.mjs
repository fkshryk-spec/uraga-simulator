import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {KNOT} from '../src/dynamics.js';
import {readTraffic} from '../src/simulation.js';
import {speedLabel,observedTrace,sampleSynthetic,traceFor,createTrackLoader} from '../src/traffic-traces.js';

const seen=Date.UTC(2026,7,12,4);
const ship={observed:true,id:900000001,seen,reportedSog:13.4,speed:8*KNOT,giveWayFactor:.8};
function track(){
  const times=[-6,-5,-4,-3,-2,-1,0,1].map(n=>new Date(seen+n*60000).toISOString());
  return {geometry:{type:'LineString',coordinates:times.map((_,i)=>[139.75,35.25+i*.001])},
    properties:{times,mmsi:ship.id,source:times.map((_,i)=>i===2?'other':'aishub'),breaks:[5]}};
}

test('AIS speed stays at report time; unavailable is not a simulated speed',()=>{
  assert.equal(speedLabel(ship,false),'AIS 13.4 kt');
  assert.equal(speedLabel({...ship,reportedSog:null},false),'AIS —');
  assert.equal(speedLabel({...ship,observed:false},false),'模擬 6.4 kt');
});
test('observed tracks respect source, time window, breaks and vessel identity',()=>{
  const points=observedTrace(track(),ship);
  assert.equal(points.at(-1).time,seen);
  assert.deepEqual(points.map(p=>p.start),[true,false,true,false,true,false]);
  assert.equal(observedTrace(track(),{...ship,id:0}).length,0);
  const subset=traceFor(ship,800,5,()=>({points,status:'ready'}));
  assert.equal(subset.from,seen-300000);
  assert.equal(traceFor(ship,700,30).points.length,0);
});
test('synthetic tracks retain at most one hour and reset on rewind',()=>{
  const boat={x:0,z:0};
  for(let t=0;t<=3900;t+=5){boat.x=t;sampleSynthetic(boat,t);}
  const trace=traceFor(boat,3900,30);
  assert.equal(trace.points[0].time,300000);
  assert.equal(trace.from,2100000);
  sampleSynthetic(boat,1800);
  assert.equal(trace.points.at(-1).time,1800000);
});
test('background track requests are non-blocking, shared and budgeted with explicit history',async t=>{
  const gate=Promise.withResolvers();
  let now=1,calls=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls++;
    assert.equal(options.cache,'no-store');
    assert.equal(options.credentials,'omit');
    return gate.promise;
  });
  const requests=Array(9).fill(now),load=createTrackLoader(()=>now,requests);
  const result=load(ship);
  assert.equal(result.status,'loading');
  assert.equal(load(ship),result);
  assert.equal(load({...ship,id:ship.id+1}),null);
  gate.resolve({ok:true,json:async()=>track()});
  await new Promise(setImmediate);
  assert.equal(load(ship).status,'ready');
  assert.equal(calls,1);
  now+=61000;
  assert.equal(load({...ship,id:ship.id+1}).status,'loading');
  assert.equal(requests.length,1);
});
test('nearby departure fixes remain visible references without becoming collision targets',()=>{
  const features=Array.from({length:300},(_,i)=>({
    id:ship.id+i,geometry:{type:'Point',coordinates:[139.75,35.25+i*.0001]},
    properties:{kind:'vessel',sog:3.3,cog:10,seen:new Date(seen).toISOString()}}));
  const references=[],active=readTraffic({features},{},project(139.75,35.25),true,references);
  assert.equal(active.length+references.length,features.length);
  assert.ok(references.length&&active.length);
  assert.ok(references.every(t=>t.reference&&t.speed===0&&t.reportedSog===3.3));
  assert.ok(active.every(t=>!t.reference));
});
