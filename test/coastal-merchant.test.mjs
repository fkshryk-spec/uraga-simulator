import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import ships from '../data/ships.json' with {type:'json'};
import {coastalAppearance,nearJapaneseCoast} from '../src/coastal-merchant.js';
import {exerciseFleet} from '../src/training-traffic.js';
import {trafficAppearance} from '../src/vessel-kind.js';
import {bridgePose} from '../src/bridge-camera.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{url,shortCircuit:true}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();

test('Japanese traffic mixes coasters, grab ships and product tankers with the international fleet',()=>{
  const fleet=exerciseFleet(),seen=new Set();
  const before=structuredClone(fleet);
  for(const ship of fleet){
    const appearanceAt=d=>coastalAppearance(trafficAppearance(ship,d),ship.spec.length,ship.id,d<1100);
    const near=appearanceAt(120);
    seen.add(near);
    assert.equal(near,appearanceAt(750));
    assert.equal(near,appearanceAt(1200).replace(/Mid$/,''));
    assert.equal(appearanceAt(3400),trafficAppearance(ship,3400));
  }
  for(const key of ['generalCargo','tanker','jpGrab','jpTanker','jpCoaster','jpFeeder'])assert.ok(seen.has(key),key);
  assert.deepEqual(fleet,before);
  for(const key of ['bulk190','cape290','fishing','ferry','lng','escort','tug','container364'])
    assert.equal(coastalAppearance(key,180,null,true),key);
  assert.equal(coastalAppearance('generalCargo',205,null,true),'generalCargo');
});

test('observer style covers Uraga, Akashi, Bisan and Hakodate but not foreign ports',()=>{
  for(const p of [[139.74,35.18],[135.02,34.61],[133.88,34.39],[140.7,41.76]])assert.ok(nearJapaneseCoast(...p));
  for(const p of [[129.05,35.1],[103.8,1.3],[4.5,52],[-82.3,23.1]])assert.ok(!nearJapaneseCoast(...p));
});

test('coastal deck layouts keep reported hull dimensions, shared geometry and low glare at both detail levels',()=>{
  for(const [key,length,beam] of [['jpCoaster',74,12],['jpGrab',70,13],['jpTanker',180,32.2],['jpTanker',330,60]]){
    const near=makeBoat(key,length,beam).children[0];
    const mid=makeBoat(key+'Mid',length,beam).children[0];
    for(const mesh of [near,mid]){
      const {max,min}=mesh.geometry.boundingBox;
      assert.ok(Math.abs((max.z-min.z)*mesh.scale.z-length)<.01,key);
      assert.ok(Math.abs((max.x-min.x)*mesh.scale.x-beam)<.01,key);
      assert.equal(mesh.material.reflectivity,0);
      assert.ok(mesh.material.userData.matteEnamel);
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    }
    // The 330 m specialisation now shares its own template, and has a
    // deliberately smaller loading placeholder than the default tanker.
    const copy=makeBoat(key,length,beam);
    assert.ok(near.geometry===copy.children[0].geometry,key+' template must be reused');
    let nearCount=near.geometry.attributes.position.count;
    if(key==='jpTanker'&&length===330){
      assert.equal(copy.userData.fleetKey,'vlcc330');
      assert.ok(near.geometry!==makeBoat(key).children[0].geometry);
      const data=readFileSync(new URL('../assets/fleet/vlcc330.glb',import.meta.url));
      const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
      nearCount=gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION].count;
    }else assert.ok(near.geometry===makeBoat(key).children[0].geometry);
    assert.ok(mid.geometry.attributes.position.count<nearCount/3);
    assert.ok(mid.geometry.attributes.position.count<3000);
  }
});

test('domestic own-ship views clear the new forward glass and leave the original overseas meshes intact',()=>{
  for(const ship of [ships.container,ships.tanker,ships.vlcc]){
    const {length,beam,model}=ship;
    const key=coastalAppearance(model,length,null,true);
    const original=makeBoat(model,length,beam).children[0];
    const mesh=makeBoat(key,length,beam).children[0];
    assert.equal(key,model==='container'?'jpFeeder':'jpTanker');
    assert.notEqual(original.geometry,mesh.geometry);
    const {y,z}=bridgePose(ship,{yaw:0,rise:0});
    const p=mesh.geometry.attributes.position;
    let nearest=Infinity;
    for(let i=0;i<p.count;i++){
      if(p.getY(i)*mesh.scale.y>y-2&&p.getZ(i)*mesh.scale.z>0)
        nearest=Math.min(nearest,p.getZ(i)*mesh.scale.z);
    }
    assert.ok(nearest>z+.075&&nearest<z+3,ship.name+' forward clearance '+(nearest-z));
  }
});
