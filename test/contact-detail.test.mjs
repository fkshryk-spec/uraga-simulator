import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {contactProjection,contactTier} from '../src/contact-detail.js';
import {trafficDesign} from '../src/vessel-kind.js';
import {opticFov} from '../src/optics.js';
import {fleetModel} from '../src/fleet-model.js';
import {vesselLodStyle} from '../src/vessel-lod.js';

test('Screen span includes actual optics once, aspect, pose and eye, without moving the contact',()=>{
  const ship=Object.freeze({heading:Math.PI/2,spec:{length:200,beam:32},x:0,z:-2000});
  function size(k,t=ship,z=0){
    const c=new T.PerspectiveCamera(opticFov(55,k),16/9,.1,40000);
    c.position.z=z;c.updateMatrixWorld();
    return contactProjection({},new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),1920,1080,t);
  }
  const n=size(1),magnified=size(7);
  assert.ok(Math.abs(n.pixels-103.73)<.1);
  assert.ok(Math.abs(magnified.pixels-726.2)<.2);
  assert.equal(contactTier(n.pixels),'far');
  assert.equal(contactTier(magnified.pixels),'near');
  assert.ok(Math.abs(size(20).pixels/n.pixels-20)<1e-6);
  assert.ok(Math.abs(size(1,ship,-1000).pixels/n.pixels-2)<1e-6);
  assert.ok(size(1,{...ship,heading:0}).pixels<20);
  assert.ok(size(1,{...ship,x:600}).rank>n.rank);
});
test('Two Schmitt bands keep fluctuating contacts stable and allow a binocular jump',()=>{
  let previous;
  assert.deepEqual([119,120,119,103,101,421,405,358,357,101].map(x=>previous=contactTier(x,previous)),
    ['far','mid','mid','mid','far','near','near','near','mid','far']);
  for(const appearance of ['box499','shirahama','roro','tanker','coastal499','container400'])
    assert.equal(trafficDesign({spec:{appearance}}),appearance);
  assert.equal(trafficDesign({spec:{model:'container',length:200}}),'cargo');
});
test('No near fetch for small contacts. Deferred or superseded loads leave the last visible GLB in place',async()=>{
  const seen=[],provide=new Map();
  const fleet=await fleetModel(T,{packs:{lodCore:'core',cargo:'full'},decode:k=>{
    seen.push(k);return new Promise(r=>provide.set(k,r));
  }});
  function source(name){
    const geo=new T.BoxGeometry();geo.setAttribute('color',geo.attributes.normal.clone());
    const mesh=new T.Mesh(geo);mesh.name=name;return mesh;
  }
  const body=new T.Group(),mesh=source('base');body.add(mesh);
  Object.assign(body.userData,{fleetKey:'cargo',length:200});
  const old=mesh.geometry;
  fleet.apply(body,33,'far');
  assert.deepEqual(seen,['core']);
  provide.get('core')(new T.Group().add(source(vesselLodStyle('cargo',true).key),source('mid-cargo')));
  await new Promise(setImmediate);
  fleet.apply(body,33,'far');const far=mesh.geometry;assert.notEqual(far,old);
  fleet.apply(body,2000,'near');assert.equal(mesh.geometry,far);
  fleet.apply(body,2000,'mid');const mid=mesh.geometry;assert.notEqual(mid,far);
  provide.get('full')(source('cargo'));await new Promise(setImmediate);
  fleet.apply(body,2000,'mid');assert.equal(mesh.geometry,mid);
  fleet.apply(body,2000,'near');assert.notEqual(mesh.geometry,mid);
  assert.deepEqual(seen,['core','full']);
  fleet.dispose();assert.equal(mesh.geometry,old);
});
