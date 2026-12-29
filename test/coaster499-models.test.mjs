import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {bridgePose} from '../src/bridge-camera.js';
import {trafficAppearance,vesselKind} from '../src/vessel-kind.js';
import {coastalAppearance} from '../src/coastal-merchant.js';

const three=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,c,next){
  return id==='three'?{url:three,shortCircuit:true}:next(id,c);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const types={coastal499:'cargo',box499:'container',oil499:'tanker',cement499:'cargo'};

test('499 GT | four distinct detailed and mid-range decks retain the declared dimensions and a low-glare finish',()=>{
  const forms=new Set();
  for(const key of Object.keys(types)){
    const {appearance,length,beam,draft,airDraft}=ships[key];
    assert.equal(appearance,key);
    const details=makeBoat(appearance,length,beam).children[0];
    const middle=makeBoat(appearance+'Mid',length,beam).children[0];
    for(const m of [details,middle]){
      const {min,max}=m.geometry.boundingBox;
      assert.ok(Math.abs(min.z+length/2)<.001&&Math.abs(max.z-length/2)<.001,key);
      assert.ok(Math.abs(min.x+beam/2)<.001&&Math.abs(max.x-beam/2)<.001,key);
      assert.ok(Math.abs(min.y+draft)<.001&&Math.abs(max.y-airDraft)<.001,key);
      assert.equal(m.material.reflectivity,0);
      for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
      forms.add(m.geometry);
    }
    assert.equal(makeBoat(appearance).children[0].geometry,details.geometry);
    assert.ok(middle.geometry.attributes.position.count<3000);
    assert.ok(middle.geometry.attributes.position.count<details.geometry.attributes.position.count/3);
  }
  assert.equal(forms.size,8);
});

test('499 GT | AIS uses the assigned type before generic cargo and retains the reported size',()=>{
  for(const [key,kind] of Object.entries(types)){
    const ship={spec:{model:kind==='tanker'?'tanker':'cargo',appearance:key,length:69,beam:10.7}};
    assert.equal(vesselKind(ship),kind);
    const detailed=trafficAppearance(ship,420);
    assert.equal(detailed,key);
    assert.equal(coastalAppearance(detailed,69,'contact',true),key);
    assert.equal(trafficAppearance(ship,1550),key+'Mid');
    assert.equal(trafficAppearance(ship,500,true),key+'Mid');
    assert.equal(trafficAppearance(ship,4400),'traffic-'+kind);
    const mesh=makeBoat(detailed,69,10.7).children[0],{max,min}=mesh.geometry.boundingBox;
    assert.ok(Math.abs((max.z-min.z)*mesh.scale.z-69)<.001);
    assert.ok(Math.abs((max.x-min.x)*mesh.scale.x-10.7)<.001);
  }
});

test('499 GT | bridge eye is forward of the glazing with clear forward views to both sides of the foremast',()=>{
  for(const key of Object.keys(types)){
    const spec=ships[key],hull=makeBoat(spec.appearance,spec.length,spec.beam);
    hull.updateMatrixWorld(true);
    const eye=bridgePose(spec,{yaw:0,rise:0}),ray=new T.Raycaster();
    ray.ray.origin.set(eye.x,eye.y,eye.z);
    ray.ray.direction.set(0,0,1);
    const window=ray.intersectObject(hull,true)[0];
    assert.ok(window&&window.distance>.15&&window.distance<1,key);
    for(const x of [-.45,-.12,.12,.45]){
      ray.ray.direction.set(x,0,-1).normalize();
      assert.equal(ray.intersectObject(hull,true).length,0,key);
    }
  }
});
