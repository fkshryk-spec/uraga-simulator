import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {workRig} from '../src/work-motion.js';
import {mountFleet} from '../src/fleet-model.js';
import {packGeometry} from '../build-meshopt.mjs';
import {MeshoptDecoder} from 'meshoptimizer';
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();

for(const [key,parts] of [['grabDredger',5],['cutterDredger',1],['bucketDredger',44],['backhoeDredger',1]]){
  test(key+' · moving gear keeps the AIS mesh and the hull fixed after compression',async()=>{
    const bin=packGeometry(readFileSync(new URL('../assets/fleet/'+key+'.glb',import.meta.url)));
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const {scene}=await loader.parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length),'');
    const src=mountFleet(T,scene),poses=src.attributes._rig;
    assert.equal(new Set(poses.array).size,parts+1);
    const base=src.attributes.position.array.slice();
    const rig=workRig(src),g=rig.geometry;
    rig.animate(0);
    const still=g.attributes.position.array.slice();
    for(let t=1;t<=55;t++){
      rig.animate(t);
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      assert.ok(g.attributes.normal.array.every(Number.isFinite));
    }
    rig.animate(26);
    assert.notDeepEqual(still,g.attributes.position.array);
    assert.deepEqual(base,src.attributes.position.array);
    for(let i=0;i<poses.count;i++)if(!poses.getX(i)){
      for(let j=0;j<3;j++)assert.equal(base[3*i+j],g.attributes.position.array[3*i+j]);
    }
    rig.animate(0);
    assert.deepEqual(still,g.attributes.position.array);
  });
}
