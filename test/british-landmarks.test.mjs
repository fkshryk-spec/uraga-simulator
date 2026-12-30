import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {britishLandmarks,britishSites,britishTide} from '../src/british-landmarks.js';

test('British tide references are local, indicate simulation and leave gaps',()=>{
  const tide=(lat,lon,epoch=11170000)=>britishTide({lat,lon,epoch});
  assert.match(tide(51.51,-2.7),/12\.2m・模擬上げ潮/);
  assert.match(tide(51.51,-.08,33525000),/6\.6m・模擬下げ潮/);
  assert.match(tide(51.45,.37),/ティルベリー/);
  assert.match(tide(51.45,.75),/シアネス/);
  assert.equal(tide(60,-1),'潮汐 未確認');
});

test('UK Blender pack binds all declared sites with independent rotors and no leaks',async()=>{
  const raw=readFileSync(new URL('../assets/harbor/britain.glb',import.meta.url));
  const doc=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
  const group=new T.Group(),scene=new T.Scene();
  let disposed=0;
  for(const {name,mesh} of doc.nodes){
    assert.ok(doc.meshes[mesh].primitives[0].attributes.COLOR_0>=0);
    const node=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());
    node.name=name;
    node.geometry.addEventListener('dispose',()=>disposed++);
    group.add(node);
  }
  globalThis.BRITAIN_GLB='test';
  try{
    const kit=britishLandmarks(T,scene,{runtime:{decode:async()=>group}});
    await Promise.resolve();
    for(const site of britishSites){
      kit.draw({...site,epoch:1800000},1800);
      const near=scene.children.filter(m=>m.visible);
      assert.ok(near.length,site.name);
      for(const mesh of near){
        assert.ok(mesh.position.toArray().every(Number.isFinite));
        assert.ok(group.children.some(m=>m.geometry===mesh.geometry));
      }
      if(site.wind){
        const rotor=near.find(m=>m.name==='WindTower').children[0],start=rotor.rotation.z;
        kit.draw({...site,epoch:1800500},1800.5);
        assert.notEqual(rotor.rotation.z,start);
      }
    }
    kit.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(disposed,doc.nodes.length);
  }finally{delete globalThis.BRITAIN_GLB;}
});
