import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import aids from '../data/ryukyu-aids.json' with {type:'json'};
import {chartLight} from '../src/light-chart.js';
import {signalAt} from '../src/mark-signals.js';
import {nearbyQuays} from '../src/quay-edges.js';
import {nearbyPorts} from '../src/harbour-directory.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {setPilot} from '../src/passage-ocean.js';
import {ikiPorts} from '../src/iki-ports.js';
import {releaseLines,updateLines,landingAt} from '../src/coastal-berth.js';
test('Amami · seven area-specific port cards, explicit light gaps and reef data',()=>{
  assert.equal(aids.harbours.length,7);assert.equal(aids.marks.length,22);
  assert.equal(aids.coral.length,163);assert.equal(aids.shoals.length,2);
  for(const p of aids.harbours){
    assert.ok(nearbyPorts(p,1,aids.harbours).some(r=>r.p===p));
    assert.ok(!nearbyPorts(p,1).some(r=>r.p===p));
    assert.ok(p.sources.length>1&&p.sources.every(s=>new URL(s[1]).protocol.startsWith('http')));
  }
  for(const m of aids.marks){
    assert.ok(Number.isFinite(m.lat+m.lon));
    if(m.unverifiedLight)assert.equal(chartLight(m),'灯質未確認');
  }
});
test('Nishinoomote north light · paired red flashes on a solid non-berthing breakwater',()=>{
  const s=startWest(ships,'ryukyu',undefined,'archive',216),chart=s.west.route.chart;
  const m=chart.marks.find(p=>p.name==='西之表港沖防波堤北灯台');
  assert.equal(chartLight(m),'Fl(2) R 6s');
  assert.deepEqual([.2,1,1.7,4,6.2].map(t=>signalAt(m.light,t,0)),['red',null,'red',null,'red']);
  const {x,z}=chart.toLocal(m.lon,m.lat);
  assert.ok(s.coast.inland(x,z)); // The foundation overlaps the breakwater.
  Object.assign(s.own,{x:x-30,z:z+50});
  assert.ok(!nearbyQuays(s,120).length);
  assert.ok([...s.coast.nearbyEdges(s.own,120)].some(e=>e.fixtureRing));
});
const start=part=>startWest(ships,'ikiTsushima',undefined,'archive',part);
test('Ashibe historic course · both legs clear all modelled capes, breakwaters and piers',()=>{
  const s=start(144),spec=s.own.spec;
  assert.equal(spec,ships.ropax);
  const {main,route}=s.west;
  assert.ok(route.chart.viaAshibe);
  for(let i=1;i<main.length;i++){
    const a=main[i-1],b=main[i],u=b.x-a.x,v=b.z-a.z,heading=Math.atan2(u,-v);
    const n=Math.ceil(Math.hypot(u,v)/6);
    for(let j=0;j<=n;j++){
      const q={x:a.x+u*j/n,z:a.z+v*j/n,spec,heading};
      if(s.coast.ground(q)||s.coast.outside(q))assert.fail('leg '+i+' at '+j);
    }
  }
});
test('Ashibe · hand over both approaches to manual, keep Gonoura as a separate itinerary',()=>{
  for(const k of [145,146]){
    const s=start(k);
    assert.equal(!!s.west.toIzuhara,k===146);
    assert.ok(!s.coast.ground(s.own));
    setPilot(s,true);
    for(let i=0;i<950&&s.ocean.pilot;i++)advanceFrame(s,.05,20);
    assert.ok(!s.ocean.pilot&&!s.ended);
    const p=s.west.path.at(-1);assert.ok(Math.hypot(p.x-s.own.x,p.z-s.own.z)<=1551);
  }
  assert.equal(start(0).own.spec,ships.cargoFerry121);
  assert.ok(!start(1).west.route.chart.viaAshibe);
});
test('Ashibe · secure 79 m ferry and shift to Izuhara without moving the ship',()=>{
  const s=start(145),b=s.own,local=s.west.route.chart.toLocal;
  const a=local(...ikiPorts.ashibe.a),c=local(...ikiPorts.ashibe.b);
  const heading=Math.atan2(c.x-a.x,a.z-c.z),r=b.spec.beam/2+2;
  const x=(a.x+c.x)/2-Math.cos(heading)*r,z=(a.z+c.z)/2-Math.sin(heading)*r;
  Object.assign(b,{x,z,heading,speed:0,throttle:0});
  assert.ok(!s.coast.ground(b));s.groundSpeed=0;s.berthFace=landingAt(s);
  updateLines(s);s.time+=2;updateLines(s);
  assert.equal(s.mooring?.edge.key,'ashibe');
  releaseLines(s);assert.ok(s.west.toIzuhara);
  assert.equal(b.x,x);assert.equal(b.z,z);
});
