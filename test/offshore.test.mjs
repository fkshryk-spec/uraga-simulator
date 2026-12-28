import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startWest} from '../src/western.js';
import {unproject} from '../src/coordinates.js';
import {advanceFrame} from '../src/simulation.js';
import {engageFast,nearestShore,groupDeparture} from '../src/passage-ocean.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {attitude} from '../src/air-scene.js';
import ships from '../data/ships.json' with {type:'json'};
import {KNOT} from '../src/dynamics.js';

const start=(id,part=0)=>startWest(ships,id,'container','archive',part);
for(const id of ['tsushimaRun','sadoRun','izuRun','ogasawara','iwoto','minamitori','aden','redSea','blackFree']){
  test(id+' · 200 m container footprint along chart segments and alternate routes',()=>{
    const s=start(id),chart=s.west.route.chart;
    const paths=[s.west.path];
    for(const extra of [chart.alternate,chart.fromDjibouti,chart.fromMandeb])if(extra)paths.push(extra.map(p=>chart.toLocal(...p)));
    let samples=0;
    for(const path of paths)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,heading=Math.atan2(dx,-dz);
      const count=Math.ceil(Math.hypot(dx,dz)/50);
      for(let j=0;j<=count;j++){
        const sample={x:a.x+j/count*dx,z:a.z+j/count*dz,spec:ships.container,heading};
        if(s.coast.ground(sample)||s.coast.outside(sample))assert.fail(JSON.stringify([id,i,j,unproject(sample)]));
        samples++;
      }
    }
    assert.ok(samples>100);
    for(const [lon,lat] of chart.route){
      const p=unproject(chart.toLocal(lon,lat));
      assert.ok(Math.abs(p.lon-lon)+Math.abs(p.lat-lat)<1e-8);
    }
  });
}
test('Open water · replay is deterministic, a near contact cancels 1000× in the same frame',()=>{
  const s=start('minamitori',1);
  assert.ok(engageFast(s));
  const saved=snapshot(s);
  advanceFrame(s,.02,1000);
  const p=[s.own.x,s.own.z,s.time];
  restore(s,saved);
  advanceFrame(s,.02,1000);
  assert.deepEqual([s.own.x,s.own.z,s.time],p);
  s.traffic.push({...s.own,zone:{limit:false},dx:0,dz:0,speed:0,id:'exercise',active:true,x:s.own.x+4400});
  s.ocean.scan=0;
  const before=s.time;
  advanceFrame(s,.1,1000);
  assert.ok(s.time-before<.02&&!s.ocean.fast&&!s.ocean.pilot);
  assert.match(s.ocean.note[1],/Traffic/);
});
test('Open water · mainland, shoal and near island guards cannot be bypassed',()=>{
  assert.ok(!engageFast(start('minamitori')));
  const s=start('minamitori',2);
  s.shallowWarning=true;
  assert.ok(!engageFast(s));
  s.shallowWarning=false;
  assert.ok(engageFast(s));
  const end=s.west.path.at(-1);
  Object.assign(s.own,{x:end.x-9500,z:end.z+4000});
  s.feed.weather={wind:0,wave:0,from:0,visibility:50000};
  assert.ok(nearestShore(s.west.geography,s.own)<9*1852);
  advanceFrame(s,.06,1000);
  assert.equal(s.ocean.island,'minami');
  assert.equal(s.ocean.fast,false);
  assert.equal(s.ocean.note[0],'陸が見えた');
  assert.ok(s.time<.02);
});
test('IRTC · UTC group starts, both directions',()=>{
  for(const dir of [0,1])for(const speed of [10,12,14,16,18]){
    const s=startWest(ships,'aden','container','archive',dir,Date.UTC(2026,0,1),speed);
    assert.equal(s.epoch%86400000/60000,groupDeparture(dir,speed));
    assert.ok(Math.abs(s.own.speed/KNOT-speed)<.01);
    assert.equal(s.traffic.length,2);
  }
});
test('Haneda · flare, landing gear, flaps and bank change with estimated flight state',()=>{
  const a={speed:78,y:260,climb:-4,turn:0,type:'narrow'};
  const approach=attitude(a),depart=attitude({...a,climb:9,turn:.035});
  assert.ok(approach.pitch>0&&approach.gear&&approach.flaps&&!approach.roll);
  assert.ok(depart.pitch>0&&!depart.gear&&depart.roll<0);
  assert.ok(!attitude({...a,speed:140,y:1400}).flaps);
});

import {releasePassage,waitSeconds} from '../src/passage-control.js';
import {fallbackTraffic,sailConvoy} from '../src/feeds.js';
test('Suez · wait for the northbound exercise, then two moving contacts, without jumping position',()=>{
  const sim=startWest(ships,'redSea','container','archive',1,Date.UTC(2026,11,25,1,57));
  fallbackTraffic(sim,[]);
  const {x,z}=sim.own;
  advanceFrame(sim,1);
  assert.equal(sim.ocean.wait.gate,'suez');
  assert.equal(sim.own.speed,0);
  assert.equal(sim.own.x,x);assert.equal(sim.own.z,z);
  assert.ok(releasePassage(sim));
  sailConvoy(sim);sailConvoy(sim);
  assert.equal(sim.traffic.filter(t=>t.id.startsWith('convoy-')&&t.voyage&&t.active).length,2);
  assert.equal(sim.own.x,x);assert.equal(sim.own.z,z);
  advanceFrame(sim,2);
  assert.equal(sim.ended,null);
  assert.ok(sim.own.speed>0&&sim.own.speed<8.7*KNOT);
  assert.equal(waitSeconds('suez',Date.UTC(2026,11,25,2)),0);
  assert.equal(waitSeconds('suez',Date.UTC(2026,11,25,1)),3600);
});
test('Bosphorus · direction is scheduled separately from Suez',()=>{
  const sim=startWest(ships,'redSea','container','archive',2,Date.UTC(2026,11,25,5));
  Object.assign(sim.own,sim.west.path[310]);
  sim.refreshAt=0;advanceFrame(sim,2);
  assert.equal(sim.ocean.wait.gate,'bosporus');
  releasePassage(sim);
  assert.equal(sim.ocean.bosporus,'open');
  assert.equal(sim.ocean.suez,undefined);
});
