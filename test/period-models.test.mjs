import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import frames from '../data/carrier-frames.json' with {type:'json'};
import {fleetModel} from '../src/fleet-model.js';
import {bridgePose,bridgeLook} from '../src/bridge-camera.js';
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();

test('11 unmarked period hulls replace their own placeholders at full size with 33 open bridge sights',async()=>{
  const ids=Object.keys(frames);
  assert.equal(ids.length,11);
  const decode=async id=>{
    const data=readFileSync(new URL('../assets/fleet/'+id+'.glb',import.meta.url));
    const {scene,asset}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
    assert.match(asset.generator,/Blender/);
    return scene;
  };
  const fleet=await fleetModel(T,{packs:Object.fromEntries(ids.map(id=>[id,id])),decode});
  const world=new T.Scene(),ray=new T.Raycaster(),colors=new Map();
  for(const id of ids){
    const s=ships[id],body=makeBoat(s.appearance,s.length,s.beam),m=body.children[0];
    const [length,hull,,draft,,width,,,,,height]=frames[id];
    assert.equal(s.length,length);assert.equal(s.beam,Math.max(width,hull));assert.equal(s.draft,draft);
    assert.equal(body.userData.fleetKey,id);assert.equal(m.scale.x,1);assert.equal(m.scale.z,1);
    const original=m.geometry;
    world.add(body);fleet.apply(body);
    while(fleet.pending)await new Promise(r=>setImmediate(r));
    fleet.apply(body);
    assert.equal(body.userData.fleetReady,id);assert.notEqual(m.geometry,original);
    const bounds=m.geometry.boundingBox;
    assert.ok(Math.abs(bounds.max.z-bounds.min.z-length)<.001,id);
    assert.ok(Math.abs(bounds.max.y-height)<.001,id);
    assert.ok(Math.abs(bounds.min.y+draft)<.001,id);
    const rgb=m.geometry.attributes.color;
    assert.ok(rgb.count>=10000,id);
    colors.set(id,rgb.array);
    world.updateMatrixWorld(true);
    for(const side of [-1,0,1]){
      const pose=bridgePose(s,bridgeLook(side));
      ray.ray.origin.set(pose.x,pose.y,pose.z);
      ray.ray.direction.set(0,0,-1).applyEuler(new T.Euler(pose.pitch,-pose.yaw,0,'YXZ'));
      assert.equal(ray.intersectObject(body,true).length,0,id+' wing '+side);
    }
  }
  for(const [a,b] of [['carrier257a','carrier257b'],['light205a','light205b'],['light193a','light193b'],['carrier219a','carrier219b']]){
    assert.notDeepEqual(colors.get(a),colors.get(b));
  }
  fleet.dispose();
});
