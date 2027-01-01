import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {fixedEpoch,unproject} from '../src/coordinates.js';
import {readTraffic} from '../src/simulation.js';
import {applyCapture,fallbackTraffic} from '../src/feeds.js';
import {civilianContact,trafficFilter} from '../src/merchant-port.js';
import {observerAIS} from '../src/observer-ais.js';
import {fromTrack} from '../src/morning.js';
import {snapshot,restore} from '../src/voyage-log.js';

test('historical naval hulls and service flags cannot enter civilian exercise or backup traffic',()=>{
  const sim=startWest(ships,'miami','container');
  const pos={x:sim.own.x+4000,z:sim.own.z};
  const military=['historic132','kurofune','escort','usCarrier','usCruiser','escort190','escort133','escort150','escort161',
    'escort197','escort248','destroyer129','destroyer118a','destroyer118b'];
  const entries=[
    ...military.map(name=>({spec:{...ships[name],name:''}})),
    {spec:ships.ferry144,isMilitary:true},
    {spec:ships.ferry144,ship_type:35},
    {spec:ships.ferry144,operator:'NAVY'},
    {spec:{...ships.ferry144,appearance:'usCarrier'}},
    {spec:ships.ferry144},{spec:ships.liner1912}
  ].map((entry,i)=>({...entry,id:'test-'+i,pos,course:40,knots:7}));
  const traffic=own=>readTraffic({features:[],exerciseFleet:()=>entries},{},own);
  assert.deepEqual(traffic(sim.own).map(t=>t.spec),[ships.ferry144,ships.liner1912]);
  assert.equal(traffic({...sim.own,chartKey:'bay'}).length,entries.length);
  for(const chartKey of ['miami','bay',undefined]){
    sim.own.chartKey=chartKey;
    fallbackTraffic(sim,entries.slice(0,-2).map(t=>({...t,...pos})));
    assert.ok(sim.traffic.length>0&&sim.traffic.every(civilianContact));
    assert.ok(!sim.traffic.some(t=>t.id.startsWith('test-')));
    const features=[{properties:{kind:'vessel',type:60,name:'戦艦 131.7m級'}}];
    assert.throws(()=>applyCapture(sim,{snapshot:{features}}),/No merchant/);
    assert.equal(sim.own.chartKey,chartKey);
  }
});

test('world sailing and the viewer filter raw metadata before classification and preserve civilian names',async t=>{
  const reports=[{name:'黒船 外輪船'},{name:'戦艦 131.7m級'},{name:'ＨＩＳＴＯＲＩＣ１３２@@'},{shipType:35},
    {ship_type_name:'Battleship'},{operator:'Navy'},{appearance:'kurofune'},
    {name:'HISTORIC132 MARU'},{name:'外輪船丸'},{name:'Cruiser Queen'}];
  const features=reports.map((props,i)=>({type:'Feature',id:i+1,geometry:{type:'Point',coordinates:[9,59]},
    properties:{type:70,kind:'vessel',source:'aishub',seen:new Date().toISOString(),...props}}));
  t.mock.method(globalThis,'fetch',async()=>Response.json({type:'FeatureCollection',features}));
  const result=await observerAIS([8,58,10,60]);
  assert.equal(result.fallback,false);
  assert.deepEqual(result.ships.map(s=>s.id),[8,9,10]);
  for(const key of ['cuba','cubaLoop','havana','mariel','miami','djibouti','blackFree','sunda']){
    const allow=trafficFilter(key);
    assert.deepEqual(features.filter(f=>allow(f.properties)).map(f=>f.id),[8,9,10],key);
  }
});

test('manually requested historic fixes retain their own type and exclude military metadata',()=>{
  const own=startWest(ships,'miami','container').own;
  const {lon,lat}=unproject(own),point=[lon,lat];
  const from=props=>fromTrack({geometry:{type:'LineString',coordinates:[point,point]},
    properties:{times:[new Date(fixedEpoch-1000),new Date(fixedEpoch)],source:['aishub','aishub'],
      mmsi:21,...props}},{id:21,properties:{name:'Test'}},fixedEpoch,own);
  assert.equal(from({type:[35,70]}).properties.type,70);
  assert.equal(from({ship_type:[70,35]}),null);
  assert.equal(from({type:60,military:[false,true]}),null);
  assert.equal(from({type:70,name:['Test','黒船']}),null);
});

test('restoring a voyage screens reports, references, alerts and vessel identities without mutating the checkpoint',()=>{
  const contacts=[ships.historic132,ships.kurofune,ships.container,ships.container].map((spec,i)=>({id:i+1,spec}));
  const features=contacts.map(t=>({id:t.id,properties:{kind:'vessel',type:t.id===3?35:70}}));
  const feed={snapshot:{features},references:[contacts[1]],requestedIds:[1,2,3,4],requestCount:4,received:4,placed:3};
  for(const chartKey of ['miami','bay',undefined]){
    const state={mode:'miami',own:{chartKey,spec:ships.container},feed,traffic:[contacts[0],...contacts.slice(2)],contactAlert:{id:1}};
    const save=snapshot(state);
    restore(state,save);
    assert.deepEqual(state.traffic.map(t=>t.id),[4]);
    assert.deepEqual(state.feed.snapshot.features.map(f=>f.id),[4]);
    assert.deepEqual(state.feed.requestedIds,[4]);
    assert.deepEqual(state.feed.references,[]);
    assert.equal(state.contactAlert,null);
    assert.equal(save.state.traffic.length,3);
    assert.equal(feed.snapshot.features.length,4);
    assert.equal(feed.references.length,1);
  }
  const japanese={own:{chartKey:'bay',spec:ships.container},feed,traffic:contacts};
  restore(japanese,snapshot(japanese));
  assert.deepEqual(japanese.traffic,contacts);
  assert.equal(japanese.feed,feed);
});
