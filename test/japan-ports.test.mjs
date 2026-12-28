import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {routePacks} from '../src/area-loader.js';
import {boundsAt} from '../src/ais.js';
import {project} from '../src/coordinates.js';
import {commandHelm,commandSpeed,indicated,orders} from '../src/orders.js';
import {excluded} from '../src/passage-rules.js';
import {portStart} from '../src/ports.js';
import {sourceLedger} from '../src/ship-sources.js';
import {advanceFrame,dist,RAD} from '../src/simulation.js';
import {itineraries,startWest,westInfo} from '../src/western.js';
import {regions} from '../src/world.js';

const ports=['aomori','hakodate','niigata','maizuru','maizuruEast','sendai','oarai'];

// Check the entire oriented hull at intervals of at most ten metres,
// including both approach and departure headings at every bend.
function checkTrack(sim){
  const {coast,own:{spec},west:{path}}=sim;
  let metres=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],length=dist(a,b),steps=Math.ceil(length/10);
    assert.ok(length>0,sim.mode);
    const heading=Math.atan2(b.x-a.x,a.z-b.z);
    for(let j=0;j<=steps;j++){
      const p={x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps,heading,spec};
      if(coast.outside(p)||coast.ground(p))assert.fail(sim.mode+' segment '+i+' at '+j+'/'+steps);
    }
    metres+=length;
  }
  return metres;
}

test('six home harbours have local AIS bounds, sourced scenery and clear 200 m tracks',()=>{
  for(const mode of ports){
    const sim=startWest(ships,mode,'container');
    const {chart}=itineraries[mode],[w,s,e,n]=chart.bounds;
    assert.ok(regions[mode].domestic&&sim.freeSailing,mode);
    assert.deepEqual(routePacks(mode),[mode==='maizuruEast'?'maizuru':mode]);
    assert.deepEqual(boundsAt(sim.own),[s,w,n,e],mode);
    assert.ok(chart.buildings.length&&chart.elevation.h.length&&chart.polygons.length,mode);
    assert.ok(chart.marks.some(m=>m.light?.period>0),mode);
    assert.match(chart.credits.channelSource,/^https:\/\//);
    assert.match(chart.credits.route,/推定/);
    assert.ok(checkTrack(sim)>10000,mode);
  }
});

test('both passenger ferries have matching specifications, engine orders and credits',()=>{
  for(const [id,length,beam,service] of [['ferry144',144,23,20],['ferry224',224.5,26,30.5]]){
    const s=ships[id],source=sourceLedger.vessels[id];
    assert.deepEqual([s.appearance,s.model,s.length,s.beam,s.serviceKnots],[id,'passenger',length,beam,service]);
    assert.ok(orders(s).ahead.some(o=>o.v===service));
    assert.equal(source.name[0],s.name);
    assert.match(source.note[0],/推定/);
    assert.ok(source.refs.some(r=>r.url?.startsWith('https://')));
    if(s.draftEstimate)assert.match(source.note[0],/喫水/);
    else assert.ok(s.draftSource&&source.refs.some(r=>r.url===s.draftSource));
  }
});

for(const [mode,part,helm] of [['aomori',15,-10],['hakodate',16,10]]){
  test(mode+' ferries leave the quay from rest and take the helm in the turning basin',()=>{
    for(const id of ['ferry144','ferry224']){
      const sim=startWest(ships,mode,id,'archive',part);
      const {own,west:{path,route:{chart:{berth}}}}=sim;
      const origin=project(berth.lon,berth.lat);
      assert.ok(dist(own,origin)<1&&!sim.coast.ground(own));
      assert.equal(indicated(own),0);
      assert.equal(own.speed,0);
      assert.ok(westInfo(sim,ja=>ja).cue.includes(berth.name));
      assert.deepEqual(path, startWest(ships,mode,id,'archive',2).west.path);
      advanceFrame(sim,5);
      assert.ok(dist(own,origin)<1);
      commandSpeed(own,10);
      for(let i=0;i<60&&!sim.ended&&dist(own,path[0])>25;i++)advanceFrame(sim,5);
      assert.equal(sim.ended,null);
      assert.ok(dist(own,path[0])<=25&&dist(own,origin)>550,id);
      const before=own.heading;
      commandHelm(own,helm);
      advanceFrame(sim,40);
      assert.ok((own.heading-before)*Math.sign(helm)>5*RAD,id);
      assert.equal(sim.ended,null);
    }
  });
}

test('Maizuru East offers the outbound 224 m ferry towards Otaru on its own branch',()=>{
  assert.equal(excluded('maizuruEast','ferry224'),'');
  assert.match(portStart('maizuruEast',2,false),/小樽方面/);
  const sim=startWest(ships,'maizuruEast','ferry224','archive',2);
  assert.ok(dist(sim.own,startWest(ships,'maizuru','ferry224','archive',2).own)>4000);
  assert.deepEqual(sim.west.path,itineraries.maizuruEast.points.map(p=>project(...p)).reverse());
  assert.ok(checkTrack(sim)>10000);
  commandSpeed(sim.own,10);
  advanceFrame(sim,60);
  assert.ok(dist(sim.own,sim.west.path[0])>150);
  assert.equal(sim.ended,null);
});

test('the 144 m ferry retains the separate northbound Tsugaru crossing and its AIS extent',()=>{
  assert.equal(excluded('tsugaru','ferry144'),'');
  const sim=startWest(ships,'tsugaru','ferry144');
  assert.deepEqual(routePacks('tsugaru'),['tsugaru']);
  assert.equal(sim.freeSailing,false);
  const [w,s,e,n]=sim.west.route.chart.bounds;
  assert.deepEqual(boundsAt(sim.own),[s,w,n,e]);
  assert.ok(checkTrack(sim)>100000);
  assert.ok(sim.west.path[0].z>sim.west.path.at(-1).z);
  commandSpeed(sim.own,20);
  advanceFrame(sim,60);
  assert.ok(dist(sim.own,sim.west.path[0])>300);
  assert.equal(sim.ended,null);
});
