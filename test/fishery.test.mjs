import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {fisheryLayer} from '../src/fishery-layer.js';
import {names,gear,localGrounds,advance,distance,localToWorld,sharedGear} from '../src/fishery-grounds.js';
const sample=()=>({time:0,epoch:Date.UTC(2026,2,1),own:{x:150,z:700,heading:1,speed:1,spec:{length:26,beam:6}}});
const pos={lat:34.2,lon:133};
const config=()=>({mode:'surface',day:.9,method:'',makeBoat:()=>new T.Group(),position:pos});
test('11 gear layouts export bounded relative ghost coordinates',()=>{
  assert.equal(Object.keys(names).length,11);
  for(const k of Object.keys(names)){
    const g=gear(k),p={g,x:400,z:120,h:Math.PI*.5};
    const payload=sharedGear(g,p.h);
    assert.deepEqual(Object.keys(payload),['method','deployed','range','buoys']);
    assert.ok(payload.range>0&&payload.range<=2000);
    assert.ok(payload.buoys.length>=2&&payload.buoys.length<=4);
    for(const path of g.paths)for(const point of path)assert.ok(distance(p,localToWorld(p,point))<1e-6);
  }
  assert.deepEqual(sharedGear(gear('gill'),Math.PI/2).buoys[0],[-14,0]);
});
test('pair trawl includes gap and bag',()=>{
  const p={x:700,z:120,h:.8,g:gear('pair')};
  assert.equal(distance(p,localToWorld(p,[50,120])),0);
  assert.ok(distance(p,localToWorld(p,[150,120]))>50);
});
test('regional examples avoid known land and add drift nets at night',()=>{
  const s=sample();assert.ok(!localGrounds(s,pos,false).some(p=>p.g.method==='drift'));
  const drift=localGrounds(s,pos,true).find(p=>p.g.method==='drift');
  assert.ok(drift);s.time=100;advance(drift,s);assert.notEqual(drift.x,drift.home.x);
  s.coast={inland:()=>true};assert.deepEqual(localGrounds(s,pos,true),[]);
});
test('seine and carrier move, lamp boat stays, school reacts to proximity',()=>{
  const s=sample(),p=localGrounds(s,{lat:35,lon:139},false).find(p=>p.g.method==='purse');
  assert.ok(p);const before=structuredClone(p.g.boats);advance(p,s);
  const d=p.school.density;s.time=55;Object.assign(s.own,localToWorld(p,p.g.school));advance(p,s);
  assert.notDeepEqual(p.g.boats[0],before[0]);assert.notDeepEqual(p.g.boats[1],before[1]);
  assert.deepEqual(p.g.boats[2],before[2]);assert.ok(p.school.density<d);
});
test('crosswise drift nets follow the direction towards which the water flows',()=>{
  const s=sample();s.feed={weather:{currentTo:90,currentSpeed:1}};
  const p=localGrounds(s,pos,true).find(a=>a.g.method==='drift');
  assert.ok(p);s.time=40;advance(p,s);
  assert.equal(p.x,p.home.x+40);assert.equal(p.z,p.home.z);
});
test('Three layer display changes preserve occupancy and cleanup',()=>{
  const scene=new T.Scene(),layer=fisheryLayer(T,{scene}),s=sample(),cfg=config();
  assert.equal(layer.draw(s,cfg).share,null);
  const first=scene.children[0].children[0];
  Object.assign(s.own,{x:first.position.x,z:first.position.z});
  for(const mode of ['surface','depth','off']){
    const out=layer.draw(s,{...cfg,mode,method:'gill'});
    assert.match(out.notice,/範囲内/);assert.equal(out.share.method,'gill');
    const underwater=scene.getObjectByName('submerged');
    assert.equal(underwater.visible,mode!=='off');
    if(mode==='depth'){
      assert.ok(underwater.children.length);
      underwater.children.forEach(o=>assert.equal(o.material.depthTest,false));
    }
    let count=0;const ctx=new Proxy({measureText:()=>({width:6})},{get:(obj,k)=>obj[k]||(()=>count++)});
    layer.chart(ctx,{x:p=>p.x,y:p=>p.z,m:2,full:true});
    assert.equal(count>0,mode!=='off');
  }
  for(const day of [1,.01])for(const method of Object.keys(names)){
    const out=layer.draw(s,{...cfg,method,day,mode:'depth'});assert.equal(out.share.method,method);
    scene.updateMatrixWorld();scene.traverse(node=>assert.ok(node.matrixWorld.elements.every(isFinite)));
  }
  layer.stop();assert.equal(scene.children.length,0);layer.dispose();
});
test('ghost simulation reports gear only when deployed',()=>{
  const layer=fisheryLayer(T,{scene:new T.Scene()}),s=sample(),cfg=config();
  s.ghosts=[{x:150,z:540,heading:0,fisheryShare:sharedGear(gear('gill'),0)}];
  assert.match(layer.draw(s,cfg).notice,/共有.*範囲内/);
  s.ghosts[0].fisheryShare.deployed=false;assert.equal(layer.draw(s,cfg).notice,'');
  layer.dispose();
});
