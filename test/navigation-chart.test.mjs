import test from 'node:test';
import assert from 'node:assert/strict';
import {autoContour,ruler,palettes} from '../src/chart-portrayal.js';
import {layerPreset,chartArea} from '../src/navigation-chart.js';
import {chartDepthAt} from '../src/chart-bathy.js';
import {project} from '../src/coordinates.js';
import {readFileSync,readdirSync} from 'node:fs';

test('automatic contour is never shallower than the supplied draught',()=>{
  for(const [draft,expected] of [[4,5],[5,5],[8.28,10],[13,15],[15.01,20],[24,30],[101,null],[NaN,null],[0,null],[null,null]]){
    assert.equal(autoContour(draft),expected);
  }
});
test('north-up chart ruler uses true clockwise bearing and metres',()=>{
  const p={x:900,z:-200};
  for(const [dx,dz,bearing] of [[0,-1,0],[1,0,90],[0,1,180],[-1,0,270],[0,0,null]]){
    assert.deepEqual(ruler(p,{x:p.x+dx*1852,z:p.z+dz*1852}),{range:dx||dz?1852:0,bearing});
  }
});
test('display modes restore an independent set of layers, unknown is never deep water',()=>{
  const base=layerPreset(0),standard=layerPreset(1),all=layerPreset(2);
  assert.ok(base.depths&&!base.numbers&&!base.traffic);
  assert.ok(standard.numbers&&standard.aids&&standard.traffic&&!standard.bottom);
  assert.ok(Object.values(all).every(Boolean));
  standard.depths=false;
  assert.equal(layerPreset(1).depths,true);
  for(const p of Object.values(palettes))assert.notEqual(p.unknown,p.deep);
});
test('separate packs for ocean routes; missing data stays missing in Havana Bay',()=>{
  const sim=mode=>({mode,west:{geography:{mode:'ocean'},route:{chart:{}}}});
  for(const [mode,id] of [['havana','cuba'],['mariel','cuba'],['cubaLoop','cuba'],['miami','cuba'],['maizuruEast','maizuru'],['tsushimaRun','tsushimarun'],['singaporeStrait','singapore']]){
    assert.equal(chartArea(sim(mode)),id);
  }
  assert.equal(chartArea({mode:'cargo'}),'tokyo');
  const extra=JSON.parse(readFileSync(new URL('../data/chart-depth/cuba.json',import.meta.url)));
  assert.equal(chartDepthAt(sim('havana'),project(-82.334,23.13),extra),null);
  assert.ok(chartDepthAt(sim('havana'),project(-82.373,23.16),extra)>0);
});
test('chart grids have intact geometry and intact positive-water masks',()=>{
  const dir=new URL('../data/chart-depth/',import.meta.url);
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.json'))){
    const pack=JSON.parse(readFileSync(new URL(file,dir)));
    for(const g of pack.grids??[pack]){
      assert.equal(g.values.length,g.width*g.height,file);
      assert.ok(g.dlon>0&&g.dlat!==0,file);
      for(const k of g.mixed??[])assert.ok(k>=0&&k<g.width*(g.height-1),file);
    }
  }
});
