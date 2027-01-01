import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {loadLand,northLand,landMeshHeight,landElevation,isLand} from '../src/north-land.js';
import {harbourSites,harbourProfiles} from '../src/port-profiles.js';

const read=id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64');

test('Offshore profiles stay on the terrain, keep absolute tower dimensions and release offscreen meshes',async()=>{
  for(const [name,lon,lat,h] of [
    ['kobe-port',135.1925,34.675,108],['punta-maya',-81.494,23.10,32],
    ['cape-florida',-80.149,25.664,28.96],['key-west',-81.801,24.54,26.21]
  ]){
    const p=harbourSites.find(e=>e.id===name),id=p.region;
    await loadLand(id,read,{[id]:id});
    const scene=new T.Scene(),land=northLand(T,scene),profiles=harbourProfiles(T,scene,id);
    try{
      assert.ok(!isLand(lon,lat)&&isLand(p.lon,p.lat),name);
      land.update(lon,lat);
      const old=scene.children.length;
      profiles.draw({lon,lat});
      const mesh=scene.getObjectByName(name);
      assert.equal(scene.children.length,old+1);
      assert.equal(mesh.position.y,landMeshHeight(p.lon,p.lat));
      mesh.geometry.computeBoundingBox();
      assert.ok(Math.abs(mesh.geometry.boundingBox.max.y-h)<.001);
      assert.ok(mesh.geometry.attributes.position.count/3<2700);
      profiles.draw({lon:lon+.001,lat});
      assert.equal(scene.getObjectByName(name),mesh);
      profiles.draw({lon:lon+2,lat});
      assert.equal(scene.children.length,old);
    }finally{profiles.dispose();land.dispose();}
  }
});

test('Matanzas and Yumeshima peaks at the outer 13 km boundary follow their own DEM sample',async()=>{
  for(const [id,lon,lat,x,y] of [
    ['cu',-81.56,23.05,-81.6854166667,23.0364583333],
    ['jp',135.365,34.636,135.2916666667,34.7361111111]
  ]){
    await loadLand(id,read,{[id]:id});
    const scene=new T.Scene(),land=northLand(T,scene);
    try{
      land.update(lon,lat);
      assert.ok(Math.abs(landMeshHeight(x,y)-landElevation(x,y))<.04);
    }finally{land.dispose();}
  }
});

test('Low headlands recover only measured relief and keep the original land mask',async()=>{
  await loadLand('nw',read,{nw:'nw'});
  const scene=new T.Scene(),land=northLand(T,scene),x=-112.2875,y=68.466667;
  try{
    land.update(-112.270842,68.35837);
    const z=landMeshHeight(x,y);
    assert.ok(isLand(x,y)&&z>8&&z<=landElevation(x,y));
  }finally{land.dispose();}
});
