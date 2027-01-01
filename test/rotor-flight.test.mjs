import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parked,flightLimits,openWater,harbourCeiling,order,stepFlight,preparation,patrolDeck,civilianPrep,decks,americanDeck} from '../src/rotor-flight.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {excluded,hiddenShip} from '../src/passage-rules.js';
import {regions,sailingRegions} from '../src/world.js';
import {KNOT} from '../src/units.js';

const conditions={range:5500,wind:3,from:0,heading:0,vx:0,vz:-5,roll:0,pitch:0,wave:1,day:1,visibility:9000};
const clear=flightLimits(conditions);

test('Both carrier variants and LHA select common helicopter displays while PLH keeps its own',()=>{
  assert.deepEqual(decks.carrier337,[-22,20.015,85]);
  assert.ok(!americanDeck('jplh150'));
  for(const key of ['carrier337','usCarrier','lha257']){
    assert.ok(americanDeck(key));
    assert.ok(!patrolDeck(key));
    for(const type of ['MH-60R','MH-60S']){
      const q=parked(),lim=flightLimits({...conditions,platform:key});
      assert.ok(order(q,lim,'orbit','deck',type));
      stepFlight(q,lim,1870);
      assert.equal(q.variant,type);
      assert.equal(q.phase,'orbit');
    }
  }
});

test('Overseas exception is limited to registered coast guard vessels, not the naval OPV',()=>{
  const keys=Object.keys(ships).filter(k=>ships[k].patrol);
  assert.equal(keys.length,17);
  for(const mode of sailingRegions.filter(id=>!regions[id].domestic)){
    for(const key of keys){
      assert.equal(!!excluded(mode,key),mode==='syowa',mode+' '+key);
      assert.equal(hiddenShip(mode,key),mode==='syowa');
    }
    for(const key of ['usCarrier','carrier337','lha257','opv90','escort150','historic263'])assert.ok(excluded(mode,key),key);
  }
  assert.deepEqual(keys.filter(patrolDeck),['jplh150','jplh140']);
  assert.deepEqual(decks.usCarrier,[-22,20.015,85]);
  assert.deepEqual(decks.lha257,[-7.5,20,90]);
});

test('Patrol helicopter checks full 12 NM plus circuit against loaded coast, missing data and the chart edge',()=>{
  const s=startWest(ships,'aden','jplh150');
  const range=openWater(s,true);
  assert.ok(range>=12*1852+1550);
  const lim=flightLimits({...conditions,range,overseas:true});
  assert.ok(lim.canLaunch);
  assert.equal(openWater(s,false),0);
  assert.equal(openWater({...s,west:{...s.west,geography:null}},true),0);
  assert.equal(openWater({...s,west:{...s.west,geography:{...s.west.geography,polygons:[]}}},true),0);
  assert.equal(openWater({...s,own:{...s.own,spec:ships.opv90}},true),0);
  assert.ok(openWater({...s,own:{...s.own,x:s.coast.bounds[0]+21000}},true)<12*1852);
  assert.equal(openWater(startWest(ships,'auckland','jplh140'),true),0);
  const q=parked();
  assert.ok(order(q,lim,'orbit','deck'));
  stepFlight(q,lim,1870);
  assert.equal(q.phase,'orbit');
  const shore=flightLimits({...conditions,range:12*1852,overseas:true});
  assert.ok(!shore.canLaunch&&!shore.canLand);
  stepFlight(q,shore,1);
  assert.ok(q.suspended&&q.phase==='park');
});

test('Civilian readiness reaches simulated VHF stage and never launches',()=>{
  assert.ok(civilianPrep(ships.container));
  for(const id of ['opv90','usCarrier','jplh140','historic132','kurofune','pleasure'])assert.ok(!civilianPrep(ships[id]),id);
  const q=parked();
  assert.ok(order(q,clear,'orbit','civil'));
  for(const [dt,stage] of [[0,'clean'],[600,'loose'],[600,'fire'],[300,'weather'],[180,'radio'],[120,'done'],[3600,'done']]){
    stepFlight(q,clear,dt);
    assert.equal(preparation(q).stage,stage);
    assert.equal(q.y,0);
  }
  assert.ok(order(q,clear,'orbit'));
  assert.equal(q.phase,'park');
});

