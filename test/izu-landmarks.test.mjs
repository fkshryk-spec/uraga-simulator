import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import izu from '../data/izuRun.json' with {type:'json'};
import {voyageProjection} from '../src/offshore.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {waterfront}=await import('../src/foreign-scene.js');
const {makeCoast}=await import('../src/simulation.js');
hook.deregister();

const {local}=voyageProjection('izuRun');
const chart={...izu,toLocal:local};
const coast=makeCoast({bounds:[-1e7,0,1e7,2e6],polygons:izu.polygons.map(r=>r.map(p=>{
  const {x,z}=local(...p);return [x,z];
}))});
const land={ground:()=>2.1,revision:0};

test('Izu: 12 reference faces place shore hardware inland and yield to real mooring hardware',()=>{
  const group=new T.Group(),update=waterfront(chart,group,land,coast,null,'izuRun');
  assert.equal(izu.ports.length,12);
  const remote={x:0,z:0};
  for(const port of izu.ports){
    const eye=local(port.lon,port.lat);
    update(remote,true,null,eye);
    const s=group.getObjectByName('izu-'+port.key);
    assert.ok(s?.visible,port.key);
    assert.ok(s.getObjectByName('terminal'),port.key+' missing terminal');
    assert.equal(!!s.getObjectByName('boat-hoist'),port.key==='aoga');
    const posts=s.getObjectByName('bollards');
    assert.ok(posts?.visible&&posts.count>=6,port.key+' missing posts');
    posts.updateWorldMatrix(true,false);
    for(let i=0;i<posts.count;i+=3){
      const m=new T.Matrix4();posts.getMatrixAt(i,m);
      const pos=new T.Vector3().setFromMatrixPosition(m).applyMatrix4(posts.matrixWorld);
      assert.ok(coast.inland(pos.x,pos.z),port.key+' post in water');
    }
    assert.equal(s.getObjectByName('wet'),undefined);
    update(eye,false,null,eye);
    assert.equal(posts.visible,false);
    const wet=s.getObjectByName('wet'),paving=s.getObjectByName('paving');
    assert.ok(wet?.visible&&paving?.visible,port.key+' missing surfacing');
    for(const tide of [-.06,.15]){
      update(eye,false,null,eye,{},tide);
      assert.equal(wet.parent.position.y,-tide);
      assert.equal(paving.parent.position.y,-tide);
    }
    update(eye,false,null,eye,{wet:false,paving:true});
    assert.ok(!wet.visible&&paving.visible);
    update(eye,false,null,eye,{wet:true,paving:false});
    assert.ok(wet.visible&&!paving.visible);
    update(eye,true,null,eye);
    assert.ok(!wet.visible&&!paving.visible);
    assert.ok(s.getObjectByName('terminal').visible);
    s.traverse(o=>{
      if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite),port.key);
    });
  }
  update(remote,false,null,remote);
  assert.ok(group.children.filter(c=>c.name.startsWith('izu-')).every(c=>!c.visible));
});
test('No Izu-specific decoration added on other routes',()=>{
  const group=new T.Group(),eye=local(izu.ports[0].lon,izu.ports[0].lat);
  waterfront(chart,group,land,coast,null,'elsewhere')(eye,false,null,eye);
  assert.equal(group.children.some(c=>c.name.startsWith('izu-')),false);
});
test('Takeshiba shade and summer planting switch independently, shadow stays on land',()=>{
  const group=new T.Group(),update=waterfront(chart,group,land,coast,null,'izuRun');
  const p=izu.ports.find(p=>p.key==='takeshiba'),eye=local(p.lon,p.lat);
  update(eye,true,null,eye);
  assert.ok(!group.getObjectByName('shade')&&!group.getObjectByName('plants'));
  update(eye,false,null,eye);
  const shadow=group.getObjectByName('shade'),plants=group.getObjectByName('plants');
  assert.ok(shadow.visible&&plants.visible);
  for(const m of [shadow,plants]){
    assert.ok(new Set(m.geometry.attributes.plantPhase.array).size>5);
    const shader={vertexShader:'#include <begin_vertex>',uniforms:{}};
    m.material.onBeforeCompile(shader);
    assert.ok(Number.isFinite(shader.uniforms.izuTime.value));
    assert.match(shader.vertexShader,/sin\(1.4\*izuTime\+plantPhase\)/);
  }
  shadow.updateWorldMatrix(true,false);
  for(let i=0;i<shadow.count;i++){
    const m=new T.Matrix4();shadow.getMatrixAt(i,m);
    const points=shadow.geometry.attributes.position;
    for(let j=0;j<points.count;j++){
      const p=new T.Vector3().fromBufferAttribute(points,j).applyMatrix4(m);
      assert.ok(p.z<-.4);
      p.applyMatrix4(shadow.matrixWorld);
      assert.ok(coast.inland(p.x,p.z));
    }
  }
  update(eye,false,null,eye,{plants:false,shade:true});
  assert.ok(shadow.visible&&!plants.visible&&!group.getObjectByName('planters').visible);
  update(eye,false,null,eye,{plants:true,shade:false});
  assert.ok(!shadow.visible&&plants.visible);
  update(eye,true,null,eye);
  assert.ok(!plants.visible&&!shadow.visible);
});
