import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {floridaCurrent} from '../src/cuba-current.js';
import {fixedEpoch,unproject} from '../src/coordinates.js';
import {KNOT} from '../src/units.js';
import {readTraffic,setWater,tick} from '../src/simulation.js';
import {merchantReport} from '../src/merchant-port.js';
import {startWest} from '../src/western.js';
import {boundsAt} from '../src/ais.js';
import {createDepartureFeeds,applyCapture,fallbackTraffic} from '../src/feeds.js';
import {chartGoal,chartLanes} from '../src/traffic-charts.js';
import {safeWater} from '../src/traffic-water.js';
import {network} from '../src/traffic-graph.js';

test('Florida Current bends from ENE to north, changes SOG/COG and fades at the four harbours',()=>{
  const flow=(lon,lat)=>floridaCurrent({lon,lat},fixedEpoch);
  const crossing=flow(-82.3,23.6),north=flow(-79.88,25.6);
  assert.equal(crossing.speed,KNOT);
  assert.equal(crossing.direction,67.5);
  assert.equal(north.speed,2.5*KNOT);
  assert.equal(north.direction,0);
  const mid=flow(-80.75,24.45);
  assert.ok(mid.vx>0&&mid.vz<0&&mid.direction>35&&mid.direction<50);
  for(const point of [[-82.34,23.14],[-82.75,23.01],[-80.14,25.77],[-80.12,26.09]])
    assert.equal(flow(...point).speed,0);
  for(const deg of [0,180]){
    const own={heading:deg*Math.PI/180,speed:12*KNOT};
    const sim={own,time:0};
    setWater(sim,fixedEpoch,()=>crossing);
    assert.ok(deg===0?sim.cog>0&&sim.cog<5&&sim.sog>12:sim.cog<180&&sim.cog>175&&sim.sog<12);
    assert.equal(own.speed,12*KNOT);
  }
});

test('Cuba screening admits only positively identified civilian classes, with no prototype or armed craft',()=>{
  for(const type of [30,37,52,60,70,80])assert.ok(merchantReport({type},true));
  for(const report of [{type:35},{type:0},{type:39},{type:90},{type:80,ship_type:35},
    {type:70,name:'USCGC DEMO'},{type:60,operator:'Armada'},{type:70,is_military:true}])
    assert.equal(merchantReport(report,true),false);
  const models=['cargo','tanker','escort','patrol','carrier'];
  const testShips={...ships,prototype:{spawn:{lon:0,lat:0}}};
  const contacts=readTraffic({features:[],exerciseFleet:()=>models.map((model,id)=>({
    id,spec:{model,length:110,beam:20},pos:{x:5000,z:id*1200},knots:10,course:90
  }))},testShips,{x:0,z:0,chartKey:'cuba'});
  assert.deepEqual(contacts.map(t=>t.spec.model),['cargo','tanker']);
});

test('Both crossings use distinct reciprocal civilian lanes for departure and return',()=>{
  for(const [mode,back,code,backCode] of [['havana','miami','CU HAV','US MIA'],['mariel','everglades','CU MAR','US PEF']]){
    for(const part of [0,2]){
      const sim=startWest(ships,mode,'container','archive',part);
      const lanes=chartLanes(sim);
      assert.equal(chartGoal(lanes,code),mode);
      assert.equal(chartGoal(lanes,backCode),back);
      assert.notDeepEqual(lanes[0].points,lanes[1].points.toReversed());
      fallbackTraffic(sim,[{x:0,z:0,spec:{model:'escort'}}]);
      const moving=sim.traffic.filter(t=>t.active&&t.speed);
      assert.deepEqual(new Set(moving.map(t=>t.voyage?.id)),new Set([mode,back]));
      const xy=moving.map(t=>[t.x,t.z]);
      for(let i=0;i<300;i++)tick(sim);
      assert.equal(sim.ended,null);
      for(const [i,t] of moving.entries()){
        assert.ok(t.active&&t.exercise&&['cargo','tanker'].includes(t.spec.model));
        assert.ok(safeWater(sim,t,t));
        assert.ok(Math.hypot(t.x-xy[i][0],t.z-xy[i][1])>10);
      }
    }
  }
});

test('Florida AIS snapshot is fetched once, filtered at capture and replay, with no automatic traffic refresh',async t=>{
  const sim=startWest(ships,'havana','container'),other=startWest(ships,'mariel','container','archive',2);
  assert.equal(sim.own.chartKey,'cuba');
  assert.equal(boundsAt(sim.own),boundsAt(other.own));
  const leg=network(chartLanes(sim)).edges[0].legs.find(l=>l.len>15000);
  const {lon,lat}=unproject({x:leg.a.x+leg.ux*8000,z:leg.a.z+leg.uz*8000});
  const cog=(Math.atan2(leg.ux,-leg.uz)*180/Math.PI+360)%360;
  const features=[70,35,0].map((type,i)=>({type:'Feature',id:1+i,
    geometry:{type:'Point',coordinates:[lon,lat]},properties:{kind:'vessel',source:'aishub',type,
      length:105,beam:17,name:'TEST',seen:new Date().toISOString(),cog,sog:10,destination:'LA HABANA'}}));
  let calls=0;
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(opts.cache,'no-store');assert.ok(url.includes('vessels?bbox='));
    calls++;return {ok:true,json:async()=>({type:'FeatureCollection',features})};
  });
  const depart=createDepartureFeeds();
  const record=await depart(sim.own,'capture',{},'fair',Date.now()).record;
  assert.deepEqual(record.snapshot.features.map(f=>f.id),[1]);
  applyCapture(sim,record);
  assert.ok(sim.feed.real&&sim.traffic.length===1);
  assert.equal(sim.feed.requestTrace,undefined);
  assert.equal(sim.traffic[0].voyage.id,'havana');
  assert.equal(sim.traffic[0].voyage.source,'ais');
  assert.equal((await depart(other.own,'capture',{},'fair',Date.now()).record).snapshot,record.snapshot);
  assert.equal(calls,1);
  assert.throws(()=>applyCapture(sim,{...record,snapshot:{features:features.slice(1)}}),/No merchant/);
});
