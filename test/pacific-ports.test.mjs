import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {splitAreas} from '../build-areas.mjs';
import {routePacks} from '../src/area-loader.js';
import {itineraries,startWest} from '../src/western.js';
import {project,unproject} from '../src/coordinates.js';
import {entryEstimate} from '../src/harbour-space.js';
import {excluded} from '../src/passage-rules.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {advanceFrame,dist} from '../src/simulation.js';

const ports={
  portmoresby:{ship:'container',wharf:'Motukea',area:[147.13,-9.48]},
  honiara:{ship:'ropax',wharf:'Point Cruz',area:[159.96,-9.39],pilot:[159+58/60,-9-25/60]},
  suva:{ship:'container',wharf:'Kings Wharf',area:[178.405,-18.15],pilot:[178+23.31/60,-18-11.34/60]}
};

test('南太平洋の画像・起伏・建物・埠頭・灯火は各港の遅延読込データに含まれる',()=>{
  const {initial,packs}=splitAreas();
  for(const [id,{wharf,area}] of Object.entries(ports)){
    assert.deepEqual(routePacks(id),[id]);
    assert.deepEqual(Object.keys(initial.world[id]),['bounds']);
    const [w,s,e,n]=initial.world[id].bounds;
    assert.ok(Math.abs((w+e)/2-area[0])<1e-6&&Math.abs((s+n)/2-area[1])<1e-6,id);
    const inside=({lon,lat})=>lon>=w&&lon<=e&&lat>=s&&lat<=n;
    const chart=packs[id]['world.'+id],{equipment,elevation,credits}=chart;
    assert.match(chart.ortho,/^data:image\/webp;base64,UklGR/);
    assert.match(credits.ortho,/EOX.*CC BY/);
    assert.match(credits.coast,/OpenStreetMap.*ODbL/);
    for(const key of ['channelSource','portSource','equipmentSource','aidsSource'])
      assert.match(credits[key],/^https:\/\//,id+' '+key);
    assert.equal(elevation.h.length,elevation.lon.length*elevation.lat.length);
    assert.ok(elevation.h.some(h=>h>10)&&elevation.h.every(Number.isFinite),id);
    assert.ok(chart.polygons.length&&chart.buildings.length&&chart.wharfEdges.length,id);
    assert.ok(chart.ports.some(p=>p.en.includes(wharf)&&inside(p)),id);
    assert.ok(equipment.cranes.some(c=>c.terminal.includes(wharf)),id);
    assert.ok(equipment.tanks.length&&[...equipment.cranes,...equipment.tanks,...equipment.silos]
      .every(p=>inside(p)&&p.osmWay&&p.estimated),id);
    assert.ok(chart.marks.length&&chart.marks.every(m=>inside(m)&&m.source&&m.light.period>0&&
      m.light.intervals.length&&m.light.intervals.every(([a,b])=>0<=a&&a<b&&b<=m.light.period)),id);
  }
});

// Sweep the vessel hull along every leg, including the join from the pilot
// station. Clear endpoints alone do not rule out crossing a narrow quay.
function checkPath(sim){
  const path=sim.west.path;
  assert.ok(path.length>=2);
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],heading=Math.atan2(b.x-a.x,a.z-b.z);
    const steps=Math.ceil(dist(a,b)/20);
    assert.ok(steps>0);
    for(let j=0;j<=steps;j++){
      const p={x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps,heading,spec:sim.own.spec};
      assert.ok(!sim.coast.outside(p)&&!sim.coast.ground(p),sim.mode+' leg '+i+' sample '+j);
    }
  }
}
for(const [id,{ship,pilot}] of Object.entries(ports)){
  test(id+' · civilian entry, departure and in-chart pilot handover',()=>{
    const chart=itineraries[id].chart,station=rulesFor(id).fields.boarding;
    for(const model of ['escort','escort133','usCarrier','historic132']){
      assert.ok(excluded(id,model));
      assert.throws(()=>startWest(ships,id,model),RangeError);
    }
    assert.equal(excluded(id,ship),'');
    assert.equal(entryEstimate(id,ships[ship],chart).blocked,false);
    for(const [lon,lat] of chart.route){
      const back=unproject(project(lon,lat));
      assert.ok(Math.hypot(back.lon-lon,back.lat-lat)<1e-7);
    }
    const inbound=startWest(ships,id,ship),outbound=startWest(ships,id,ship,'archive',2);
    assert.ok(inbound.freeSailing&&outbound.freeSailing);
    const original=structuredClone(inbound.west.path);
    checkPath(inbound);
    assert.equal(applyPilotBoarding(outbound,2,station),null);
    assert.deepEqual(outbound.west.path,original.slice().reverse());
    checkPath(outbound);
    assert.equal(station.verified,!!pilot);
    const result=applyPilotBoarding(inbound,0,station);
    if(pilot){
      assert.equal(result,inbound.pilotStation);
      assert.deepEqual([result.lon,result.lat],pilot);
      const start=project(...pilot);
      assert.equal(dist(inbound.own,start),0);
      assert.deepEqual(inbound.west.path[0],start);
      assert.deepEqual(inbound.west.path.slice(1),original.slice(1-inbound.west.path.length));
      checkPath(inbound);
    }else{
      assert.equal(result,null);
      assert.deepEqual(inbound.west.path,original);
    }
    advanceFrame(inbound,2,1);
    assert.equal(inbound.ended,null);
    assert.ok(dist(inbound.own,inbound.west.path[0])>0);
  });
}

test('ホニアラの回頭水域の水深で13 m喫水の船を止め、フェリーは出航できる',()=>{
  const fit=spec=>entryEstimate('honiara',spec,itineraries.honiara.chart);
  const heavy=fit(ships.container);
  assert.equal(heavy.space.depth,11);
  assert.ok(heavy.blocked);
  assert.match(heavy.message,/推定.*喫水13 m.*水深11 m/);
  assert.ok(!fit(ships.ropax).blocked&&!fit(ships.ferry144).blocked);
});
