import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {fleetModel,mountFleet} from '../src/fleet-model.js';
import {coastalAppearance} from '../src/coastal-merchant.js';
import {bridgePose,bridgeLook} from '../src/bridge-camera.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
const folder=new URL('../assets/fleet/',import.meta.url);
const catalog=Object.fromEntries(readdirSync(folder).filter(n=>n.endsWith('.glb')).map(n=>[n.slice(0,-4),n]));
async function decode(name){
  const data=readFileSync(new URL(name,folder));
  const {scene,asset,parser}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  assert.match(asset.generator,/Blender/);
  assert.ok(parser.json.buffers.every(buffer=>!buffer.uri)&&!parser.json.images);
  return scene;
}

test('Every near-ship GLB is a single vertex-painted Blender mesh with finite geometry',async()=>{
  const still=new Set(['pleasure','jpFeeder','tanker','jpTanker','generalCargo','jpGrab','shirahama','patrol',
    'usCruiser','usCarrier','roro','cable','tug','fishing']);
  for(const [key,name] of Object.entries(catalog)){
    still.delete(key);
    const g=mountFleet(T,await decode(name));
    assert.equal(g.attributes.color.count,g.attributes.position.count,key);
    assert.ok(g.attributes.normal.count===g.attributes.color.count,key);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),key);
    assert.ok((g.index?.count??g.attributes.position.count)/3<80000,key);
    const base=makeBoat(key).children[0].geometry;
    base.computeBoundingBox();
    assert.ok(Math.abs(base.boundingBox.max.y-g.boundingBox.max.y)<.001,key);
    assert.ok(g.boundingBox.getSize(new T.Vector3()).x<=base.boundingBox.getSize(new T.Vector3()).x+.08,key);
    g.dispose();
  }
  assert.deepEqual([...still],[]);
});

test('Player vessels in both regional styles retain wing visibility and their original air drafts',async()=>{
  const ray=new T.Raycaster(),cache=new Map();
  for(const [id,s] of Object.entries(ships)){
    if(id==='icebreaker')continue; // Separate polar model and tests.
    const base=s.appearance??s.model;
    for(const style of new Set([base,coastalAppearance(base,s.length,null,true)])){
      const body=makeBoat(style,s.length,s.beam,s.variant);
      const key=body.userData.fleetKey??style;
      const airDraft=new T.Box3().setFromObject(body,true).max.y;
      if(s.cutter){
        // Articulated crews and oars use runtime transforms, no GLB swap.
        assert.equal(typeof body.userData.stroke,'function');
        assert.ok(Number.isFinite(airDraft)&&airDraft>1);
        assert.ok(body.children.length>0);
      }else if(s.cadet){
        // The rig needs every named transform. Flattening it with mountFleet
        // invalidates the helm and yard pivots. Exclude the standby silhouette.
        assert.equal(key,id);
        body.clear().add(await decode('../cadets/'+key+'.glb'));
      }else{
        assert.ok(catalog[key],id+' '+key);
        if(!cache.has(key))cache.set(key,mountFleet(T,await decode(catalog[key])));
        body.children[0].geometry=cache.get(key);
      }
      body.updateMatrixWorld(true);
      assert.ok(Math.abs(new T.Box3().setFromObject(body,true).max.y-airDraft)<.001,id);
      for(const side of s.cadet||id==='lha257'||id==='usCarrierFord'?[-1,0,1]:[-1,1]){
        const eye=bridgePose(s,bridgeLook(side));
        ray.ray.origin.set(eye.x,eye.y,eye.z);
        for(const angle of id==='lha257'||id==='usCarrierFord'?[-10,-5,0,5,10]:[0]){
          ray.ray.direction.set(0,0,-1).applyEuler(new T.Euler(eye.pitch,-eye.yaw+angle*Math.PI/180,0,'YXZ'));
          assert.equal(ray.intersectObject(body,true).length,0,key+' · '+side+' · '+angle);
        }
      }
    }
  }
  for(const g of cache.values())g.dispose();
});

