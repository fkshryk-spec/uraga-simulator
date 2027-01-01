// Offline, game-only checks. Distances in metres, elapsed time in simulated seconds.
// Example: node audit-harbour-runs.mjs newyork
import assert from 'node:assert/strict';
import {navigate} from './audit-port-passages.mjs';
import {world} from '#area-data';
import {routePacks} from './src/area-loader.js';
import {boundsAt} from './src/ais.js';
import {panBridge,bridgePose} from './src/bridge-camera.js';
import {project,unproject} from './src/coordinates.js';
import {excluded} from './src/passage-rules.js';
import {dist} from './src/simulation.js';
import {safeWater} from './src/traffic-water.js';

function checkBridge(spec){
  // Camera geometry at phone sizes. Rendering and overlay checks are separate.
  for(const [width,height] of [[393,852],[852,393]]){
    const look={yaw:0,rise:0};
    for(let i=1;i<=4;i++){
      panBridge(look,Math.min(540,width*.68)/2,0,width,height);
      const view=bridgePose(spec,look);
      if(i===1)assert.ok(view.x>spec.beam/2);
      if(i===2)assert.ok(view.z>spec.length/2);
      if(i===3)assert.ok(view.x< -spec.beam/2);
      if(i===4)assert.ok(Math.abs(view.yaw)<1e-6&&Math.abs(view.x)<1e-6);
    }
  }
}

function checkStart(sim,route,outbound){
  const id=sim.mode,points=sim.west.path;
  const [w,s,e,n]=sim.west.route.chart.bounds;
  assert.deepEqual(boundsAt(sim.own),[s,w,n,e]);
  assert.deepEqual(routePacks(id),[id==='singaporeStrait'?'singapore':id]);
  assert.equal(excluded(id,'container'),'');
  for(const key of ['escort','escort133','escort161','escort248','historic132','usCarrier','vlcc'])
    assert.ok(excluded(id,key),id+' must exclude '+key);
  checkBridge(sim.own.spec);
  assert.ok(sim.freeSailing&&dist(sim.own,points[0])<.01);
  const [l,t,r,b]=sim.coast.bounds;
  for(const [x,z] of [[l-1,t],[r+1,b],[l,t-1],[r,b+1]])assert.ok(sim.coast.outside({x,z}));
  const match=coords=>coords?.length===points.length&&coords.every((p,i)=>dist(project(...p),points[i])<.01);
  const expected=outbound?(sim.west.route.chart.fairways?route.opposite:route.route.slice().reverse()):route.route;
  assert.ok(match(expected),
    id+' did not start on the requested route');
  for(const p of points){
    const {lon,lat}=unproject(p);
    assert.ok(lon>=w&&lon<=e&&lat>=s&&lat<=n&&!sim.coast.outside(p));
    assert.ok(dist(project(lon,lat),p)<.01);
  }
}

function run(id,part,ship){
  assert.ok(allowed.includes(part),'Invalid departure');
  const outbound=[2,10,12,14].includes(part);
  const route=part>=9?chart.extraRoutes?.[part>=13?1:0]:chart;
  assert.ok(route,id+' is missing its requested route');
  let metres=0,maxOffset=0,checks=0;
  const moving=new Set();
  const result=navigate(id,part,sim=>{
    if(!sim.time){
      checkStart(sim,route,outbound);
      const path=sim.west.path;
      for(let i=1;i<path.length;i++)metres+=dist(path[i-1],path[i]);
    }
    assert.ok(!sim.ended,[id,part,sim.ended,Math.round(sim.time),JSON.stringify(unproject(sim.own))].join(' / '));
    maxOffset=Math.max(maxOffset,sim.west.nav.off);
    for(const t of sim.traffic)if(t.active&&t.speed>0){
      assert.ok(t.voyage?.edges.length&&safeWater(sim,t,t),id+' unsafe contact at '+Math.round(sim.time));
      moving.add(t);checks++;
    }
  },ship);
  assert.ok(moving.size,id+' needs moving traffic on the route');
  console.log(JSON.stringify({id,part,ship,route:route.id??'main',outbound,metres:Math.round(metres),
    ...result,maxOffset:+maxOffset.toFixed(1),moving:moving.size,checks}));
}

const [id='newyork',...selection]=process.argv.slice(2);
const chart=id==='singaporeStrait'?world.singapore.routes.singaporeStrait:world[id];
assert.ok(chart,'Unknown chart '+id);
const allowed=id==='newyork'?[0,2,9,10]:id==='djibouti'?[0,2,11,12,13,14]:[0,2];
const parts=selection.length?selection.map(Number):allowed;
for(const ship of id==='djibouti'?['container','bulk190']:['container'])
  for(const part of parts)run(id,part,ship);
