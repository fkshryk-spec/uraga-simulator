import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene} from '../vendor/three.module.min.js';
import {westernMarks} from '../src/west-marks.js';
import {towerDimensions} from '../src/aid-profile.js';
import {inside} from '../src/zones.js';
import {project} from '../src/coordinates.js';
import coast from '../data/west-coast.json' with {type:'json'};
import roofs from '../data/west-buildings.json' with {type:'json'};

// Render just the three shoreline polygons. The roof streaming service and
// WebGL driver are unrelated to the mesh height tests below.
const hook=registerHooks({resolve(id,c,next){
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  if(id==='#roof-data')return {shortCircuit:true,url:'data:text/javascript,export const tilesFor=()=>[]'};
  return next(id,c);
}});
const {westLand}=await import('../src/west-land.js');
hook.deregister();
const pt=([u,v])=>project(u,v);
const obs=project(132.571667,33.973333);
const select=(u,v)=>coast.polygons.find(r=>r.some(([a,b])=>Math.abs(a-u)<.05&&Math.abs(b-v)<.05)&&inside(project(u,v),r.map(pt))).map(pt);
const west=select(132.548,33.978),middle=select(132.5642,33.9692),east=select(132.58,33.9691);
const polygons=[west,middle,east].map(r=>r.map(({x,z})=>[x,z]));
const bounds=[...Object.values(project(132.47,34.05)),...Object.values(project(132.69,33.92))];

test('Kudako and Heya-no-Hana: one tower each, mesh supports both without moving the lamp',()=>{
  const land=westLand(new Scene(),{polygons,bounds,elevation:coast.elevation});
  land({position:{...obs,y:12}},obs,true,false);
  for(const [name,focus,period] of [['クダコ島灯台',57,6],['部屋ノ鼻灯台',53,13]]){
    const rows=westernMarks.filter(m=>m.name===name);
    assert.equal(rows.length,1);
    const m=rows[0],ground=land.ground(m.x,m.z);
    assert.equal(m.focusHeight,focus);
    assert.equal(m.light.period,period);
    assert.ok(Math.abs(ground-towerDimensions(m).y)<.05,name+' support '+ground);
  }
  assert.equal(land.ground(obs.x,obs.z),2.1);
  land.dispose();
});
test('Kudako detail is renderer-only. Both shores have measured outlines and the strait remains water',()=>{
  const add=roofs.roofs.slice(-roofs.counts.kudako);
  assert.equal(new Set(add.map(r=>r[1]+','+r[2])).size,add.length);
  for(const side of [west,east]){
    assert.ok(add.some(([,x,z])=>inside({x,z},side)));
    assert.equal(inside(obs,side),false);
  }
  assert.ok(!inside(obs,middle));
  for(const [,x,z] of add)assert.ok(inside({x,z},west)||inside({x,z},east));
  for(const {w,h,half} of coast.elevation.kudako.patches)assert.equal(half.length,w*h);
});

test('Offshore Kudako matches the local coast at the light without raising the sea or the DEM',async()=>{
  const {loadLand,isLand,landElevation,landMeshHeight,northLand}=await import('../src/north-land.js');
  const T=await import('../vendor/three.module.min.js'),{readFileSync}=await import('node:fs');
  const data=await loadLand('jp',()=>readFileSync(new URL('../assets/north/jp.gz',import.meta.url),'base64'),{jp:'jp'});
  const m=westernMarks.find(m=>m.source==='NGA · M 5650');
  const ring=data.tiles.get(33*360+132).rings.find(r=>inside(project(m.lon,m.lat),
    Array.from({length:r.xy.length/2},(_,i)=>project(r.xy[i*2],r.xy[i*2+1]))));
  assert.equal(ring.xy.length/2,18);
  assert.equal(landElevation(m.lon,m.lat),0);
  assert.equal(isLand(132.571667,33.973333),false);
  const map=northLand(T,new Scene());
  for(const dx of [.005,.08,.18,.29]){
    map.update(m.lon+dx,m.lat);
    const h=landMeshHeight(m.lon,m.lat);
    assert.ok(Math.abs(h-towerDimensions(m).y)<.06,'ground height '+h);
    assert.ok((landMeshHeight(132.571667,33.973333)??0)<1.6);
  }
  map.dispose();
});
test('Western light insets retain missing terrain as missing, with explicit estimates for pads',()=>{
  const patches=coast.elevation.lightRelief.patches;
  assert.ok(patches.length>0);
  for(const p of patches){
    assert.equal(p.w*p.h,p.half.length);
    assert.ok(p.half.every(v=>Number.isInteger(v)&&v>=-1));
    if(p.pad){
      assert.ok(p.datum>=0&&Math.abs(p.pad[2]-p.datum/2)<=6.05);
      assert.ok(Math.hypot(p.pad[0]-p.x-192,p.pad[1]-p.z-192)<12);
    }
  }
});