test('30 m foil hinges, lamp deck and bridge move independently on one shared GLB',async()=>{
  const fleet=await fleetModel(T,{packs:catalog,decode});
  const a=makeBoat('jetfoil30'),b=makeBoat('jetfoil30');
  new T.Scene().add(a,b);
  fleet.apply(a);
  while(fleet.pending)await new Promise(resolve=>setImmediate(resolve));
  fleet.apply(a);fleet.apply(b);
  const mesh=a.children[0],g=mesh.geometry;
  assert.equal(a.userData.fleetReady,'jetfoil30');
  assert.equal(g,b.children[0].geometry);
  const bounds=o=>new T.Box3().setFromObject(o,true);
  const near=(value,expected)=>assert.ok(Math.abs(value-expected)<.001,value+' vs '+expected);
  b.userData.setLift(-6);
  near(bounds(b).min.y,-2.2);
  near(bounds(b).getSize(new T.Vector3()).z,30.3);
  near(bounds(b).getSize(new T.Vector3()).x,8.5);
  for(const [kt,lift,keel] of [[12,0,-4.9],[20,1.525,-3.375],[43,3.05,-1.85],[1,0,-2.2]]){
    a.userData.setLift(kt);
    near(mesh.position.y,lift);
    near(bridgePose(ships.jetfoil30,bridgeLook(),lift).y,5.65+lift);
    near(bounds(a).min.y,keel);
    near(bounds(a).max.y,9.5+lift);
    near(bounds(b).min.y,-2.2);
  }
  // At intermediate extension the struts should rotate, never shrink.
  const i=g.attributes._hinge.array.indexOf(1);
  assert.ok(i>=0);
  const pivot=new T.Vector3(0,.6,-10.6),v=new T.Vector3();
  const radius=g.attributes.position;
  const r=v.fromBufferAttribute(radius,i).distanceTo(pivot);
  for(const k of [4,6,8,10,12]){
    a.userData.setLift(k);
    near(mesh.getVertexPosition(i,v).distanceTo(pivot),r);
  }
  fleet.apply(a,3000);a.userData.setLift(43);
  assert.equal(mesh.morphTargetInfluences,undefined);
  fleet.apply(a);a.userData.setLift(1);
  near(bounds(a).min.y,-2.2);
  fleet.dispose();
});

test('Only nearby ships fetch a model and all its copies share the same reusable geometry',async()=>{
  const requests=[],fleet=await fleetModel(T,{packs:catalog,decode(name){requests.push(name);return decode(name);}});
  const scene=new T.Scene(),make=()=>{
    const b=makeBoat('roro',180.3,27);
    b.userData.length=180.3;
    scene.add(b);
    return b;
  };
  const a=make(),b=make(),original=a.children[0].geometry;
  assert.equal(fleet.apply(a,1950),false);
  assert.deepEqual(requests,[]);
  assert.equal(fleet.apply(a),true);fleet.apply(b,100);
  assert.equal(a.children[0].geometry,original);
  while(fleet.pending)await new Promise(resolve=>setImmediate(resolve));
  fleet.apply(a);fleet.apply(b,100);
  assert.deepEqual(requests,['roro.glb']);
  assert.notEqual(a.children[0].geometry,original);
  assert.equal(a.children[0].geometry,b.children[0].geometry);
  assert.equal(b.userData.fleetReady,'roro');
  fleet.apply(b,3500);
  assert.equal(b.children[0].geometry,original);
  let disposed=0;
  a.children[0].geometry.addEventListener('dispose',()=>disposed++);
  fleet.dispose();
  assert.equal(a.children[0].geometry,original);
  assert.equal(disposed,1);
});

test('AIS viewer borrows a decoded design without replacing the sailing hull or fetching it twice',async()=>{
  const requests=[],fleet=await fleetModel(T,{packs:catalog,decode(name){requests.push(name);return decode(name);}});
  assert.equal(fleet.geometryFor('traffic-cargo'),undefined);
  assert.equal(fleet.geometryFor('fishing'),undefined);
  const vessel=makeBoat('fishing',22,6);
  fleet.apply(vessel);
  while(fleet.pending)await new Promise(resolve=>setImmediate(resolve));
  fleet.apply(vessel);
  const shared=fleet.geometryFor('fishing');
  assert.equal(shared,vessel.children[0].geometry);
  assert.deepEqual(requests,['fishing.glb']);
  let released=0;
  shared.addEventListener('dispose',()=>released++);
  shared.clone().dispose();
  assert.equal(released,0);
  fleet.dispose();
  assert.equal(released,1);
  assert.equal(fleet.geometryFor('fishing'),undefined);
  assert.equal(requests.length,1);
});
