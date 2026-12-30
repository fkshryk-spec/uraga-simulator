// Offline source extraction only. Node 24, from this repository.
import * as T from '../vendor/three.module.min.js';
import {fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {bayMarks} from '../src/bay-aids.js';
import {westernMarks} from '../src/west-marks.js';
import {foreignFeatures} from '../src/overseas.js';
import {isAid} from '../src/light-chart.js';
import {itineraries} from '../src/western.js';
import {world} from '../src/area-data.js';

const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(id,ctx);
}});
const {addMarks}=await import('../src/marks.js');
const {dayShapeGeometries}=await import('../src/day-shapes.js');
hook.deregister();

export function sources(){
  const entries=[['tokyo',bayMarks,false],['seto',westernMarks,false]];
  const charts=new Set([...Object.values(itineraries).map(r=>r.chart),...Object.values(world)]);
  for(const chart of charts){
    if(!chart?.route||!chart.bounds||chart.key==='bay')continue;
    const aids=foreignFeatures(chart).marks.filter(isAid);
    if(aids.length)entries.push([chart.key,aids,!!chart.waterLevels]);
  }
  return entries;
}
export function extract(){
  const catalog=new Map(),summary=[],groups=new Map();
  function add(id,g){
    if(catalog.has(id)){
      const old=catalog.get(id);
      assert.deepEqual(g.attributes.position.array,old.attributes.position.array,id);
      assert.deepEqual(g.attributes.color.array,old.attributes.color.array,id);
      assert.deepEqual(g.userData.lamp,old.userData.lamp,id);
    }else catalog.set(id,g);
  }
  for(const [name,marks,tidal] of sources()){
    const scene=new T.Scene();
    addMarks(scene,null,marks,tidal);
    const family=name==='tokyo'?'navigation':name==='seto'?'navigationWest':'navigationWorld';
    const bucket=groups.get(family)??new Set();
    groups.set(family,bucket);
    let count=0;
    for(const o of scene.children){
      if(!o.userData.navForm)continue;
      add(o.userData.navForm,o.geometry);bucket.add(o.userData.navForm);
      count+=o.count;
    }
    summary.push([name,count]);
  }
  for(const [tag,g] of Object.entries(dayShapeGeometries())){
    add('day-'+tag,g);
    for(const group of groups.values())group.add('day-'+tag);
  }
  return {catalog,summary,groups};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {catalog,summary,groups}=extract();
  const data=Array.from(catalog,([id,geometry])=>{
    const g=geometry.index?geometry.toNonIndexed():geometry;
    return {id,groups:Array.from(groups).filter(([,s])=>s.has(id)).map(([k])=>k),lamp:g.userData.lamp,gallery:g.userData.gallery,
      vertices:Array.from(g.attributes.position.array),colors:g.attributes.color?Array.from(g.attributes.color.array):null};
  });
  console.log('Sources',summary.length,'profiles',data.length,Array.from(groups,([id,g])=>[id,g.size]));
  if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(data));
}
