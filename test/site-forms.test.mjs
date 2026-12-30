import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {bayLandmarks} from '../src/bay-landmarks.js';
import {bayBridges,bayIcons,bayStacks,bayQuays} from '../src/bay-landmarks-data.js';
import {addHaneda} from '../src/haneda.js';
import {kanmonCity} from '../src/area-data.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {decode}= (await import('../src/model-runtime.js')).modelRuntime(T,{});
const {kanmonTransits,addTransits}=await import('../src/kanmon-transits.js');
const {kanmonDetails}=await import('../src/kanmon-city.js');
const {makeKure}=await import('../src/kure.js');
hook.deregister();

globalThis.SITE_FORM_GLB=Object.fromEntries(['tokyo','yokohama','chiba','uraga','haneda','gantry','kanmon','kure'].map(k=>[k,k]));
function fixture(){
  const jobs=[],scene=new T.Scene(),requests=[];
  scene.userData.decodeLandmark=key=>{
    const bytes=readFileSync(new URL('../assets/surfaces/'+key+'-scenes.glb',import.meta.url));
    const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.match(json.asset.generator,/Blender/);
    requests.push(key);
    const job=decode(key,()=>gzipSync(packGeometry(bytes),{level:9}).toString('base64'));
    jobs.push(job);
    return job;
  };
  return {scene,requests,async wait(){
    await new Promise(setImmediate);
    await Promise.all(jobs);
    await new Promise(setImmediate);
  }};
}

test('Tokyo replaces all static landmarks and the airport while preserving lights and deck shifts',async()=>{
  const {scene,requests,wait}=fixture();
  const draw=bayLandmarks(scene),sim={coast:{inland:()=>false}};
  const root=scene.getObjectByName('東京湾・沿岸の目印');
  draw(sim,{position:project(138,30)},0,0,false);
  await wait();assert.equal(requests.length,0);
  for(const [kind,rows] of [['bridge',bayBridges],['icon',bayIcons],['stack',bayStacks]]){
    for(const [i,row] of rows.entries()){
      const position=project(...row.slice(kind==='stack'?1:2));
      draw(sim,{position},0,0,false);
      const f=root.children.find(g=>g.name===row[0]&&g.position.x===position.x&&g.position.z===position.z);
      const lights=f.userData.lamps;
      await wait();
      const model=f.children.find(o=>o.isMesh);
      assert.equal(model.geometry.userData.blender,kind+i);
      assert.equal(model.position.z,row[1]==='suspension'?-9.16:0);
      assert.equal(f.userData.lamps,lights);
    }
  }
  const night=addHaneda(T,scene,project);
  night(0);await wait();
  const airport=scene.getObjectByName('Haneda');
  assert.equal(airport.children.find(o=>o.isMesh).geometry.userData.blender,'Airport');
  assert.ok(airport.getObjectByName('Runway and approach lights').visible);
  night(1);assert.ok(!airport.getObjectByName('Runway and approach lights').visible);
  assert.deepEqual(requests.sort(),['chiba','haneda','tokyo','uraga','yokohama']);
});
test('Kanmon keeps every leading light centred over the sampled terrain and replaces city structures',async()=>{
  const {scene,requests,wait}=fixture();
  const update=addTransits(scene),centre=kanmonTransits[1].front;
  update({epoch:Date.now(),time:0},{position:new T.Vector3(centre.x,12,centre.z)},false,()=>6);
  const lamps=scene.getObjectByName('Kanmon fixed yellow'),p=lamps.geometry.attributes.position.array.slice();
  const group=scene.getObjectByName('Kanmon leading lights');
  const city=kanmonDetails(scene,{ground:()=>3}),roof=kanmonCity.landmarks.heimat.roof;
  city(roof[1],roof[2],false);
  await wait();
  assert.deepEqual(lamps.geometry.attributes.position.array,p);
  const towers=group.children.filter(o=>o.isMesh);
  assert.equal(towers.length,kanmonTransits.length*2);
  for(const [i,tower] of towers.entries()){
    assert.equal(tower.geometry.userData.blender,'Lead'+i);
    tower.geometry.computeBoundingBox();
    assert.ok(Math.abs(tower.geometry.boundingBox.min.y+tower.position.y-4)<.01);
  }
  for(const name of ['海峡ゆめタワー','門司港レトロハイマート','唐戸市場','海響館'])
    assert.ok(scene.getObjectByName(name).geometry.userData.blender);
  assert.deepEqual(requests,['kanmon']);
});
test('Kure dock lengths and crane instances survive the Blender replacement',async()=>{
  const {scene,requests,wait}=fixture();scene.userData.kureGround=()=>2;
  const group=makeKure(scene),rows=group.children.map(o=>o.position.clone());
  await wait();
  assert.deepEqual(group.children.map(o=>o.geometry.userData.blender),['Hall','Pier0','Pier1','Crane','Crane','Crane','Crane','Crane','Roof']);
  assert.deepEqual(group.children.map(o=>o.position),rows);
  for(const [i,len] of [Math.hypot(54,50),Math.hypot(63,47)].entries()){
    const geo=group.children[i+1].geometry;
    geo.computeBoundingBox();
    assert.ok(Math.abs(geo.boundingBox.max.z*2-len)<.01);
  }
  assert.deepEqual(requests,['kure']);
});

test('Chiba loads individual cranes only in dry cells and retains the gantry lamp positions',async()=>{
  const {scene,requests,wait}=fixture();
  const draw=bayLandmarks(scene);
  const row=bayQuays.find(r=>r[0]==='千葉中央');
  const camera={position:project(row[2],row[3])};
  draw({coast:{inland:()=>false}},camera,0,0,false);
  await wait();
  assert.ok(!requests.includes('gantry'));
  draw({coast:{inland:()=>true}},camera,0,0,false);
  const group=scene.getObjectByName('千葉中央');
  const data=group.userData.lamps.geometry.attributes.position.array.slice();
  const units=group.children[0],scale=new T.Vector3(),matrix=new T.Matrix4();
  const containers=()=>{
    const rows=[];
    for(let i=0;i<units.count;i++){
      units.getMatrixAt(i,matrix);
      scale.setFromMatrixScale(matrix);
      if(Math.abs(scale.x-12.16)<.001)rows.push([matrix.toArray(),units.instanceColor.getX(i)]);
    }
    return rows;
  };
  const before=containers();
  assert.ok(before.length>0);
  await wait();
  assert.deepEqual(group.userData.lamps.geometry.attributes.position.array,data);
  assert.deepEqual(containers(),before);
  assert.equal(requests.filter(k=>k==='gantry').length,1);
  const cranes=group.children.filter(o=>o.geometry.userData.blender?.startsWith('Gantry'));
  assert.deepEqual(cranes.map(o=>o.geometry.userData.blender),['Gantry0','Gantry1','Gantry2']);
  assert.equal(cranes.reduce((n,o)=>n+o.count,0),Math.floor(row[4]/145));
});
