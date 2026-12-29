import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import pack from '../data/chart-depth/syowa.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {chartArea} from '../src/navigation-chart.js';
import {chartDepthAt} from '../src/chart-bathy.js';
import {syowaIslands} from '../src/chart-portrayal.js';
import {unproject} from '../src/coordinates.js';

const sim=startWest(ships,'syowa','icebreaker','archive',129);
const {toLocal}=sim.west.route.chart;
test('Syowa depth pack is local to the bay, 15 arcseconds per cell, chart estimates only',()=>{
  assert.equal(chartArea(sim),'syowa');
  assert.equal(pack.estimated,true);
  assert.equal(pack.source,'GEBCO_2026');
  const [g]=pack.grids;
  assert.ok(g.dlon===1/240&&g.dlat===1/240&&g.width===139&&g.height===82);
  assert.ok(Math.abs(chartDepthAt(sim,toLocal(39.45,-68.89),pack)-204.35)<.001);
  assert.equal(chartDepthAt(sim,toLocal(39.45,-68.89)),null);
  for(const [x,y] of [[39.58361,-69.00694],[39.63,-68.50],[115.746,-32.045],[139.68,35.31]]){
    assert.equal(chartDepthAt(sim,toLocal(x,y),pack),null);
  }
  assert.ok(g.mixed.length>0);
  for(const k of g.mixed){
    const sample=toLocal(g.lon0+(k%g.width+.5)*g.dlon,g.lat0+(Math.floor(k/g.width)+.5)*g.dlat);
    assert.equal(chartDepthAt({west:sim.west},sample,pack),null);
  }
});

test('Syowa chart island names fall inside the corresponding coastline and never give a depth',()=>{
  const jp=[[39+34.8/60,-68-58.3/60],[39+15.2/60,-69-2.4/60]];
  assert.deepEqual(syowaIslands.map(p=>p[0]),['しるべ島','弁天島']);
  for(const [i,[,,x,y]] of syowaIslands.entries()){
    const p=toLocal(x,y),ref=toLocal(...jp[i]);
    assert.ok(Math.hypot(p.x-ref.x,p.z-ref.z)<500);
    assert.ok(sim.coast.inland(p.x,p.z));
    assert.equal(chartDepthAt(sim,p,pack),null);
    const {lon,lat}=unproject(p);
    assert.ok(Math.abs(lon-x)+Math.abs(lat-y)<1e-8);
  }
});
