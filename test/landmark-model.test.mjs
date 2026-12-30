import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {createAriakeQuays} from '../src/ariake-quays.js';
import {createAriakeHalls} from '../src/ariake-halls.js';
import {createAriakeRail} from '../src/ariake-rail.js';
import {ondoSpans} from '../src/ondo.js';

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {ondoBridges}=await import('../src/ondo-bridges.js');
hook.deregister();
const frame=()=>new Promise(resolve=>setImmediate(resolve));
test('One Meshopt decode per district, preserving stations, moving train transforms, bridge clearance and tower datum',async()=>{
  const scene=new T.Scene(),runtime=modelRuntime(T,{}),jobs=[];
  const district=new T.Group();
  globalThis.ARIAKE_GLB='ariake';globalThis.ONDO_GLB='ondo';
  scene.userData.decodeLandmark=key=>{
    const source=readFileSync(new URL('../assets/harbor/'+key+'.glb',import.meta.url));
    const info=JSON.parse(source.toString('utf8',20,20+source.readUInt32LE(12)));
    assert.match(info.asset.generator,/Blender/);
    const packed=gzipSync(packGeometry(source),{level:9}).toString('base64');
    const task=runtime.decode(null,()=>packed);
    jobs.push(task);return task;
  };
  try{
    const venue=createAriakeHalls(district);
    const trains=createAriakeRail(district,{value:1});
    scene.add(district);
    const viaduct=district.children.at(-1);
    createAriakeQuays(district,{value:1});
    viaduct.geometry.computeBoundingBox();
    const original=viaduct.geometry.boundingBox.clone();
    const railcars=district.children.filter(o=>o.isInstancedMesh);
    const positions=railcars.map(o=>o.instanceMatrix.array.slice());
    const strait=new T.Group();
    scene.add(strait);
    ondoBridges(strait,ondoSpans);
    await frame();assert.equal(jobs.length,2);
    await Promise.all(jobs);await frame();
    assert.equal(venue.children.length,1);
    const roofs=[];
    district.children.at(-1).traverse(o=>{if(o.geometry?.userData.blender)roofs.push(o.geometry.userData.blender);});
    assert.deepEqual(roofs,['CruiseRoof','CanalRoof']);
    const g=venue.children[0].geometry;
    assert.equal(g.userData.blender,'Halls');
    g.computeBoundingBox();assert.ok(g.boundingBox.max.y>61.6&&g.boundingBox.max.y<62);
    assert.equal(viaduct.geometry.userData.blender,'Track');
    viaduct.geometry.computeBoundingBox();
    const fitted=viaduct.geometry.boundingBox.clone().translate(viaduct.position);
    for(const extreme of ['min','max'])assert.ok(fitted[extreme].distanceTo(original[extreme])<.3);
    assert.deepEqual(railcars.map(o=>o.geometry.userData.blender),['GuidewayCar','RailCar']);
    for(const [i,o] of railcars.entries())assert.deepEqual(o.instanceMatrix.array,positions[i]);
    trains(null,55);
    for(const [i,o] of railcars.entries())assert.notDeepEqual(o.instanceMatrix.array,positions[i]);
    for(const [i,bridge] of strait.children.entries()){
      assert.equal(bridge.position.x,ondoSpans[i].x);
      assert.equal(bridge.rotation.y,ondoSpans[i].theta);
      const arch=bridge.children.at(-1).geometry;
      assert.equal(arch.userData.blender,'Arch'+i);
      assert.equal(bridge.children.filter(o=>o.material?.isMeshBasicMaterial).length,2);
      const p=arch.attributes.position;
      let low=Infinity;
      for(let j=0;j<p.count;j++)if(Math.abs(p.getX(j))<18)low=Math.min(low,p.getY(j));
      assert.ok(low>ondoSpans[i].clearance-.01&&low<ondoSpans[i].clearance+.75,low);
    }
  }finally{runtime.dispose();delete globalThis.ARIAKE_GLB;delete globalThis.ONDO_GLB;}
});
