import test from 'node:test';
import assert from 'node:assert/strict';
import {islandStream} from '../src/seto-streams.js';
import {nearbyStream} from '../src/nearby-streams.js';
import {fixedEpoch,project} from '../src/coordinates.js';
import {startWest,westCoast} from '../src/western.js';
import {westernLanes} from '../src/traffic-west.js';
import {fallbackTraffic} from '../src/feeds.js';
import ships from '../data/ships.json' with {type:'json'};

test('island currents distinguish phase, direction, reversals and unavailable dates',()=>{
  for(const [x,y,lag,n,s,up,down] of [[132.555,33.97167,-55,49,219,1.5,1.6],[132.56667,33.96667,-90,35,210,1.1,1]]){
    const seen=new Set();
    for(let h=0;h<24;h++){
      const t=fixedEpoch+h*3600000,c=islandStream(x,y,t),v=nearbyStream('釣島水道',t-lag*60000).v;
      assert.ok(!c.forecast&&!c.turnForecast&&c.turnIn===null);
      assert.ok(Math.abs(c.bearing-(v<0?s:n))<1e-6);
      assert.ok(Math.abs(c.knots-Math.abs(v)*(v<0?down:up))<1e-5);
      seen.add(c.flow);
    }
    assert.equal(seen.size,2);
    assert.equal(islandStream(x,y,Date.UTC(2027,5,1)),null);
  }
  assert.equal(islandStream(132.996,34.12,fixedEpoch),null);
  assert.equal(islandStream(132.52833,33.98667,fixedEpoch).model,'SMOC proxy');
  assert.equal(islandStream(132.29833,33.73833,fixedEpoch).model,'Hayasui proxy');
});

test('simulated island branches stay off the coastal mask in both directions',()=>{
  const index=westCoast().index;
  for(const sign of ['N','S']){
    const lanes=westernLanes(fixedEpoch,sign,0).filter(t=>/island|futagami|kudako|heya/i.test(t.id));
    assert.equal(lanes.length,12);
    for(const lane of lanes){
      const path=lane.points.map(p=>project(...p));
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,count=Math.ceil(Math.hypot(dx,dz)/20);
        for(let j=0;j<=count;j++){
          const p={x:a.x+dx*j/count,z:a.z+dz*j/count,heading:Math.atan2(dx,-dz),spec:{length:200,beam:32}};
          assert.ok(!index.outside(p)&&!index.ground(p),lane.id);
        }
      }
    }
  }
});

test('both sides have local water and moving counter-traffic in the offline simulator',()=>{
  for(const lon of [132.555,132.57084]){
    let opposite=false;
    for(const hour of [0,6,12,18]){
      const t=fixedEpoch+hour*3600000,sim=startWest(ships,'kureKanmon','coastal499','archive',0,t);
      const p=project(lon,lon===132.555?33.96875:33.968);
      Object.assign(sim.own,p,{heading:232*Math.PI/180});
      const water=sim.west.water(t,p.x,p.z);
      assert.ok(water.speed>0&&sim.west.local.model==='SMOC proxy');
      fallbackTraffic(sim,[]);
      const near=sim.traffic.filter(b=>b.active&&b.speed>0&&Math.hypot(b.x-p.x,b.z-p.z)<3000);
      assert.ok(near.length);
      opposite||=near.some(b=>Math.cos(b.heading-sim.own.heading)<-.707);
    }
    assert.ok(opposite,String(lon));
  }
});

test('through traffic departs on the Iyo leg before the long approach from Aki',()=>{
  const sim=startWest(ships,'akashiKure','coastal499','archive',3);
  fallbackTraffic(sim,sim.traffic);
  const incoming=sim.traffic.filter(t=>t.active&&t.voyage?.edges[0].id==='sue-matsue'&&
    t.voyage.edges.some(e=>e.to==='islandNE'));
  assert.ok(incoming.length);
  for(const t of incoming){
    assert.ok(Math.hypot(t.x-sim.own.x,t.z-sim.own.z)>25000);
    assert.ok(t.exercise&&t.speed>0);
  }
});
