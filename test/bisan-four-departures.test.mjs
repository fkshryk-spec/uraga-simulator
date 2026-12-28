import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createDepartureFeeds,applyTraining} from '../src/feeds.js';
import {exerciseCounts} from '../src/traffic-calendar.js';
import {startWest} from '../src/western.js';
import {STEP,START_CLEARANCE_YD,tick} from '../src/simulation.js';
import {METRES_PER_YARD} from '../src/units.js';

// Deterministic exercise fleet across the whole scenario, excluding own ship.
// Fishing includes both the operating boats and those in transit.
const departures=[
  ['03-23T08:15',{total:71,pleasure:0,fishing:18,working:8,angling:0},['komase','komase']],
  ['07-18T13:30',{total:73,pleasure:10,fishing:14,working:5,angling:9},[]],
  ['07-18T20:30',{total:63,pleasure:0,fishing:4,working:4,angling:0},['drift','drift']],
  ['12-18T01:30',{total:27,pleasure:0,fishing:3,working:3,angling:0},[]]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const radius=t=>Math.hypot(t.spec.length,t.spec.beam)/2;
// Shortest range from own centre to a contact centre or its N-S chart span.
const range=(own,t)=>Math.hypot(own.x-t.x,Math.max(0,Math.abs(own.z-t.z)-(t.gear?.length??0)/2));

function checkFleet(sim,expected,gear){
  const active=sim.traffic.filter(t=>t.active);
  const fishing=active.filter(t=>t.spec.model==='fishing');
  const counts={
    total:active.length,
    pleasure:active.filter(t=>t.spec.model==='pleasure').length,
    fishing:fishing.length,
    working:fishing.filter(t=>t.fishingRun).length,
    angling:fishing.filter(t=>!t.fishingRun&&t.name.startsWith('遊漁船')).length
  };
  assert.deepEqual(counts,expected);
  assert.deepEqual(exerciseCounts(sim.traffic),counts);
  assert.deepEqual(active.filter(t=>t.gear).map(t=>t.gear.kind),gear);
  return counts;
}

for(const [date,expected,gear] of departures){
  test('Bisan simulated departure 2026-'+date+' JST and first minute under way',async t=>{
    const at=Date.parse('2026-'+date+':00+09:00');
    const sim=startWest(ships,'bisan','container','archive',0,at);
    const begin=createDepartureFeeds();
    const trip=begin(sim.own,'morning',{at,ids:[],simulated:true},'fair',at);
    const reserve=sim.traffic;
    sim.traffic=[];
    const record=await trip.record;
    assert.equal(record.simulated,true);
    applyTraining(sim,record,reserve);
    sim.feed.weather=await trip.weather;
    assert.equal(sim.epoch,at);
    assert.equal(sim.feed.received,0);
    const initial=checkFleet(sim,expected,gear);

    const start={...sim.own},next=sim.west.path[1];
    const fleet=new Map(),underway=new Map();
    let nearest=Infinity;
    for(const b of sim.traffic){
      if(!b.active)continue;
      const d=range(start,b);
      assert.ok(d>START_CLEARANCE_YD*METRES_PER_YARD,b.id);
      if(b.fishingRun)assert.ok(d>=1000,b.id);
      if(b.gear)assert.equal(b.gear.bearing,0);
      if(!b.fishingRun&&['pleasure','fishing'].includes(b.spec.model)){
        assert.ok(b.voyage&&b.speed>0&&!b.gear,b.id);
        underway.set(b,{x:b.x,z:b.z});
      }
      nearest=Math.min(nearest,d);
      fleet.set(b.id,{x:b.x,z:b.z,speed:b.speed,clearance:radius(start)+radius(b),step:-1});
    }
    assert.equal(fleet.size,initial.total);
    let minimum=nearest;
    for(let i=0;i<60/STEP;i++){
      tick(sim);
      assert.equal(sim.ended,null);
      let active=0;
      for(const b of sim.traffic){
        if(!b.active)continue;
        active++;
        const prev=fleet.get(b.id);
        assert.ok(prev&&prev.step===i-1,b.id);
        assert.ok(distance(prev,b)<=STEP*Math.max(prev.speed,b.speed)+1e-6,b.id);
        prev.x=b.x;prev.z=b.z;prev.speed=b.speed;prev.step=i;
        const d=range(sim.own,b);
        assert.ok(d>prev.clearance,b.id);
        minimum=Math.min(minimum,d);
      }
      assert.equal(active,fleet.size);
    }
    assert.ok(Math.abs(sim.time-60)<1e-6);
    assert.ok(distance(start,next)-distance(sim.own,next)>start.spec.length);
    for(const [boat,origin] of underway)assert.ok(distance(boat,origin)>0,boat.id);
    checkFleet(sim,expected,gear);
    t.diagnostic(JSON.stringify(initial)+' nearest centre or net at start '+nearest.toFixed(1)+
      ' m, minimum '+minimum.toFixed(1)+' m, own displacement '+distance(start,sim.own).toFixed(1)+' m');
  });
}