test('Hangar or deck preparation uses 60 or 30 simulated minutes, including at high time scales',()=>{
  for(const [source,duration] of [['hangar',3600],['deck',1800]]){
    const q=parked();
    assert.equal(preparation(q),null);
    assert.ok(order(q,clear,'orbit',source));
    stepFlight(q,clear,0);
    assert.equal(preparation(q).remaining,duration);
    if(source==='hangar'){
      assert.equal(preparation(q).stage,'tow');
      stepFlight(q,clear,1800);
    }
    assert.deepEqual(preparation(q),{stage:'unfold',remaining:1800});
    stepFlight(q,clear,1200);
    assert.deepEqual(preparation(q),{stage:'check',remaining:600});
    stepFlight(q,clear,300);
    assert.deepEqual(preparation(q),{stage:'align',remaining:300});
    stepFlight(q,clear,299);
    assert.equal(q.phase,'prepare');assert.equal(q.y,0);
    stepFlight(q,clear,1);
    assert.equal(q.phase,'rise');assert.equal(q.t,0);
  }
});

test('Launch checks repeat at readiness, cancellation and coastal approach discard the timer',()=>{
  const q=parked(),wind=flightLimits({...conditions,wind:21});
  order(q,clear,'orbit');
  stepFlight(q,wind,3800);
  assert.deepEqual(preparation(q),{stage:'ready',remaining:0});
  assert.equal(q.y,0);
  assert.ok(order(q,wind,'orbit'));
  assert.equal(q.phase,'park');
  order(q,clear,'orbit','deck');
  stepFlight(q,clear,1750);
  stepFlight(q,flightLimits({...conditions,range:10}),50);
  assert.equal(q.phase,'park');assert.ok(q.suspended);
  order(q,clear,'orbit');
  stepFlight(q,wind,3601);stepFlight(q,clear,2);
  assert.equal(q.phase,'rise');assert.ok(q.y>0);
});

test('missing shore, piers, mooring and anchoring prevent a launch',()=>{
  const sim={mode:'north',own:{x:0,z:0}};
  assert.equal(openWater(sim),0);
  sim.coast={bounds:[-6000,-6000,6000,6000],nearbyEdges:()=>[{x:-45,z:1100,u:12,v:1100}]};
  assert.equal(openWater(sim),1100);
  assert.equal(openWater({...sim,mode:'yoshikura'}),0);
  assert.equal(openWater({...sim,west:{}}),0);
  for(const field of ['mooring','berthFace','anchor','tender','ended']){
    assert.equal(openWater({...sim,[field]:{}}),0);
  }
  assert.equal(order(parked(),flightLimits({...conditions,range:openWater(sim)}),'cruise'),false);
});

test('display gates handle relative wind direction, motion, fog and a coastline approach',()=>{
  assert.equal(clear.speed,8);
  for(const [value,block] of [[{roll:.1},'motion'],[{pitch:.04},'motion'],[{wave:3},'motion'],[{wind:20},'wind'],[{wind:13,from:180},'wind'],[{visibility:700},'fog'],[{range:2100},'coast']]){
    assert.equal(flightLimits({...conditions,...value}).block,block);
  }
  const q=parked();
  assert.ok(order(q,clear,'orbit'));
  stepFlight(q,clear,3600);
  stepFlight(q,clear,60);
  assert.equal(q.knots,80);
  stepFlight(q,{...clear,range:3000,ceiling:60},10);
  assert.ok(q.returning);assert.equal(q.y,60);
  stepFlight(q,{...clear,range:1600,block:'coast'},1);
  assert.equal(q.phase,'park');assert.ok(q.suspended);
});

test('Escort approach stays to port after dark, PLH retains alternate courses',()=>{
  for(const platform of ['escort','escort133','escort161','escort197','escort248','escort190']){
    const lim=flightLimits({...conditions,platform,day:0,visibility:2200}),q=parked();
    assert.equal(lim.aft,false);
    assert.ok(order(q,lim,'orbit','deck'));
    stepFlight(q,lim,1860);
    assert.ok(order(q,lim,'orbit'));
    let final=false;
    for(let i=0;i<200&&q.phase!=='hover';i++){
      stepFlight(q,lim,1);
      if(q.phase==='final'){final=true;assert.ok(q.x<0);}
    }
    assert.ok(final&&q.phase==='hover'&&!q.aft);
  }
  assert.equal(flightLimits({...conditions,platform:'jplh150',day:0}).aft,true);
});

