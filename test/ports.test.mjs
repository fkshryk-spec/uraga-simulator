import {voyageProjection} from '../src/offshore.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {itineraries,startWest} from '../src/western.js';
import {portNames} from '../src/ports.js';
import {sailingRegions,regions} from '../src/world.js';
import {tick} from '../src/simulation.js';
import {atGoal} from '../src/passage.js';
import {availableSpace} from '../src/limits.js';
import {project,unproject} from '../src/coordinates.js';
import {excluded,operatingDraft} from '../src/passage-rules.js';
import {boundsAt} from '../src/ais.js';
import {routePacks} from '../src/area-loader.js';

test('civilian and size restrictions and dormant concept model',()=>{
  assert.equal(ships.escort190.selectable,false);
  for(const id of sailingRegions){
    assert.ok(itineraries[id]);
    for(const ship of ['escort','usCarrier','historic132','escort190','kurofune'])
      assert.equal(!!excluded(id,ship),!regions[id].domestic||!!regions[id].civilOnly,id+' '+ship);
    if(id==='syowa'){
      assert.equal(excluded(id,'icebreaker'),'');
      for(const ship of ['container','pleasure'])assert.match(excluded(id,ship),/砕氷船専用/);
      continue;
    }
    assert.equal(excluded(id,'container'),'');
    assert.equal(!!excluded(id,'pleasure'),!!regions[id].commercial,id);
  }
  assert.equal(operatingDraft('panama','container'),12);
  assert.match(excluded('panama','container364'),/全長/);
  assert.equal(excluded('bosporus','container364'),'');
  assert.equal(excluded('miyako','vlcc'),'');
  assert.equal(excluded('kaohsiung','vlcc'),'');
});
test('chart projections cover all waterway profiles including southern latitudes',()=>{
  for(const id of sailingRegions){
    const {chart}=itineraries[id];
    for(const [x,y] of chart.route){
      const {lon,lat}=unproject((regions[id].long?voyageProjection(id).local:project)(x,y));
      assert.ok(Math.hypot(lon-x,lat-y)<1e-7,id);
    }
  }
});
test('free-sailing ports use local AIS, reversible clear entrances and no finish screen',()=>{
  assert.equal(portNames.length,63);
  for(const id of portNames){
    const a=startWest(ships,id,'container'),b=startWest(ships,id,'container','archive',2);
    const [w,s,e,n]=itineraries[id].chart.bounds;
    assert.deepEqual(boundsAt(a.own),[s,w,n,e]);
    const chart=itineraries[id].chart;
    const out=chart.fairways?chart.opposite.map(p=>project(...p)):a.west.path.slice().reverse();
    assert.deepEqual(out,b.west.path);
    for(const sim of [a,b]){
      assert.ok(sim.freeSailing&&!sim.coast.ground(sim.own),id);
      assert.ok(sim.west.path.every(p=>!sim.coast.outside(p)),id);
      Object.assign(sim.own,sim.west.path.at(-1));
      sim.west.arrived=true;
      assert.equal(atGoal(sim),false);
    }
  }
});
test('US and European ports have separate lazy charts, merchant limits and local coverage',()=>{
  const ids=['newyork','losangeles','longbeach','houston','neworleans','seattle','sanfrancisco','miami',
    'rotterdam','hamburg','antwerp','lehavre','felixstowe','genoa','barcelona','piraeus'];
  assert.deepEqual(portNames.slice(0,16),ids);
  for(const id of ids){
    assert.deepEqual(routePacks(id),[id]);
    const {chart}=itineraries[id];
    assert.ok(chart.polygons.length&&chart.buildings.length&&chart.elevation.h.length,id);
    for(const key of ['container','tanker','ropax'])assert.equal(excluded(id,key),'');
    for(const key of ['pleasure','escort','historic132'])assert.match(excluded(id,key),/商船/);
    for(const key of ['container364','vlcc','liner1912'])assert.equal(excluded(id,key),'');
    const [w,s,e,n]=chart.bounds;
    for(const lon of [w,e])for(const lat of [s,n]){
      const q=unproject(project(lon,lat));
      assert.ok(Math.hypot(q.lon-lon,q.lat-lat)<1e-7,id);
    }
    const sim=startWest(ships,id,'container','archive',1);
    assert.deepEqual(boundsAt(sim.own),[s,w,n,e]);
    assert.ok(sim.freeSailing&&!sim.ended);
    assert.doesNotThrow(()=>new Intl.DateTimeFormat('en',{timeZone:regions[id].tz}));
  }
  assert.notDeepEqual(boundsAt(startWest(ships,'losangeles').own),boundsAt(startWest(ships,'longbeach').own));
});
test('hatched areas share the exact edges used by the warning and interruption',()=>{
  for(const id of ['singapore','shenzhen']){
    const sim=startWest(ships,id);
    const {bounds,closed}=sim.coast;
    const [l,t,r,b]=closed[0];
    Object.assign(sim.own,{x:(l+r)/2,z:(t+b)/2});
    assert.ok(availableSpace(sim.own,bounds,closed)<0);
    tick(sim);assert.equal(sim.ended,'blocked');
    const sea=startWest(ships,id);
    sea.own.x=bounds[0]-1;
    tick(sea);assert.equal(sea.ended,'edge');
  }
});
