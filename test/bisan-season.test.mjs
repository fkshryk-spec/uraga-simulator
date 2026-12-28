import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {project,unproject} from '../src/coordinates.js';
import {bisanGeometry,inLane} from '../src/bisan-geometry.js';
import {safeWater} from '../src/traffic-water.js';
import {startWest} from '../src/western.js';
import {applyCapture,fallbackTraffic} from '../src/feeds.js';
import {addFishing} from '../src/seto-fishing.js';
import {vesselLighting} from '../src/vessel-signals.js';
import {tick} from '../src/simulation.js';

const epoch=date=>Date.parse('2026-'+date+':00+09:00');
const start=(date,mode='bisan')=>startWest(ships,mode,'container','archive',0,epoch(date));
const seasonal=s=>s.traffic.filter(t=>t.seasonalBoat);
const gear=(s,kind)=>seasonal(s).filter(t=>t.gear?.kind===kind);
const leisure=s=>seasonal(s).filter(t=>!t.fishingRun);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function capture(date,fixes,mode){
  const s=start(date,mode);
  const features=fixes.map(([type,lon,lat],id)=>({
    type:'Feature',id:id+1,geometry:{type:'Point',coordinates:[lon,lat]},
    properties:{type,kind:'vessel',seen:new Date(s.epoch).toISOString()}
  }));
  applyCapture(s,{fetched:s.epoch,snapshot:{type:'FeatureCollection',features}});
  return s;
}

test('Bisan uses JST and local sunrise for its drift-net exercises, regardless of the starting port',()=>{
  for(const date of ['04-01T18:00','07-18T18:20','11-01T05:45','11-30T23:59']){
    const s=start(date);
    assert.equal(gear(s,'drift').length,2,date);
    assert.equal(seasonal(s).length,4);
  }
  for(const date of ['03-31T23:59','06-01T05:45','07-18T17:59','12-01T00:01']){
    assert.equal(gear(start(date),'drift').length,0,date);
  }
  for(const mode of ['mizushima','tamashima','okayama','uno','takamatsu','akashiKure']){
    const s=start('07-18T18:20',mode);
    assert.ok(gear(s,'drift').some(t=>t.fishingRun.fairway==='bisanNorth'),mode);
    assert.ok(s.traffic.filter(t=>t.fishingRun?.fairway==='akashi').every(t=>!t.gear));
  }
  for(const mode of ['akashi','awaji','kurushima'])assert.equal(seasonal(start('07-18T18:20',mode)).length,0);
});

test('the western exit and eastern approach have clearance for the full simulated gear span',()=>{
  const s=start('07-18T18:20');
  fallbackTraffic(s,s.traffic);
  const nets=gear(s,'drift');
  assert.equal(nets.length,2);
  const north=nets.find(t=>t.fishingRun.fairway==='bisanNorth');
  assert.ok(distance(north,bisanGeometry().byId.bisanNorth.axis.at(-1))<1500);
  for(const t of nets){
    assert.deepEqual(t.gear,{kind:'drift',bearing:0,length:600});
    assert.ok(inLane(bisanGeometry().byId[t.fishingRun.fairway],t));
    assert.equal(vesselLighting(t).special,'RW');
    for(let offset=-300;offset<=300;offset+=20){
      const p={x:t.x,z:t.z+offset};
      assert.ok(safeWater(s,t,p,2));
      assert.ok(distance(s.own,p)>=1000);
      assert.ok(s.traffic.every(o=>o===t||!o.active||distance(o,p)>=280));
    }
  }
});

test('the morning fleet is capped at eight and uses 200 m komase gear only in spring',()=>{
  for(const date of ['02-01T08:00','03-21T08:00','04-15T08:00']){
    const morning=start(date);
    assert.equal(seasonal(morning).length,8);
    assert.equal(gear(morning,'komase').length,2);
    for(const t of gear(morning,'komase')){
      assert.deepEqual(t.gear,{kind:'komase',bearing:0,length:200});
      assert.equal(t.speed,0);
    }
  }
  for(const date of ['01-31T08:00','04-16T08:00','03-21T12:00']){
    assert.equal(gear(start(date),'komase').length,0,date);
  }
  assert.equal(seasonal(start('03-21T13:00')).length,5);
  assert.equal(seasonal(start('03-21T23:00')).length,3);
});

test('AIS fixes take precedence at the far end of a net and reduce the number of added boats',()=>{
  const b1=project(134.21003,34.40650),p=unproject({...b1,z:b1.z-500});
  const s=capture('07-18T18:20',[[70,p.lon,p.lat]]);
  assert.equal(s.feed.received,1);
  assert.equal(s.feed.placed,1);
  assert.ok(!s.traffic.some(t=>t.id==='sim-fish-B1'));
  assert.equal(gear(s,'drift').length,1);
  const withReports=capture('07-18T18:20',[[30,134.12,34.43],[30,134.13,34.43]]);
  assert.equal(seasonal(withReports).length,2);
  addFishing(withReports);
  assert.equal(seasonal(withReports).length,2);
  assert.equal(withReports.traffic.filter(t=>t.observed).length,2);
});

test('summer weekend additions fill missing classes only and run as ordinary traffic',()=>{
  const merchant=[[70,134.12,34.43]];
  for(const date of ['07-18T12:00','07-19T15:59']){
    const s=capture(date,merchant),boats=leisure(s);
    assert.equal(s.feed.placed,1);
    assert.deepEqual(boats.map(t=>t.spec.model),['pleasure','fishing']);
    assert.ok(seasonal(s).length<=8);
    for(const t of boats){
      assert.ok(t.voyage&&t.speed>0&&!t.line&&!t.gear&&!t.observed);
      assert.equal(vesselLighting(t).special,'');
      assert.ok(distance(s.own,t)>=1000&&distance(s.own,t)<=15000);
    }
    const before=boats.map(t=>({...t}));
    for(let i=0;i<60;i++)tick(s);
    assert.ok(boats.every((t,i)=>t.active&&distance(t,before[i])>0));
  }
  for(const date of ['07-17T13:00','07-18T11:59','07-18T16:00','10-03T13:00']){
    assert.equal(leisure(capture(date,merchant)).length,0,date);
  }
  const covered=capture('07-18T13:00',[[37,134.12,34.43],[30,134.13,34.43]]);
  assert.equal(leisure(covered).length,0);
  assert.equal(seasonal(covered).length,4);
});