test('day, night and reduced visibility follow different finals; touchdown waits for the deck',()=>{
  for(const [task,weather,expected,aft] of [['orbit',{},80,false],['search',{day:0},35,true],['cruise',{visibility:2000},115,true]]){
    const q=parked(),lim=flightLimits({...conditions,...weather});
    assert.ok(order(q,lim,task));
    stepFlight(q,lim,3600);
    stepFlight(q,lim,20);assert.ok(q.x<0);
    stepFlight(q,lim,60);assert.equal(q.knots,expected);assert.ok(Math.abs(q.y-91.44)<.01);
    assert.ok(order(q,lim,task));
    const seen=new Set();
    for(let i=0;i<200&&q.phase!=='hover';i++){stepFlight(q,lim,1);seen.add(q.phase);}
    assert.ok(seen.has('final'));assert.equal(q.aft,aft);assert.equal(q.phase,'hover');
    stepFlight(q,{...lim,block:'wind'},20);assert.equal(q.phase,'hover');
    stepFlight(q,lim,19);assert.equal(q.phase,'stow');
    stepFlight(q,lim,7);assert.equal(q.phase,'park');assert.equal(q.y,0);
  }
});

test('The scenery cap covers the nearby circuit without changing offshore speed or allowing a port launch',()=>{
  const height=harbourCeiling({x:100,z:-4550});
  assert.equal(height,60);
  const limited=flightLimits({...conditions,sceneryHeight:height}),q=parked();
  assert.equal(order(q,limited,'orbit'),true);
  stepFlight(q,limited,3600);
  stepFlight(q,limited,100);
  assert.equal(q.knots,80);
  assert.equal(q.y,60);
  assert.equal(flightLimits({...conditions,sceneryHeight:height,range:2200}).block,'coast');
  assert.equal(harbourCeiling({x:50,z:7500}),clear.ceiling);
});

test('Game wind sectors are symmetric and use the measured relative velocity',()=>{
  for(const [bearing,cap] of [[0,25],[10,25],[10.01,15],[20,15],[20.01,10],[45,10],[45.01,5],[90,5],[90.01,0],[180,0]]){
    for(const sign of [-1,1]){
      const w={...conditions,vz:0,from:(360+sign*bearing)%360,wind:(cap||1)*KNOT};
      const a=flightLimits(w),b=flightLimits({...w,wind:w.wind+.01});
      assert.equal(a.limitKt,cap);
      assert.equal(a.canLaunch,cap>0);assert.equal(a.canLand,cap>0);
      assert.equal(b.block,'wind');assert.equal(order(parked(),b,'orbit'),false);
    }
  }
  const right=flightLimits({...conditions,from:0,heading:Math.PI/2,vx:3,vz:0});
  assert.ok(Math.abs(right.bearing+45)<1e-8);
  assert.equal(right.suggested,355);
  assert.equal(flightLimits({...conditions,wind:0}).suggested,null);
  assert.equal(flightLimits({...conditions,from:NaN}).canLaunch,false);
  assert.equal(flightLimits({...conditions,platform:'escort133'}).limitKt,22.5);
});

test('No flight on berth approach or departure, including an active circuit',()=>{
  const coast={bounds:[-5500,-5500,5500,5500],nearbyEdges:()=>[]};
  const sim={mode:'north',own:{x:0,z:0},coast};
  assert.equal(openWater(sim),5500);
  for(const change of [{automatic:{mode:'berth'}},{departure:{}},{ghostRaft:{}}]){
    const s={...sim,...change};
    const limits=flightLimits({...conditions,range:openWater(s)});
    assert.equal(limits.block,'coast');assert.equal(limits.suggested,null);
    assert.ok(!limits.canLand&&!limits.canLaunch);
  }
  const q=parked();
  order(q,clear,'orbit');stepFlight(q,clear,3660);assert.equal(q.phase,'orbit');
  stepFlight(q,flightLimits({...conditions,range:2399}),0);
  assert.ok(q.suspended&&q.phase==='park'&&q.y===0);
});
