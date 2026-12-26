import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import terrain from '../data/terrain.json' with {type:'json'};

const three=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:three,shortCircuit:true}:next(spec,context);
}});
const {makeCity,makeShore}=await import('../src/city.js');
hook.deregister();

function settle(group,update,boat,low){
  let frames=0,pending;
  do{
    const before=group.children.length;
    pending=update(boat,false,1.4,low);
    assert.ok(group.children.length-before<=(low?1:3));
    assert.ok(++frames<2000,'pending work must finish while paused');
  }while(pending);
  assert.equal(pending,false);
  assert.equal(group.position.y,-1.4);
  assert.ok(frames>1);
  const buildings=group.children.filter(m=>m.isMesh&&!m.geometry.isInstancedBufferGeometry);
  assert.ok(buildings.length>3);
  const first=buildings[0].geometry.attributes.position.array;
  assert.ok(Math.hypot(first[0]-boat.x,first[2]-boat.z)<1800,'build the nearest cell first');
  for(const mesh of buildings){
    // A ring vertex adds at most five geometry vertices. Each detailed
    // roof may add three four-corner ventilation enclosures.
    assert.ok(mesh.geometry.attributes.position.count<=5*(640+(low?0:112*12)));
  }
  return buildings.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
}

test('Uraga defers terrain lookups, streams the nearby coast and drops detail on recovery',()=>{
  const scene=new T.Scene(),boat={x:-6800,z:-3700};
  let reads=0;
  const update=makeShore(scene,{get positions(){reads++;return terrain.positions;},indices:terrain.indices});
  const [group]=scene.children;
  assert.equal(update(boat,false,0,false,false),false);
  assert.equal(reads,0);
  assert.equal(update(boat),true);
  assert.equal(group.children.length,0);
  const normal=settle(group,update,boat,false);
  assert.ok(group.children.some(m=>m.geometry.isInstancedBufferGeometry));
  let disposed=0;
  const initial=group.children.length;
  for(const m of group.children)m.geometry.addEventListener('dispose',()=>disposed++);
  const low=settle(group,update,boat,true);
  assert.equal(disposed,initial);
  assert.ok(low<normal);
  assert.ok(group.children.every(m=>!m.geometry.isInstancedBufferGeometry));
  assert.equal(update(boat,false,0,true,false),false);
  assert.equal(group.children.length,0);
});

test('Tokyo Bay stages PLATEAU blocks and releases Harumi quay outside the area',()=>{
  const scene=new T.Scene(),boat={x:2200,z:-44600};
  const group=makeCity(scene),update=group.userData.stream;
  assert.equal(update(boat),true);
  assert.equal(group.children.length,0);
  const normal=settle(group,update,boat,false);
  assert.ok(group.children.some(m=>m.isGroup));
  const low=settle(group,update,boat,true);
  assert.ok(low<normal);
  assert.ok(group.children.every(m=>m.isMesh));
  group.visible=false;
  assert.equal(update(boat),false);
  assert.equal(group.children.length,0);
});
