import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {bridgeLook,panBridge,bridgePose,sightLabel} from '../src/bridge-camera.js';

const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();

test('fixed wing viewpoints stay beside the bridge while panning on both sides of every player vessel',()=>{
  const ray=new T.Raycaster();
  for(const [id,spec] of Object.entries(ships)){
    const hull=makeBoat(spec.appearance??spec.model,spec.length,spec.beam,spec.variant,spec.sternMark);
    hull.updateMatrixWorld(true);
    const central=bridgePose(spec,bridgeLook());
    for(const side of [-1,1]){
      const look=bridgeLook(side),eye=bridgePose(spec,look);
      assert.equal(sightLabel(look,false),side>0?'右舷ウイング':'左舷ウイング');
      assert.ok(side*eye.x>spec.beam/2&&side*eye.yaw>Math.PI/2&&eye.pitch<0,id);
      assert.deepEqual([eye.y,eye.z],[central.y,central.z],id);
      ray.ray.origin.set(eye.x,eye.y,eye.z);
      ray.ray.direction.set(0,0,-1).applyEuler(new T.Euler(eye.pitch,-eye.yaw,0,'YXZ'));
      assert.equal(ray.intersectObject(hull,true).length,0,id+' · clear view');
      panBridge(look,-430*side,-530,840,500);
      const next=bridgePose(spec,look);
      assert.deepEqual([next.x,next.y,next.z],[eye.x,eye.y,eye.z],id);
      assert.ok(next.pitch<-Math.PI*.45&&next.pitch>-Math.PI/2,id);
      assert.equal(bridgePose(spec,look,.8).y,central.y+.8);
    }
  }
});

test('touch and pointer offsets pan through both beams, astern and back to the bridge',()=>{
  for(const [width,height] of [[393,852],[852,393],[393,500],[1920,1080]]){
    const look={yaw:0,rise:0},quarter=Math.min(width*.68,540)/2;
    for(const label of ['右舷','後方','左舷','']){
      panBridge(look,quarter,0,width,height);
      assert.equal(sightLabel(look,false),label);
    }
    const pose=bridgePose(ships.container,look);
    assert.ok(Math.abs(pose.x)<1e-6&&pose.z===54.5&&pose.y===29.8);
    panBridge(look,0,1000,width,height);
    const up=bridgePose(ships.container,look).pitch;
    assert.ok(up>1.3&&up<Math.PI/2);
    panBridge(look,0,-1000,width,height);
    const down=bridgePose(ships.container,look).pitch;
    assert.ok(down<0&&down>-Math.PI/2);
  }
});

test('aft sightlines clear each own-ship mesh including cargo, rigging, funnels and the flight deck',()=>{
  const ray=new T.Raycaster(),blocked=[];
  for(const [name,spec] of Object.entries(ships)){
    const hull=makeBoat(spec.appearance??spec.model,spec.length,spec.beam,spec.variant,spec.sternMark);
    hull.updateMatrixWorld(true);
    for(const degrees of [90,105,120,135,150,165,180]){
      for(const side of [-1,1]){
        const yaw=degrees*side*Math.PI/180;
        const eye=bridgePose(spec,{yaw,rise:0});
        ray.ray.origin.set(eye.x,eye.y,eye.z);
        // Test the direct view, the horizon and the wake across a 40° sector.
        for(const tilt of [0,eye.pitch,-.45])for(const offset of [-20,0,20]){
          ray.ray.direction.set(0,0,-1).applyEuler(new T.Euler(tilt,-yaw+offset*Math.PI/180,0,'YXZ'));
          if(ray.intersectObject(hull,true).length)blocked.push([name,degrees*side,tilt,offset]);
        }
      }
    }
  }
  assert.deepEqual(blocked,[]);
});
