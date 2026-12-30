import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {dockingStarts} from '../src/docking-starts.js';
import {dockingOrder,setDocking} from '../src/docking-drive.js';
import {station,treatyArea,stationConditions,antarcticLaw} from '../src/antarctic-info.js';
import {voyageProjection} from '../src/offshore.js';
import {unproject} from '../src/coordinates.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {fit} from '../src/harbor-plots.js';

test('Syowa · treaty badge tracks actual latitude and the base projects to its reference point',()=>{
  const v=voyageProjection('syowa');
  for(const lat of [-59.99,-60.01,station.lat]){
    const p=unproject(v.local(station.lon,lat));
    assert.ok(Math.abs(p.lon-station.lon)<1e-8&&Math.abs(p.lat-lat)<1e-8);
    assert.equal(treatyArea(p.lat),lat< -60);
  }
  assert.ok(!treatyArea(-60)&&!treatyArea(NaN)&&!treatyArea(-91));
});
test('Syowa · dated forecast, saved estimate and missing values remain distinct',()=>{
  const weatherNow={temperature:-2,windSpeed:4,windDirection:287,date:'2026-12-15T01:30:00Z'};
  assert.match(stationConditions({weatherNow})[0][0],/保存予報・推定.*01:30 UTC/);
  assert.match(stationConditions({weatherNow,weatherSource:'forecast'})[0][0],/^予報　/);
  assert.match(stationConditions()[0][1],/推定/);
  assert.match(stationConditions()[1][1],/欠測/);
  assert.equal(antarcticLaw.length,4);
  for(const row of [...antarcticLaw,...stationConditions()])assert.equal(new URL(row[3]).protocol,'https:');
});
test('Near-field building matches preserve width, aspect ratio and height limits',()=>{
  assert.equal(fit(26,14,8,0),'PortLoft');
  assert.equal(fit(36,25,35,0),'PortTower');
  assert.equal(fit(97,48,16,.75),'SpanHall');
  assert.equal(fit(97,12,16,.75),null);
  assert.equal(fit(36,25,43,0),null);
});
for(const {mode,part,side} of dockingStarts){
  test(mode+' · alongside start, transverse jets, fenders and lines in the full simulation',()=>{
    for(const id of ['ferry144','ferry199','roro','cable']){
      const sim=startWest(ships,mode,id,'archive',part);
      const orig=sim.own.heading;
      sim.driftOff=true;sim.traffic=[];
      assert.ok(!sim.coast.ground(sim.own));
      assert.equal(sim.own.speed,0);
      assert.ok(setDocking(sim,true));
      assert.ok(dockingOrder(sim,{bow:.65*side,stern:.65*side}));
      for(let i=0;i<550&&!sim.ended&&!sim.mooring;i++)advanceFrame(sim,.2,1);
      assert.equal(sim.ended,null);
      assert.equal(sim.mooring?.side,side,id);
      assert.ok(sim.berthFace.gap>=0&&sim.berthFace.gap<1);
      assert.ok(Math.abs(orig-sim.own.heading)<1e-6);
      assert.ok(!sim.coast.ground(sim.own));
      assert.ok(dockingOrder(sim,{bow:-side,stern:-side}));
      assert.ok(!sim.mooring);
    }
  });
}
test('Sendai · independent azimuth, pod thrust and bow jet bring the 224 m ferry alongside',()=>{
  const sim=startWest(ships,'sendai','ferry224','archive',131);
  sim.driftOff=true;sim.traffic=[];
  assert.ok(setDocking(sim,true));
  dockingOrder(sim,{podAngle:-90});
  for(let i=0;i<55;i++)advanceFrame(sim,.2,1);
  dockingOrder(sim,{pod:.75,bow:.8});
  for(let i=0;i<251;i++)advanceFrame(sim,.2,1);
  dockingOrder(sim,{pod:0,bow:0});
  for(let i=0;i<150;i++)advanceFrame(sim,.2,1);
  assert.equal(sim.ended,null);
  assert.equal(sim.mooring?.side,1);
});
