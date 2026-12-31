import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {gzipSync} from 'node:zlib';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {tokyoStations} from '../src/tokyo-stations.js';
import {bayMarks} from '../src/bay-aids.js';
const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){return id==='three'?{url,shortCircuit:true}:next(id,ctx)}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {addMarks}=await import('../src/marks.js');
hook.deregister();

test('Tokyo station modes and all thirteen requested aid positions match the port table',()=>{
 assert.deepEqual(tokyoStations.filter(s=>s.method==='flash').map(s=>s.name),['大井信号所','羽田船舶信号所']);
 assert.equal(tokyoStations.filter(s=>s.method==='letters').length,7);
 const dms=(n,base)=>Math.round(3600*(n-base));
 const refs=[[32,59,50,19],[33,16,50,35],[33,42,49,10],[33,59,49,26],[34,25,48,1],[34,47,48,7],[35,16,47,2],[35,31,47,23],
 [36,58,45,45],[37,5,46,0],[37,24,45,55],[37,58,45,53],[36,3,47,17]];
 const aids=bayMarks.filter(m=>/^東京(西航路第|青海第|第六台場西|中防北水路西)/.test(m.name));
 assert.equal(aids.length,refs.length);
 for(const [i,m] of aids.entries()){
  const [a,b,c,d]=refs[i];
  assert.equal(dms(m.lat,35),a*60+b);assert.equal(dms(m.lon,139),c*60+d);
  if(i===5){assert.equal(m.type,'virtual');assert.ok(!m.light&&!m.tokyoProfile);continue}
  const color=[1,3,7,9,10,11].includes(i)?'red':'green';
  assert.equal(m.color,color);assert.equal(m.light.tint,color);
  assert.equal(m.light.period,i===12?8:i<2?6:3);
  assert.equal(m.light.intervals.length,i===12||i<2?2:1);
 }
});

test('Tokyo kit loads locally, keeps original lamp positions and leaves West No.6 virtual',async()=>{
 globalThis.NAV_FORM_GLB={navigation:'navigation',navigationTokyo:'tokyo-signals'};
 const seen=[];
 const runtime=modelRuntime(T,{readPack:id=>{
  seen.push(id);
  return gzipSync(packGeometry(readFileSync(new URL('../assets/surfaces/'+id+'.glb',import.meta.url)))).toString('base64');
 }});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 addMarks(scene,null);scene.userData.useNavForms(runtime.surfaceForms);
 const light=scene.getObjectByName('Lighthouse signals');
 const before=light.geometry.attributes.position.array.slice();
 const draw=()=>scene.userData.updateLights(3,camera,Date.parse('2026-12-31T19:00+09:00'));
 draw();await runtime.surfaceForms('navigation');assert.deepEqual(seen,['navigation']);
 camera.position.set(tokyoStations[1].x,20,tokyoStations[1].z);
 draw();await runtime.surfaceForms('navigationTokyo');draw();
 assert.equal(scene.children.filter(o=>o.userData.tokyoStation).length,9);
 assert.equal(scene.children.filter(o=>o.userData.tokyoLoaded).reduce((n,o)=>n+o.count,0),20);
 assert.equal(scene.children.flatMap(o=>o.userData.aidTargets??[]).some(a=>a.item.type==='virtual'),false);
 assert.deepEqual(light.geometry.attributes.position.array,before);
 runtime.dispose();
});
