import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {iseSites,ferryYard} from '../src/ise-sites.js';
import {isePorts} from '../src/ise-ports.js';
import {project} from '../src/coordinates.js';
import {iseTerminals,iseTrack} from '../src/ise-ferry.js';
import {towerDimensions} from '../src/aid-profile.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
const packs={Toba:'toba',Irago:'irago'};
async function decode(key){
  const raw=readFileSync(new URL('../assets/harbor/ise-'+key+'.glb',import.meta.url));
  const {scene,asset,parser}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
  assert.match(asset.generator,/Blender/);
  assert.ok(!parser.json.images);
  return scene;
}
const tick=()=>new Promise(r=>setImmediate(r));

test('鳥羽導灯の灯高と位置を保ったまま、日和山の描画面を前灯・後灯の基部につなぐ',()=>{
  const yard=ferryYard(iseSites[0],project);
  const height=yard.sample(()=>4);
  for(const [lon,lat,focusHeight,towerHeight] of [[136.8415,34.4862,43,24.1],[136.8398,34.4855,59,7.6]]){
    const {x,z}=project(lon,lat);
    assert.equal(yard.spacing(x,z,16,16),16);
    const y=towerDimensions({focusHeight,towerHeight}).y;
    for(const dx of [-16,16])for(const dz of [-16,16]){
      const surface=height(x+dx,z+dz);
      assert.ok(surface>=y&&surface-y<.25);
    }
    assert.equal(height(x,z,true),4);
  }
});

test('鳥羽・伊良湖の可動橋と出航点は同じ向き。船幅13.8 mの海面に構造物が出ない',async()=>{
  for(const [i,site] of iseSites.entries()){
    const root=await decode(packs[site.name]);
    const mesh=root.getObjectByName('Landing');
    assert.ok(mesh.isMesh&&root.getObjectByName('Lamps').isMesh);
    assert.ok(mesh.geometry.getAttribute('color'));
    const at=mesh.geometry.getAttribute('position');
    assert.ok(at.count>10000);
    let span=0;
    for(let j=0;j<at.count;j++){
      const x=at.getX(j),z=at.getZ(j);
      if(z< -1&&z> -95)assert.ok(Math.abs(x)>7.4,site.name+' slip');
      if(Math.abs(x)<7&&Math.abs(z)<.3)span++;
    }
    assert.ok(span>12);
    const yard=ferryYard(site,project);
    const p=iseTerminals[i];
    assert.deepEqual({x:yard.x,z:yard.z},project(p.lon,p.lat));
    const start=project(...iseTrack(p.part)[0]);
    assert.ok(Math.hypot(start.x-yard.x-150*Math.sin(yard.angle),
      start.z-yard.z+150*Math.cos(yard.angle))<.2);
    assert.equal(yard.sample(()=>43)(yard.x,yard.z),2.5);
    assert.equal(yard.sample(()=>43)(yard.x+500,yard.z),43);
  }
});

test('伊勢湾横断で港パックを個別に遅延読み込みし、視点移動前の読み込みは破棄',async()=>{
  const scene=new T.Scene(),loads=[],wait={};
  scene.userData.coastalLand={refine:d=>{scene.userData.detail=d;}};
  const view=isePorts(T,{scene,packs,loadSurface:()=>({}),decode:key=>{
    loads.push(key);
    return new Promise(resolve=>{wait[key]=resolve;});
  }});
  const [toba,irago]=iseSites.map(({lon,lat})=>project(lon,lat));
  view.update(false,toba,1,project);
  view.update(true,{x:0,z:0},1,project);
  assert.deepEqual(loads,[]);
  assert.ok(view.update(true,toba,1,project));
  assert.ok(view.update(true,irago,1,project));
  wait.toba(await decode('toba'));await tick();
  assert.equal(scene.children.length,0);
  wait.irago(await decode('irago'));await tick();
  assert.equal(view.update(true,irago,0,project),false);
  assert.equal(scene.children.length,1);
  assert.equal(scene.children[0].position.x,irago.x);
  assert.equal(scene.getObjectByName('Lamps').material.emissive.r,1);
  assert.ok(scene.userData.detail.contains(irago.x,irago.z));
  view.update(true,irago,1,project);
  assert.equal(scene.getObjectByName('Lamps').material.emissive.r,0);
  assert.deepEqual(loads,['toba','irago']);
  view.update(false,irago,1,project);
  assert.equal(scene.children.length,0);
  assert.equal(scene.userData.detail,null);
  view.dispose();
});
