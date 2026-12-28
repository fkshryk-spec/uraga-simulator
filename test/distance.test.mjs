import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import geometry from '../data/coast.json' with {type:'json'};
import {METRES_PER_NM,METRES_PER_YARD,KNOT,yards,nauticalMiles} from '../src/units.js';
import {formatDistance,distancePreference,distanceUnit,distanceScale,useDistanceFor,setDistancePreference} from '../src/distance.js';
import {bridgeContact,contactBearing,contactRange,contactMotion,timeToCPA,turnRate} from '../src/bridge-readout.js';
import {selectContact} from '../src/traffic-labels.js';
import {orders} from '../src/orders.js';
import {merchantGear,rudderRange} from '../src/dynamics.js';
import {START_CLEARANCE_YD,makeCoast,startSim,setWater,tick} from '../src/simulation.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {WATCH_RANGE} from '../src/giveway.js';

const near=(actual,expected,epsilon=1e-10)=>assert.ok(Math.abs(actual-expected)<epsilon,actual+' != '+expected);
test.afterEach(()=>{useDistanceFor(ships.container);setDistancePreference('auto');});
test('international units and nautical distance conversions, before display rounding',()=>{
  assert.equal(METRES_PER_NM,1852);
  assert.equal(METRES_PER_YARD,.9144);
  assert.equal(KNOT,1852/3600);
  near(yards(METRES_PER_NM),2025.3718285214347);
  near(nauticalMiles(1000*METRES_PER_YARD),.49373650107991357);
  near(yards(12*KNOT*60),405.07436570428695);
  near(yards(10*METRES_PER_NM),20253.71828521435);
  assert.equal(START_CLEARANCE_YD*METRES_PER_YARD,914.4);
  assert.equal(WATCH_RANGE,914.4);
  assert.equal(formatDistance(2000*METRES_PER_YARD),'0.99 NM');
  assert.equal(formatDistance(1760*METRES_PER_YARD),'0.87 NM');
});
test('maritime defaults, changeover at one tenth NM and manual override',()=>{
  for(const s of Object.values(ships).filter(merchantGear)){
    useDistanceFor(s);
    assert.equal(distanceUnit(),'nm');
    assert.equal(rudderRange(s),35);
    for(const side of ['ahead','astern']){
      assert.deepEqual(orders(s)[side].slice(0,4).map(a=>a.en),['Dead slow','Slow','Half','Full']);
    }
  }
  assert.equal(formatDistance(185.199),'185 m');
  assert.equal(formatDistance(185.2),'0.10 NM');
  assert.equal(formatDistance(1852),'1.00 NM');
  for(const value of [null,undefined,NaN,Infinity])assert.equal(formatDistance(value),'—');
  useDistanceFor(ships.escort);
  assert.equal(formatDistance(1852),'2,025 yd');
  setDistancePreference('m');useDistanceFor(ships.container);
  assert.equal(formatDistance(1852),'1,852 m');
  assert.equal(setDistancePreference('mile'),false);
  assert.equal(distancePreference(),'m');
  setDistancePreference('nm');useDistanceFor(ships.escort);
  assert.equal(formatDistance(1852),'1.00 NM');
});
test('chart scale never exceeds the offered span and represents its label',()=>{
  for(const unit of ['nm','m','yd']){
    setDistancePreference(unit);
    for(const max of [10,52,185.19,185.2,370.4,914.4,1852,25814,400000]){
      const {metres,label}=distanceScale(max);
      assert.ok(metres<=max&&metres>0);
      const [n,u]=label.replaceAll(',','').split(' ');
      near(metres,Number(n)*{NM:1852,m:1,yd:.9144}[u]);
    }
  }
});
test('saved unit survives reload, blocked storage still allows in-memory selection',async()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const store=new Map();
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
    for(const saved of [null,'mile','nm','yd','m','auto']){
      store.set('uraga.distance.v1',saved);
      const view=await import('../src/distance.js?pref='+saved);
      assert.equal(view.distancePreference(),!saved||saved==='mile'?'nm':saved);
      for(const ship of Object.values(ships)){
        view.useDistanceFor(ship);
        if(saved!=='auto')assert.equal(view.distanceUnit(),['yd','m'].includes(saved)?saved:'nm');
      }
    }
    assert.ok(setDistancePreference('yd'));
    const reloaded=await import('../src/distance.js?reload');
    assert.equal(reloaded.distancePreference(),'yd');
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked');}});
    const blocked=await import('../src/distance.js?blocked');
    assert.equal(blocked.distancePreference(),'nm');
    assert.equal(blocked.setDistancePreference('m'),false);
    assert.equal(blocked.formatDistance(1234),'1,234 m');
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
});
test('ROT is signed by direction, TCPA uses minutes and seconds, CPA remains in metres',()=>{
  assert.equal(turnRate(Math.PI/180/60),'S 1.0°/min');
  assert.equal(turnRate(-Math.PI/180/30),'P 2.0°/min');
  assert.equal(turnRate(0),'0.0°/min');
  assert.equal(timeToCPA(null),'—');assert.equal(timeToCPA(3599.6),'60:00');
  const ship=(id,x,z)=>({id,x,z,active:true,dx:0,dz:0});
  const sim={own:{x:0,z:0},groundSpeed:5,cog:0,traffic:[ship('a',20,45),ship('b',100,-300),ship('c',30,-600)]};
  const choice=bridgeContact(sim);
  assert.equal(choice.ship.id,'b');
  near(choice.prediction.distance,100);near(choice.prediction.seconds,60);
  sim.contactAlert={id:'c'};assert.equal(bridgeContact(sim).ship.id,'c');
  selectContact(sim,'a');assert.equal(bridgeContact(sim).prediction.state,'opening');
  sim.traffic[0].active=false;assert.equal(bridgeContact(sim),undefined);
});
test('target bearings cross north in both directions, in degrees relative to the bow',()=>{
  const own={x:0,z:0,heading:10*Math.PI/180};
  assert.deepEqual(contactBearing(own,{x:0,z:-1}),{truth:'000°T',relative:'左 10°'});
  own.heading=350*Math.PI/180;
  assert.deepEqual(contactBearing(own,{x:0,z:-1}),{truth:'000°T',relative:'右 10°'});
  assert.deepEqual(contactBearing(own,{x:-1,z:-1},true),{truth:'315°T',relative:'P 35°'});
  assert.deepEqual(contactBearing(own,own),{truth:'—',relative:'—'});
  assert.deepEqual(contactMotion({heading:-Math.PI/2,speed:10*KNOT,giveWayFactor:.6}),{course:'270°',speed:'6.0 kt'});
  assert.equal(contactMotion({heading:0,line:true,speed:10*KNOT,wait:1}).speed,'0.0 kt');
});
test('auto follows visible traffic while pinning survives panning without changing the simulation',()=>{
  const ships=[{id:1,x:0,z:-300},{id:2,x:-20,z:-500}];
  const sim={own:{x:0,z:0},traffic:ships,contactAlert:{id:1}};
  assert.equal(bridgeContact(sim,[ships[1]]).ship,ships[1]);
  assert.equal(bridgeContact(sim,[]),undefined);
  selectContact(sim,2);
  assert.equal(bridgeContact(sim,[ships[0]]).ship,ships[1]);
  selectContact(sim,null);
  assert.equal(bridgeContact(sim,ships).ship,ships[0]);
  assert.equal(ships[0].id,1);
});
test('contact range shows both NM and metres at close range',()=>{
  const unit=distancePreference();
  try{
    setDistancePreference('nm');
    assert.equal(contactRange(926),'0.50 NM / 926 m');
    assert.equal(contactRange(3704),'2.00 NM');
    assert.equal(contactRange(undefined),'—');
  }finally{setDistancePreference(unit);}
});
test('through-water and ground speed use SI, switching units cannot move a vessel or change the advisory',()=>{
  const sim=startSim(ships,{features:[]},makeCoast(geometry),'cargo');
  setWater(sim,0,()=>({vx:0,vz:-2*KNOT}));
  near(sim.own.speed,12*KNOT);near(sim.groundSpeed,14*KNOT);
  const page=snapshot(sim);
  assert.equal(Object.hasOwn(page.state,'sog'),false);
  const outcomes=[];
  for(const unit of ['nm','yd','m']){
    restore(sim,page);setDistancePreference(unit);tick(sim);
    near(sim.sog,14,.0001);
    outcomes.push([sim.own.x,sim.own.z,sim.own.heading,sim.groundSpeed,sim.over]);
  }
  assert.deepEqual(outcomes[0],outcomes[1]);
  assert.deepEqual(outcomes[0],outcomes[2]);
  assert.equal(sim.over,false);
});
