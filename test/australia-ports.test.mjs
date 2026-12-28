import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {splitAreas} from '../build-areas.mjs';
import {routePacks} from '../src/area-loader.js';
import {itineraries,startWest} from '../src/western.js';
import {sailingTime} from '../src/preset.js';
import {australiaCheck,portRule} from '../src/australia-port.js';
import {tideAt} from '../src/tide.js';
import {navigate} from '../audit-port-passages.mjs';

test('Australian imagery, tide tables, coastline and aids stay inside each lazy pack',()=>{
  const {initial,packs}=splitAreas();
  for(const id of ['darwin','cairns']){
    assert.deepEqual(routePacks(id),[id]);
    assert.deepEqual(Object.keys(initial.world[id]),['bounds']);
    const data=packs[id]['world.'+id];
    assert.match(data.ortho,/^data:image\/webp;base64,UklGR/);
    assert.equal(data.waterLevels.id,id);
    assert.equal(data.marks.length,25);
    assert.ok(data.equipment.cranes.length&&data.equipment.tanks.length&&data.buildings.length);
    assert.ok(data.elevation.h.length);
    assert.throws(()=>startWest(ships,id,'escort'),RangeError);
    assert.equal(startWest(ships,id,'ropax').freeSailing,true);
  }
});

test('Darwin departure uses ACST and the waterline follows the 7.39 m predicted change',()=>{
  const {waterLevels:station}=itineraries.darwin.chart;
  const at=sailingTime('darwin',13);
  assert.equal(new Date(at).toISOString(),'2026-12-25T03:30:00.000Z');
  const a=tideAt(at-60000,station),b=tideAt(at+405*60000,station);
  assert.ok(Math.abs(b.offset-a.offset-7.39)<1e-6);
  assert.match(australiaCheck('darwin',ships.container,at,false).message,/0\.45 m LAT/);
  assert.equal(tideAt(at,{lon:151.2,lat:-33.99}),null);
});

test('Darwin PN013 uses over 35 m and the minimum UKC table uses over 25 m',()=>{
  const [lon,lat]=itineraries.darwin.chart.route[0];
  const at=length=>portRule('darwin',{lon,lat},{length});
  assert.equal(at(25).ukc,null);
  assert.equal(at(35).ukc,2);
  assert.equal(at(35).speed,null);
  assert.equal(at(35.1).speed,16);
  assert.equal(portRule('sydney',{lon,lat},ships.container),null);
});

test('Cairns applies C15, 30 m from piers and the design-depth check independently',()=>{
  const chart=itineraries.cairns.chart;
  const rule=([lon,lat],draft)=>portRule('cairns',{lon,lat},ships.ropax,draft,chart);
  assert.equal(rule(chart.route[1],3).speed,null);
  assert.equal(rule(chart.route[1],3.2).speed,12);
  assert.equal(rule([145.855,-16.85],3.2).speed,null);
  assert.equal(rule(chart.route[8],3.2).speed,8);
  assert.equal(rule(chart.wharfEdges[0][0],.8).speed,6);
  const time=sailingTime('cairns',10);
  assert.equal(australiaCheck('cairns',ships.container,time,false).blocked,true);
  assert.equal(australiaCheck('cairns',ships.ropax,time,false).blocked,false);
  assert.match(australiaCheck('cairns',ships.container,time+7*86400000,false).message,/未判定/);
});

for(const [id,ship,zones] of [['darwin','container',['A 16','B 12','C 12']],['cairns','ropax',['approach 12','inlet 8']]]){
  test(id+' arrival and departure with normal helm, model traffic and changing speed limits',()=>{
    for(const part of [0,2]){
      const seen=new Set();
      const r=navigate(id,part,sim=>seen.add(sim.west.portRule.zone+' '+sim.west.speedLimit),ship);
      assert.ok(r.distance<=160);
      assert.deepEqual([...seen],part?zones.slice().reverse():zones);
    }
  });
}
