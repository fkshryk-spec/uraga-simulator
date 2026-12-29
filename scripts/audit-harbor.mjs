// Run from the repository root with Node 24:
// node scripts/audit-harbor.mjs ../../work/lookdev/abroad.json
// Tests actual CPU-side Three.js objects. No network, renderer or GPU needed.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {packGeometry} from '../build-meshopt.mjs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {itineraries} from '../src/western.js';
import {regions} from '../src/world.js';
import {fit} from '../src/harbor-plots.js';
import {project} from '../src/coordinates.js';
import {voyageProjection} from '../src/offshore.js';
import {makeCoast} from '../src/simulation.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {waterfront}=await import('../src/foreign-scene.js');
const {westLand}=await import('../src/west-land.js');
const {harborKit}=await import('../src/harbor-kit.js');
const {modelRuntime}=await import('../src/model-runtime.js');
hook.deregister();

// Supply the same GLB input as the browser bundle. The bitmap is unused
// during matrix checks, so the browser-only image decoder is a stub.
const asset=name=>readFileSync(new URL('../assets/harbor/'+name,import.meta.url));
globalThis.HARBOR_GLB='kit.glb';
globalThis.HARBOR_TEXTURE='materials.webp';
globalThis.createImageBitmap=async()=>({close(){}});
const scene=new T.Scene();
const kit=await harborKit(T,{scene,decode:modelRuntime(T,{}).decode,readPack:key=>
  (key===HARBOR_GLB?gzipSync(packGeometry(asset(key))):asset(key)).toString('base64')});
assert.equal(kit.fit,fit);

// Compare multisets so two legitimate original records cannot hide a
// duplicated installation elsewhere. Round vertical dimensions to 1 mm.
function counts(group,batches){
  const keys=new Map();
  for(const m of group.children){
    const plots=batches.get(m);
    for(let i=0;i<m.count;i++){
      const p=plots?.[i],a=m.instanceMatrix.array,j=16*i;
      const height=p?.height??a[j+5];
      const width=p?.width??Math.hypot(a[j],a[j+2]);
      const depth=p?.depth??Math.hypot(a[j+8],a[j+10]);
      const base=p?.base??a[j+13]-height/2;
      const key=[a[j+12],a[j+14],...[base,height,Math.max(width,depth),Math.min(width,depth)].map(v=>v.toFixed(3))].join(',');
      keys.set(key,(keys.get(key)??0)+1);
    }
  }
  return keys;
}
function snapshot(group){
  return group.children.map(m=>[m.count,...[m.instanceMatrix,m.instanceColor].map(attr=>
    attr.array.slice(0,attr.itemSize*m.count))]);
}
function check(id,chart){
  const mode=regions[id].pack??id;
  const toLocal=regions[id].long?voyageProjection(id).local:project;
  const xy=([lon,lat])=>{const {x,z}=toLocal(lon,lat);return [x,z];};
  const [w,s,e,n]=chart.bounds;
  const geo={mode,toLocal,bounds:[...xy([w,n]),...xy([e,s])],
    polygons:chart.polygons.map(r=>r.map(xy)),elevation:chart.elevation};
  const coast=makeCoast(geo),group=new T.Group(),land=westLand(scene,geo);
  const candidates=chart.buildings.filter(([lon,lat,a,b,h])=>{
    const {x,z}=toLocal(lon,lat);
    return fit(Math.max(a,b),Math.min(a,b),h,.5)&&coast.inland(x,z);
  });
  assert.ok(candidates.length,'no fitting chart envelope on land');
  const at=toLocal(...candidates[0]);
  const camera=new T.PerspectiveCamera();
  camera.position.set(at.x,40,at.z);
  land(camera,at,true,false);
  const batches=new Map(),models={},disposed=new Set();
  let checks=0;
  const auditKit={fit,batch(name,plots){
    const mesh=kit.batch(name,plots);
    const size=mesh.geometry.boundingBox.getSize(new T.Vector3());
    const matrix=new T.Matrix4();
    for(const [i,p] of plots.entries()){
      mesh.getMatrixAt(i,matrix);
      const a=matrix.elements;
      const near=(x,y)=>assert.ok(Math.abs(x-y)<.001,'incorrect envelope transform');
      assert.equal(name,fit(p.width,p.depth,p.height-.8,p.seed));
      assert.ok(coast.inland(p.x,p.z),'replacement center not on dry land');
      assert.equal(a[12],Math.fround(p.x));assert.equal(a[14],Math.fround(p.z));
      near(a[13],land.ground(p.x,p.z)-.8);
      near(a[5]*size.y,p.height);
      near(a[0]*size.x,p.width*Math.cos(p.angle));
      near(a[2]*size.x,-p.width*Math.sin(p.angle));
      near(a[8]*size.z,p.depth*Math.sin(p.angle));
      near(a[10]*size.z,p.depth*Math.cos(p.angle));
      checks++;
    }
    models[name]=plots.length;
    batches.set(mesh,plots);
    mesh.addEventListener('dispose',()=>disposed.add(mesh));
    return mesh;
  }};
  const update=waterfront({...chart,toLocal},group,land,coast);
  try{
    update(at,false,null,at);
    const baseline=snapshot(group),before=counts(group,batches);
    update(at,false,auditKit,at);
    assert.ok(checks>0&&checks<=18,'out of budget or no replacement');
    const after=counts(group,batches);
    assert.equal(after.size,before.size,'envelope keys changed');
    for(const [key,count] of before)assert.equal(after.get(key),count,'missing or duplicate at '+key);
    update(at,false,null,at);
    assert.deepEqual(snapshot(group),baseline,'original matrix, color or count changed');
    assert.equal(disposed.size,batches.size,'undisposed batch');
    return {id,pack:mode,label:regions[id].label[0],sourceEnvelopes:chart.buildings.length,
      eligibleCenters:candidates.length,viewCenter:candidates[0].slice(0,2),
      replaced:checks,models,batches:batches.size,disposed:disposed.size,
      ground:true,noAddedDuplicates:true,restored:true};
  }finally{
    update.dispose();
    for(const m of group.children){m.geometry.dispose();m.material.dispose();m.dispose();}
    land(camera,at,false,false);land.dispose();
  }
}
const rows=[];
for(const [id,route] of Object.entries(itineraries)){
  const chart=route.chart;
  if(!chart?.buildings?.length)continue;
  try{rows.push(check(id,chart));}
  catch(error){rows.push({id,error:error.message.slice(0,300)});}
}
kit.dispose();
const sum=key=>rows.reduce((n,r)=>n+(r[key]??0),0);
const summary={itineraries:rows.length,passed:rows.filter(r=>r.restored).length,
  failed:rows.filter(r=>r.error).length,replaced:sum('replaced'),
  batches:sum('batches'),disposed:sum('disposed')};
const report={summary,scope:'One camera at the first eligible inland building center in each itinerary with chart.buildings. Includes shared charts. Three.js, kit.glb, coast, rendered terrain and matrices, without drawing pixels, decoding textures or fetching streamed tiles. Ground test covers center points, not full footprints or official elevations.',rows};
if(process.argv[2]){
  mkdirSync(dirname(process.argv[2]),{recursive:true});
  writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
  console.log(summary);
  for(const r of rows)if(r.error)console.error(r.id,r.error);
}else console.log(JSON.stringify(report,null,2));
if(!summary.passed||summary.failed)process.exitCode=1;
