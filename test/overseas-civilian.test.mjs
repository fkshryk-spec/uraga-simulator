import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {regions,sailingRegions} from '../src/world.js';
import {itineraries,startWest} from '../src/western.js';
import {trafficFilter} from '../src/merchant-port.js';
import {readTraffic} from '../src/simulation.js';
import {boundsAt,fetchAIS} from '../src/ais.js';
import {applyCapture,fallbackTraffic} from '../src/feeds.js';
import {project} from '../src/coordinates.js';
import {cubaNotice,restrictSelect} from '../src/passage-rules.js';
import {launchShips} from '../src/launch.js';

test('Cuba launch and bridge show the same notice and only civilian options; returning restores domestic choices',()=>{
  const options=['container','ferry144','liner1912','escort','escort197','escort248','escort161','usCarrier','escort190','historic132'].map(value=>({value,dataset:{},textContent:value}));
  const select={options,value:'escort'};
  for(const id of ['havana','mariel','cubaLoop']){
    const notice=cubaNotice(id);
    assert.equal(notice.ships,'このキューバ航路に軍艦は入れません。民間船と巡視船が対象です。');
    assert.match(notice.cargo,/許可・適用除外.*貨物.*180日間.*荷役目的で米国/);
    assert.match(cubaNotice(id,true).cargo,/180 days/);
    const offered=launchShips(options,true,id);
    assert.deepEqual(offered.map(o=>o.value),['container','ferry144','liner1912']);
    restrictSelect(select,id,false);
    assert.deepEqual(options.filter(o=>!o.hidden),offered);
    assert.equal(select.value,'container');
  }
  assert.equal(cubaNotice('miami'),null);
  restrictSelect(select,'tsugaru',false);
  assert.ok(options.every(o=>!o.hidden&&!o.disabled));
});

test('Every overseas chart excludes military reports while domestic exercises retain them',()=>{
  for(const id of sailingRegions){
    const chartKey=itineraries[id].chart.key??regions[id].pack??id;
    const allow=trafficFilter(chartKey);
    if(regions[id].domestic){assert.equal(allow,null,id);continue;}
    assert.ok(allow({type:70}),id);
    for(const report of [{type:35},{ship_type:'35'},{type:70,aisType:35},{type:70,name:'USS TEST'},
      {type:70,military:true},{type:70,isMilitary:true},{type:60,operator:'Navy'}]){
      assert.equal(allow(report),false,id);
    }
  }
  assert.equal(trafficFilter(undefined),null);
});

test('Foreign AIS capture, replay, manual targets and fallback all apply the civilian rule',async t=>{
  const sim=startWest(ships,'miami','container');
  const [s,w,n,e]=boundsAt(sim.own);
  const lon=(w+e)/2,lat=(s+n)/2;
  const features=[{type:35},{type:70,military:true},{type:70,name:'USS TEST'},{type:52}].map((props,i)=>({
    type:'Feature',id:i+1,geometry:{type:'Point',coordinates:[lon,lat]},
    properties:{kind:'vessel',source:'aishub',seen:new Date().toISOString(),...props}
  }));
  const snapshot={type:'FeatureCollection',features};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>snapshot}));
  const record=await fetchAIS(sim.own);
  assert.deepEqual(record.snapshot.features.map(f=>f.id),[4]);
  const own={...project(lon,lat),chartKey:'miami'},refs=[];
  readTraffic(snapshot,{},own,true,refs);
  assert.deepEqual(refs.map(t=>t.id),[4]);
  applyCapture(sim,{...record,snapshot,requestedIds:[1,2,3,4]});
  assert.deepEqual(sim.feed.requestedIds,[4]);
  assert.ok(sim.traffic.every(v=>v.id===4));
  assert.throws(()=>applyCapture(sim,{...record,snapshot:{features:features.slice(0,3)}}),/No merchant/);
  const pos={x:sim.own.x+4500,z:sim.own.z};
  const exerciseFleet=()=>['escort','usCarrier','historic132','kurofune','ferry144'].map(id=>({
    id,name:id,pos,spec:ships[id],course:90,knots:8
  }));
  assert.deepEqual(readTraffic({features:[],exerciseFleet},{},sim.own).map(t=>t.id),['ferry144']);
  fallbackTraffic(sim,[{...pos,id:'excluded',spec:ships.escort}]);
  assert.ok(!sim.traffic.some(t=>t.id==='excluded'));
  features.pop();
  await assert.rejects(fetchAIS(sim.own),/No recent vessel reports/);
});
