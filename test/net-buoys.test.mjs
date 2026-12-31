import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {fixedEpoch,project} from '../src/coordinates.js';
import {fetchAIS} from '../src/ais.js';
import {applyCapture} from '../src/feeds.js';
import {getCurrent} from '../src/current.js';
import {advanceFrame,makeCoast,startSim,readTraffic} from '../src/simulation.js';
import {shipReport} from '../src/observer-ais.js';
import {netBuoyReport,splitNetReports} from '../src/ais-net.js';
import {nearestNetBuoy,placeNetBuoys,netBuoyDisplay,drawNetBuoys} from '../src/net-buoys.js';

const newSim=()=>startSim(ships,{features:[]},makeCoast(coast),'cargo');
const report=(id,name,coordinates=[139.781,35.218],extra={})=>({
  type:'Feature',id,geometry:{type:'Point',coordinates},
  properties:{kind:'vessel',source:'AISHub',seen:new Date().toISOString(),name,sog:0,...extra}
});
const mock=(t,features)=>t.mock.method(globalThis,'fetch',async()=>({
  ok:true,json:async()=>({type:'FeatureCollection',features})
}));

test('AIS gear classification needs a complete mark name and rejects conflicting ship data',()=>{
  for(const name of ['HSD NET','ＨＳＤ－ＮＥＴ ７＠＠','fish net buoy 8','AIS_NET_BUOY','魚網ブイ','漁網浮標','渔网浮标09'])
    assert.ok(netBuoyReport(report(1,name).properties),name);
  for(const name of ['NET','SUNNET','HSD','NET TENDER','HSD NET CARRIER','FISHING BOAT','MY HSD NET'])
    assert.equal(netBuoyReport(report(1,name).properties),false,name);
  for(const extra of [{kind:'aid'},{length:12},{beam:5},{sog:7},{shipType:70},{type:35},{type:'passenger'}])
    assert.equal(netBuoyReport(report(1,'HSD NET',undefined,extra).properties),false);
});

test('departure snapshot separates gear before ship placement, drops identities, stale fixes and duplicate points',async t=>{
  const s=newSim(),marker=report(11,'HSD NET 15',undefined,{destination:'TEST',type:30,mmsi:11});
  const old={seen:new Date(Date.now()-45*60000).toISOString()};
  mock(t,[marker,report(12,'Net buoy 16'),report(13,'HSD NET 17',[139.80,35.22],old),
    report(14,'HSD NET 18',[130,30]),report(15,'Ship',[139.71,35.33],{length:115,type:70})]);
  const record=await fetchAIS(s.own);
  assert.deepEqual(record.netPositions,[{lon:139.781,lat:35.218}]);
  assert.deepEqual(record.snapshot.features.map(f=>f.id),[15]);
  assert.doesNotMatch(JSON.stringify(record),/HSD NET|Net buoy|TEST|mmsi/);
  applyCapture(s,{...record,epoch:fixedEpoch,water:getCurrent});
  assert.deepEqual(s.feed.netBuoys,[project(139.781,35.218)]);
  assert.deepEqual(s.traffic.map(p=>p.id),[15]);
  assert.equal(s.feed.placed,1);
  assert.equal(s.feed.references.length,0);
  assert.equal(nearestNetBuoy(s).gap,0);
  assert.equal(shipReport(marker,[[35,139,36,140]],Date.now()),undefined);
  assert.equal(readTraffic({features:[marker]},ships,project(139.7,35.3),true).length,0);
});

test('buoy-only feed, replay and passage through the point neither stop nor redirect the own ship',async t=>{
  const s=newSim(),control=newSim(),feature=report(19,'HSD NET');
  mock(t,[feature]);
  const record={...await fetchAIS(s.own),epoch:fixedEpoch,water:getCurrent};
  applyCapture(s,record);
  applyCapture(control,{...record,netPositions:[]});
  assert.equal(s.feed.received,0);
  assert.equal(s.traffic.length,0);
  for(let i=0;i<30;i++){advanceFrame(s,.5);advanceFrame(control,.5);}
  assert.ok(s.time>0&&!s.ended);
  assert.equal(s.own.z,control.own.z);
  assert.equal(s.own.heading,control.own.heading);
  assert.equal(s.own.speed,control.own.speed);
  assert.deepEqual(s.feed.netBuoys,[project(139.781,35.218)]);
  const replay=splitNetReports({features:[feature]},[19,22]);
  assert.deepEqual(replay.requestedIds,[22]);
  assert.equal(replay.snapshot.features.length,0);
  assert.deepEqual(placeNetBuoys({west:{route:{chart:{toLocal:(lon,lat)=>({x:lon,z:lat})}}}},replay.netPositions),[{x:139.781,z:35.218}]);
});

test('warning follows bow and beam, and disappears beyond the simulated hull margin',()=>{
  const s={own:{x:0,z:0,heading:0,spec:{length:200,beam:32}},feed:{netBuoys:[{x:0,z:-160}]}};
  assert.ok(nearestNetBuoy(s).gap<60);
  s.own.heading=Math.PI/2;
  assert.equal(nearestNetBuoy(s),undefined);
  s.feed.netBuoys[0].z=-75;
  assert.ok(nearestNetBuoy(s).gap<59);
  s.feed.netBuoys=[];
  assert.equal(nearestNetBuoy(s),undefined);
});

test('black sphere batch and chart depend only on anonymous points and do not persist into a new voyage',()=>{
  const scene=new T.Scene(),draw=netBuoyDisplay(T,scene);
  const s={feed:{netBuoys:[{x:40,z:30},{x:500,z:70}]},time:0};
  draw(s);
  const mesh=scene.getObjectByName('net-buoys');
  assert.equal(mesh.geometry.type,'SphereGeometry');
  assert.equal(mesh.count,2);
  assert.equal(mesh.material.color.getHex(),0x0c0d10);
  assert.equal(mesh.geometry.parameters.radius,.42);
  const labels=[],arcs=[],noop=()=>{};
  const ctx={save:noop,restore:noop,setLineDash:noop,beginPath:noop,arc:(...a)=>arcs.push(a),fill:noop,stroke:noop};
  const f={w:200,h:200,full:true,x:p=>p.x,y:p=>p.z,colors:{ink:'#111'}};
  for(const en of [false,true])drawNetBuoys(ctx,s,{...f,en},(x,y,text)=>labels.push(text));
  assert.deepEqual(labels,['魚網ブイ','Fishing net buoy']);
  assert.equal(arcs.length,2);
  draw({feed:{},time:0});
  assert.equal(mesh.visible,false);
});
