import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as T from '../vendor/three.module.min.js';

const hooks=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {makeScout}=await import('../src/scout-model.js');
hooks.deregister();

const bounds=object=>new T.Box3().setFromObject(object,true);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);
for(const [water,span,length] of [[false,12.5,11],[true,14.5,11.3]]){
  test(`${water?'floatplane':'scout'} has correct span, length, support contacts and propeller clearance`,()=>{
    const g=makeScout(water);
    assert.ok(g.isGroup);
    const box=bounds(g);
    close(box.min.y,0);
    close(box.min.x,-span/2);close(box.max.x,span/2);
    close(box.min.z,-length/2);close(box.max.z,length/2);
    const support=g.getObjectByName(water?'floats':'gear');
    assert.equal(g.userData.gear,water?null:support);
    assert.ok(!g.getObjectByName(water?'gear':'floats'));
    assert.ok(bounds(g.getObjectByName('airframe')).min.y>0);
    const p=support.geometry.attributes.position,contact=new Set();
    for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i))<1e-5){
      const x=p.getX(i);
      contact.add(Math.abs(x)<.1?0:Math.sign(x));
    }
    assert.deepEqual(contact,new Set(water?[-1,1]:[-1,0,1]));
    const prop=g.userData.propeller;
    assert.equal(prop,g.getObjectByName('propeller'));
    for(let i=0;i<24;i++){
      prop.rotation.z=i*Math.PI/12;
      const box=bounds(prop);
      assert.ok(box.min.y>.4);
      assert.ok(box.max.z<-length/2+.69);
    }
    let triangles=0;
    assert.equal(g.children.length,3);
    for(const mesh of g.children){
      assert.ok(mesh.isMesh);
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
      assert.equal(mesh.material.map,null);
      triangles+=mesh.geometry.attributes.position.count/3;
    }
    assert.ok(triangles<12000);
    assert.doesNotThrow(()=>JSON.stringify(g));
  });
}

test('scout animations are independent between instances',()=>{
  const a=makeScout(),b=makeScout();
  a.userData.propeller.rotation.z=2;
  a.userData.gear.visible=false;
  assert.equal(b.userData.propeller.rotation.z,0);
  assert.equal(b.userData.gear.visible,true);
});

test('four floatplane silhouettes, main float footprints and upper wing',()=>{
  for(const [index,length,span] of [[2,11.3,14.5],[3,9.50,11],[4,11.59,14],[5,10.83,12.81]]){
    const g=makeScout(true,index),b=bounds(g);
    close(b.max.z-b.min.z,length);close(b.max.x-b.min.x,span);close(b.min.y,0);
    const p=g.getObjectByName('floats').geometry.attributes.position;
    const center=index===3||index===4;
    for(let i=0;i<p.count;i++)if(p.getY(i)<.0001){
      assert.equal(Math.abs(p.getX(i))<.1,center);
    }
    const wing=g.getObjectByName('airframe').geometry.attributes.position;
    let upper=false;
    for(let i=0;i<wing.count;i++)
      if(Math.abs(wing.getX(i))>4&&wing.getY(i)>3.55)upper=true;
    assert.equal(upper,index===3);
    assert.equal(Boolean(g.userData.counter),index===4);
    if(index===4)assert.ok(g.userData.counter.position.z<g.userData.propeller.position.z);
  }
});
