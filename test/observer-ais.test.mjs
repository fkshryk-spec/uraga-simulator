import test from 'node:test';
import assert from 'node:assert/strict';
import {observerAIS,observerSource,labelViewerReports,snapshotLabel} from '../src/observer-ais.js';
import {vesselKind} from '../src/vessel-kind.js';

const box=[8,58,10,60],permittedSource='aishub',unverifiedSource='aisstream';
test('viewer keeps a unique anonymous number for a tracked vessel across reordered and partial responses',()=>{
  const make=id=>({id,observed:true,name:'PRIVATE'});
  const ships=[make(7),make(8)];
  labelViewerReports(ships);
  const selected=ships[1];
  assert.equal(selected.name,'AIS 002');
  const updated=[make(8),make(7),make(9),{name:'SIM 01',observed:false}];
  labelViewerReports(updated,selected);
  assert.deepEqual(updated.map(s=>s.name),['AIS 002','AIS 001','AIS 003','SIM 01']);
  const missing=[make(10),make(11),make(12)];
  labelViewerReports(missing,selected);
  assert.equal(new Set([...missing,selected].map(s=>s.name)).size,4);
});
test('snapshot notices label the acquisition clock as UTC and identify estimated motion in both languages',()=>{
  const r={at:Date.parse('2026-01-02T03:04:05+09:00')};
  assert.equal(snapshotLabel(r,false),'AIS 18:04:05 UTC 取得 · 以後は推定');
  assert.equal(snapshotLabel({...r,truncated:true},false),'AIS 18:04:05 UTC 一部取得 · 以後は推定');
  assert.equal(snapshotLabel({...r,truncated:true},true),'Partial AIS 18:04:05 UTC · estimated motion');
});
function sample(id,lon=9,extra={},lat=59){
  return {type:'Feature',id,geometry:{type:'Point',coordinates:[lon,lat]},
    properties:{source:permittedSource,kind:'vessel',seen:new Date().toISOString(),...extra}};
}
function feed(features,extra={}){
  return Response.json({type:'FeatureCollection',features,...extra});
}

test('viewer keeps all fresh visible reports, latest per vessel and with explicit credits',async t=>{
  const reports=Array.from({length:1200},(_,i)=>sample(i+1));
  reports.push(sample(2,9.5,{seen:new Date(Date.now()-10000).toISOString()}),
    sample(1201,9,{source:'station:demo',type:70,length:300,beam:44,name:'  DEMO@@',
      cog:188.5,sog:11.6,heading:190,destination:'TEST PORT'}),
    sample(1202,9,{kind:'aton'}),sample(1203,10.1),sample(1204,9,{},60.1),
    sample(1205,9,{seen:new Date(Date.now()-31*60000).toISOString()}),
    sample(1206,9,{source:unverifiedSource}),sample(1207,9,{seen:'bad timestamp'}),null);
  t.mock.method(globalThis,'fetch',async()=>feed(reports,{truncated:true}));
  const {ships,credits,fallback,truncated}=await observerAIS(box);
  const [url,params]=fetch.mock.calls[0].arguments;
  const u=new URL(url);
  assert.equal(u.origin,'https://ais.openwaters.io');
  assert.deepEqual(u.searchParams.getAll('bbox'),['58,8,60,10']);
  assert.equal(u.searchParams.get('max_age'),'30m');
  assert.equal(u.searchParams.has('limit'),false);
  assert.equal(params.credentials,'omit');
  assert.equal(params.cache,'no-store');
  assert.equal(params.referrerPolicy,'no-referrer');
  assert.equal(ships.length,1201);
  assert.equal(fallback,false);
  assert.equal(truncated,true);
  assert.equal(ships[1].lon,9);
  assert.deepEqual(credits,[observerSource('aishub'),observerSource('station')]);
  const ship=ships.at(-1);
  assert.equal(ship.name,'DEMO');
  assert.equal(ship.heading,190);
  assert.equal(ship.cog,188.5);
  assert.equal(ship.sog,11.6);
  assert.equal(ship.length,300);
  assert.equal(ship.beam,44);
  assert.equal(ship.lengthEstimated,false);
  assert.equal(ship.destination,'TEST PORT');
  assert.equal(vesselKind(ship),'container');
});

test('viewer requests both sides of the date line in one combined area query',async t=>{
  t.mock.method(globalThis,'fetch',async()=>feed([sample(1,179.9),sample(2,-179.4),sample(3,0)]));
  for(const bounds of [[179,58,-179,60],[179,58,181,60],[-181,58,-179,60]]){
    const {ships}=await observerAIS(bounds);
    assert.deepEqual(ships.map(v=>v.id),[1,2]);
    const url=new URL(fetch.mock.calls.at(-1).arguments[0]);
    assert.deepEqual(url.searchParams.getAll('bbox'),['58,179,60,180','58,-180,60,-179']);
  }
  assert.equal(fetch.mock.callCount(),3);
  assert.ok((await observerAIS([-90,-90,90,90])).tooWide);
  assert.equal(fetch.mock.callCount(),3);
});

test('reported dimensions and motion are distinct from estimated or missing fields',async t=>{
  t.mock.method(globalThis,'fetch',async()=>feed([
    sample(1,9,{type:52,sog:102.3,cog:360,heading:511,source:'kystverket'}),
    sample(2,9,{type:30,heading:222,source:'digitraffic'}),
    sample(3,9,{type:80,cog:88.4,source:'barentswatch'}),
    sample(4,9,{length:0,beam:0,source:'udp:test'})
  ]));
  const {ships,credits}=await observerAIS(box);
  assert.equal(credits.length,4);
  assert.ok(ships.every(v=>v.lengthEstimated&&v.beamEstimated&&v.length>0&&v.beam>0));
  assert.equal(ships[0].reportedSog,null);
  assert.equal(ships[0].reportedHeading,null);
  assert.equal(ships[0].reportedCog,null);
  assert.equal(ships[1].cog,222);
  assert.equal(ships[2].heading,88.4);
  assert.equal(vesselKind(ships[3]),'generic');
});

test('failed or empty view falls back on water, cancelled views never spawn ships',async t=>{
  t.mock.method(globalThis,'fetch',async()=>feed([]));
  const backup=await observerAIS(box,undefined,(lon,lat)=>lon>9&&lat<59);
  assert.equal(backup.reason,'empty');
  assert.ok(backup.fallback&&backup.ships.length>0);
  assert.ok(backup.ships.every(s=>s.lon>9&&s.lat<59&&!s.observed));
  assert.deepEqual(backup.credits,[]);
  fetch.mock.mockImplementation(async()=>{throw Error('offline')});
  assert.equal((await observerAIS(box)).reason,'network');
  const controller=new AbortController();
  fetch.mock.mockImplementation(async(url,{signal})=>new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const loading=observerAIS(box,controller.signal);
  controller.abort();
  await assert.rejects(loading,{name:'AbortError'});
  await assert.rejects(observerAIS(box,controller.signal),{name:'AbortError'});
  assert.equal(fetch.mock.callCount(),3);
});

test('rate-limited area does not block interaction or retry before the server allows it',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429,headers:{'Retry-After':'45'}}));
  const now=Date.now();
  const blocked=await observerAIS(box);
  assert.ok(blocked.fallback&&blocked.reason==='rate'&&blocked.retryAt>=now+45000);
  assert.ok((await observerAIS(box)).fallback);
  assert.equal(fetch.mock.callCount(),1);
});
