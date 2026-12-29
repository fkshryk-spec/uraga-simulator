import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {bridgePose} from '../src/bridge-camera.js';
import {havanaShip} from '../src/havana-ship.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{url,shortCircuit:true}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();

function setup(){
  const hull=makeBoat('container',200,32);
  const sim={mode:'havana',own:{spec:ships.container}};
  const layer=havanaShip({T,hull,sim});
  return {hull,sim,layer,body:hull.children[0]};
}

test('Havana stowage stays on the own model and reverts for distant, reduced and chart views',()=>{
  const {hull,sim,layer,body}=setup(),original=body.geometry,paint=body.material;
  const contact=makeBoat('container',200,32).children[0];
  const here={x:0,z:0,y:30};
  const other={x:3020,z:20,y:100};
  assert.equal(original,contact.geometry);
  for(const mode of ['mariel','inbound','cubaLoop']){
    sim.mode=mode;layer.update(here,false,false);
    assert.equal(body.geometry,original);
  }
  sim.mode='havana';
  for(const spec of [ships.container364,ships.tanker]){
    sim.own.spec=spec;layer.update(here,false,false);
    assert.equal(body.geometry,original);
  }
  sim.own.spec=ships.container;layer.update(here,false,false);
  const near=body.geometry;
  assert.notEqual(near,original);
  assert.equal(contact.geometry,original);assert.equal(contact.material,paint);
  assert.equal(hull.children.length,1);
  assert.equal(body.material.userData.matteEnamel,true);
  assert.ok(near.attributes.position.count<original.attributes.position.count);
  assert.ok(near.boundingBox.equals(original.boundingBox));
  assert.ok(near.attributes.uv.array.every(x=>x>=0&&x<=1));
  const rgb=near.attributes.color.array;
  let white=0,red=0,blue=0;
  const p=near.attributes.position.array;
  for(let i=0;i<rgb.length;i+=3){
    const lo=Math.min(rgb[i],rgb[i+1],rgb[i+2]);
    assert.ok(lo<.95);
    if(p[i+1]>25)white=Math.max(white,lo);
    if(p[i+1]>11&&p[i+1]<23&&Math.abs(p[i+2])<40){
      red=Math.max(red,rgb[i]-rgb[i+2]);
      blue=Math.max(blue,rgb[i+2]-rgb[i]);
    }
  }
  // Warm ivory has a lower blue component than pure white.
  assert.ok(white>.70,'light accommodation');
  assert.ok(red>.48&&blue>.31,'red and blue boxes remain distinct under the atlas');
  for(const attr of Object.values(near.attributes)){
    assert.equal(attr.count,near.attributes.position.count);
    assert.ok(attr.array.every(Number.isFinite));
  }
  for(const args of [[other,false,false],[here,true,false],[here,false,true]]){
    layer.update(...args);assert.equal(body.geometry,original);assert.equal(body.material,paint);
    layer.update(here,false,false);assert.equal(body.geometry,near);
  }
  layer.dispose();layer.dispose();assert.equal(body.geometry,original);assert.equal(body.material,paint);
});

test('Havana close-range hull keeps the bridge and stern sightlines clear',()=>{
  const {hull,layer}=setup();
  layer.update({x:0,z:0},false,false);hull.updateMatrixWorld(true);
  const ray=new T.Raycaster();
  for(const d of [0,90,120,150,180])for(const side of [-1,1]){
    const yaw=d*side*Math.PI/180;
    const eye=bridgePose(ships.container,{yaw,rise:0});
    ray.ray.origin.set(eye.x,eye.y,eye.z);
    for(const angle of [-20,0,20]){
      ray.ray.direction.set(0,0,-1).applyEuler(new T.Euler(0,-yaw+angle*Math.PI/180,0,'YXZ'));
      assert.equal(ray.intersectObject(hull,true).length,0,d+' / '+side+' / '+angle);
    }
  }
  layer.dispose();
});

