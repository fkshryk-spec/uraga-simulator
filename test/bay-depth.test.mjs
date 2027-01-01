import test from 'node:test';
import assert from 'node:assert/strict';
import {bayDepth,bayChartGrid,inBayGrid} from '../src/bay-depth.js';
import {gridDepth,coarseDepth,depthAt,soundings,depthEvidence} from '../src/depth.js';
import {chartDepthAt} from '../src/chart-bathy.js';
import {project} from '../src/coordinates.js';
import {atChiba} from '../src/chiba-finishes.js';

test('Uraga: reproduce the legacy grid and account for both terms of the 43.6 m difference',()=>{
  const p={lon:139.75,lat:35.20};
  assert.equal(coarseDepth(p),137.5);
  assert.equal(bayDepth(p),93.9);
  assert.equal(depthAt(p),93.9);
  assert.equal(chartDepthAt({draft:18},project(p.lon,p.lat)),93.9);
  assert.equal(soundings(p,Date.UTC(2026,11,26),18).bottom,93.9);
  assert.equal(depthEvidence(p),null);
  const d=[-1,1].flatMap(i=>[-1,1].map(j=>bayDepth({lon:p.lon+i/480,lat:p.lat+j/480})));
  assert.ok(Math.abs(d.reduce((a,b)=>a+b,0)/4-116.725)<1e-7);
});
test('GtTM is advisory, masks are preserved, and no averaging occurs across nodata',()=>{
  for(const p of [{lon:139.816,lat:35.17},{lat:35.3,lon:139.65}]){
    assert.equal(inBayGrid(p),true);
    if(coarseDepth(p)===null)assert.equal(gridDepth(p),null);
  }
  assert.equal(gridDepth({lon:139.816,lat:35.17}),null);
  assert.equal(bayDepth({lat:35.2,lon:139.5499}),null);
  assert.equal(gridDepth({lat:34.99,lon:139.75}),coarseDepth({lat:34.99,lon:139.75}));
  const g=bayChartGrid(1);
  assert.deepEqual([g.width,g.height],[955,1261]);
  assert.equal(g.values[360*g.width+360].toFixed(1),'93.9');
  for(const scale of [.003,.016,.05]){
    const t=bayChartGrid(scale);
    assert.ok(Math.abs(t.values[Math.round(.2/t.dlat)*t.width+Math.round(.2/t.dlon)]-93.9)<.00001);
    assert.equal(bayChartGrid(scale),t);
  }
});
test('East-bay materials follow the Chiba waterfront without treating Yokohama or Haneda as Chiba',()=>{
  for(const [x,y] of [[140.095316,35.594231],[139.996149,35.655365],[139.90427,35.37787],[139.818834,35.325282],[139.830993,35.352336],[139.97536,35.462543],[140.04,35.52],[140.02,35.65]])assert.ok(atChiba(project(x,y)));
  for(const p of [project(139.65,35.45),project(139.78,35.55)])assert.equal(atChiba(p),false);
});
