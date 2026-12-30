import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {project,fixedEpoch} from '../src/coordinates.js';
import {makeCoast,readTraffic,touch} from '../src/simulation.js';
import {startWest,itineraries} from '../src/western.js';
import {fallbackTraffic} from '../src/feeds.js';
import {network} from '../src/traffic-graph.js';
import {regionalLanes,prepareWestVoyages} from '../src/traffic-regional.js';
import {safeWater,safeAdvance} from '../src/traffic-water.js';
import {portNames} from '../src/ports.js';
import {quayPoint} from '../src/tatsumi.js';
import {cleanTraffic} from '../src/safety.js';

test('every packed chart assigns directed lanes or holds moving reports, including small river craft',()=>{
  for(const mode of Object.keys(itineraries)){
    const sim=startWest(ships,mode,mode==='syowa'?'icebreaker':['chaophraya','ondoKure'].includes(mode)?'pleasure':'container');
    fallbackTraffic(sim,[]);
    if(mode==='syowa'){assert.deepEqual(sim.traffic,[]);continue;}
    const lanes=regionalLanes(sim);
    assert.ok(lanes.length>=2,mode);
    const moving=sim.traffic.filter(t=>t.active&&t.speed>0);
    assert.ok(moving.length,mode+' missing moving traffic');
    for(const t of moving){
      assert.ok(t.line||t.voyage?.path?.length,mode+' unplanned motion');
      if(t.voyage)assert.ok(t.voyage.edges.every(edge=>lanes.some(l=>l.id===edge.id)),mode);
    }
    if(portNames.includes(mode)){
      assert.equal(lanes[0].to,mode);
      assert.notDeepEqual(lanes[0].points,lanes[1].points.toReversed());
    }
  }
});

function reportAt(sim,destination,id=1,index=0){
  const path=network(regionalLanes(sim)).edges[index].legs;
  const l=path.find(l=>l.len>700);
  const h=Math.atan2(l.ux,-l.uz);
  return {x:l.a.x+l.ux*220,z:l.a.z+l.uz*220,heading:h,spec:{length:48,beam:10,model:'cargo'},
    speed:4,destinationRaw:destination,active:true,observed:true,id};
}
test('destination selects a reachable approach on the same chart without moving the AIS fix',()=>{
  for(const [mode,value,terminal] of [['busan','KR PUS','Busan'],['tsugaru','JP HKD','Hakodate'],['suez','ISMAILIA','Ismailia']]){
    const sim=startWest(ships,mode,'container');
    const t=reportAt(sim,value),{x,z}=t;
    sim.traffic=[t];prepareWestVoyages(sim);
    assert.equal(t.x,x);assert.equal(t.z,z);
    assert.equal(t.voyage?.source,'ais',mode);
    assert.ok(t.voyage.destinationEn.startsWith(terminal));
    assert.ok(t.voyage.merge&&t.voyage.path.length>1);
  }
});
test('a blocked approach is held rather than dead reckoned across an island',()=>{
  const sim=startWest(ships,'busan','container');
  const t=reportAt(sim,'KRPUS');
  sim.coast={outside:()=>false,inland:()=>false,ground:p=>Math.hypot(p.x-t.x,p.z-t.z)>25};
  sim.traffic=[t];prepareWestVoyages(sim);
  assert.equal(t.speed,0);assert.equal(t.routeHeld,true);assert.equal(t.voyage,null);
});
test('Uko one-way passages and Shodoshima branch retain the correct direction and water',()=>{
  const sim=startWest(ships,'bisan','container');
  const net=network(regionalLanes(sim));
  for(const id of ['ukoEast','ukoWest','naruton-shodo','shodo-narutos','harimaw-narutos']){
    const edge=net.edges.find(e=>e.id===id);
    assert.ok(edge,id);
    if(id.startsWith('uko'))assert.equal(edge.legs.at(-1).b.z<edge.legs[0].a.z,id==='ukoEast');
    for(const l of edge.legs)for(let d=0;d<l.len;d+=100){
      const p={x:l.a.x+d*l.ux,z:l.a.z+d*l.uz,heading:Math.atan2(l.ux,-l.uz),spec:{length:135,beam:24}};
      assert.ok(safeWater(sim,p,p),id);
    }
  }
});
test('traffic uses full beam, bow, exclusion boxes and vessel-specific depth, retaining stationary aground signals',()=>{
  const sim={epoch:fixedEpoch,time:0,coast:makeCoast({bounds:[-100,-100,100,100],polygons:[],closed:[[50,-100,80,100]]})};
  const t={x:0,z:0,heading:Math.PI/2,spec:{length:90,beam:13},active:true,speed:0,navStatus:6};
  assert.ok(safeWater(sim,t,t));
  assert.equal(safeAdvance(sim,t,10),false);
  assert.equal(safeWater(sim,t,{x:0,z:95}),false);
  sim.traffic=[t];cleanTraffic(sim,touch);assert.equal(t.active,true);
  sim.coast={outside:()=>false,ground:()=>false,inland:()=>false};
  const pos=project(139.68,35.162);
  const small={...pos,heading:0,spec:{length:20,beam:5,draft:1}};
  assert.equal(safeWater(sim,small,small),true);
  // A coarse shallow grid cell does not invalidate a vessel report.
  const deep={...small,spec:{...small.spec,draft:13}};
  assert.equal(safeWater(sim,deep,small),true);
  // Preserve both sides of the draught test in a published 5 m berth.
  const published=quayPoint(540,50);
  assert.equal(safeWater(sim,small,published),true);
  assert.equal(safeWater(sim,deep,published),false);
  const aground=6;
  const snapshot={features:[{id:1,geometry:{type:'Point',coordinates:[139.68,35.162]},
    properties:{kind:'vessel',type:70,draught:12.5,cog:0,nav_status:aground,sog:6}}]};
  const [fixed]=readTraffic(snapshot,{},project(139.75,35.26),true);
  assert.equal(fixed.spec.draft,12.5);assert.equal(fixed.speed,0);assert.equal(fixed.reportedSog,6);
});
