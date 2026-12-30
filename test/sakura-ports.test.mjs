import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {sakuraSites} from '../src/sakura-ports.js';
import {ryukyuHarbors} from '../src/ryukyu-harbor.js';
import {startWest} from '../src/western.js';
import {ferryPorts,sakuraTrack} from '../src/sakura-route.js';
import ships from '../data/ships.json' with {type:'json'};
import district from '../data/sakura-coast.json' with {type:'json'};

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();
const sim=startWest(ships,'ryukyu','ropax','archive',181);
const chart=sim.west.route.chart;
const turn=()=>new Promise(resolve=>setImmediate(resolve));
const camera=chart.toLocal(ferryPorts[0].lon,ferryPorts[0].lat);
async function decode(){
  const b=readFileSync(new URL('../assets/harbor/sakura-ports.glb',import.meta.url));
  const {scene,asset,parser}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  assert.match(asset.generator,/Blender/);
  assert.ok(!parser.json.images);
  return scene;
}
function make(scene,decode){
  return ryukyuHarbors(T,{scene,packs:{sakuraPorts:'test'},decode,loadSurface:()=>({})});
}
test('Sakurajima · both Blender terminals face their own start through their vehicle gates',async()=>{
  const scene=new T.Scene(),land={ground:()=>2.1};
  scene.userData.coastalLand=land;
  let count=0;
  const layer=make(scene,()=>{count++;return decode();});
  assert.equal(layer.update(chart,{x:0,z:0},1),false);
  assert.equal(layer.update(chart,camera,1),true);
  await turn();
  assert.equal(layer.update(chart,camera,1),false);
  for(const [i,{name,lon,lat}] of sakuraSites.entries()){
    const gate=scene.getObjectByName(name+' landing');
    const {x,z}=chart.toLocal(lon,lat);
    assert.equal(ferryPorts[i].lon,lon);
    assert.equal(ferryPorts[i].lat,lat);
    assert.equal(gate.position.x,x);
    assert.equal(gate.position.z,z);
    const start=chart.toLocal(...sakuraTrack(ferryPorts[i].part)[0]);
    const local=gate.worldToLocal(new T.Vector3(start.x,0,start.z));
    assert.ok(Math.abs(local.x)<.5&&Math.abs(local.z+160)<.5,local.toArray().join());
    for(const key of [name,name+'Light']){
      const mesh=gate.getObjectByName(key);
      assert.ok(mesh.layers.isEnabled(12));
      assert.ok(mesh.geometry.hasAttribute('color'));
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    }
    const light=gate.getObjectByName(name+'Light').material;
    layer.update(chart,start,0);
    assert.ok(light.emissive.r>.8);
    layer.update(chart,start,1);
    assert.equal(light.emissive.r,0);
  }
  assert.equal(count,1);
  const roads=scene.getObjectByName('Sakura roads and breakwaters');
  assert.ok(roads.count>400&&roads.instanceMatrix.array.every(Number.isFinite));
  let dropped=false;
  roads.addEventListener('dispose',()=>dropped=true);
  land.reliefRevision=1;
  layer.update(chart,camera,1);
  assert.ok(dropped);
  assert.equal(scene.children.length,1);
  layer.update(null,camera,1);
  assert.equal(scene.children.length,0);
  layer.dispose();
});
test('Sakurajima · closing a chart cancels installation of an outstanding terminal model',async()=>{
  const scene=new T.Scene(),root=await decode();
  let finish,freed=false;
  root.getObjectByName('Kagoshima').geometry.addEventListener('dispose',()=>freed=true);
  const layer=make(scene,()=>new Promise(resolve=>finish=resolve));
  layer.update(chart,camera,1);
  layer.dispose();
  finish(root);await turn();
  assert.ok(freed&&scene.children.length===0);
});
test('Sakurajima · district buildings have distinct land placements outside both terminals',()=>{
  assert.deepEqual(chart.sakuraRoads,district.roads);
  assert.deepEqual(chart.sakuraTrees,district.trees);
  for(const [i,trees] of district.trees.entries()){
    const p=chart.toLocal(ferryPorts[i].lon,ferryPorts[i].lat);
    assert.ok(trees.length>50);
    for(const [x,z] of trees){
      assert.ok(Math.hypot(x,z)>=165&&sim.coast.inland(p.x+x,p.z+z));
    }
  }
  assert.deepEqual(district.roads.map(rows=>rows.length),[122,62]);
  assert.deepEqual(chart.buildings.slice(-district.buildings.length),district.buildings);
  const locations=new Set(),totals=[0,0];
  for(const [lon,lat,w,d,h,angle] of district.buildings){
    const {x,z}=chart.toLocal(lon,lat);
    locations.add([x,z].join());
    assert.ok(sim.coast.inland(x,z)&&w>0&&d>0&&h>0&&angle>=0&&angle<=180);
    for(const [i,site] of sakuraSites.entries()){
      const a=site.heading*Math.PI/180,p=chart.toLocal(site.lon,site.lat),dx=x-p.x,dz=z-p.z;
      const u=dx*Math.cos(a)+dz*Math.sin(a),v=-dx*Math.sin(a)+dz*Math.cos(a);
      assert.ok(Math.abs(u)>56||v< -26||v>112);
      if(Math.hypot(dx,dz)<600.1)totals[i]++;
    }
  }
  assert.deepEqual(totals,[798,179]);
  assert.equal(locations.size,district.buildings.length);
});
test('Sakurajima · updating relief re-grounds building instances in the new terrain',()=>{
  const group=new T.Group(),land={ground:()=>2.1};
  const paint=waterfront({...chart,buildings:[district.buildings[0]]},group,land,sim.coast,null,'ryukyu');
  paint(camera,false,null,camera);
  const initial=group.children[0].instanceMatrix.array[13];
  land.ground=()=>14.1;land.reliefRevision=1;
  paint(camera,false,null,camera);
  assert.ok(Math.abs(group.children[0].instanceMatrix.array[13]-initial-12)<.01);
  paint.dispose();
});
test('Sakurajima · replace all 977 plots once, then restore the distant district on eviction',async t=>{
  const scene=new T.Scene(),group=new T.Group(),land={ground:()=>2.1};
  scene.userData.coastalLand=land;
  const paint=waterfront({...chart,buildings:district.buildings},group,land,sim.coast,null,'ryukyu');
  function visible(){
    paint(camera,false,null,camera);
    return group.children.reduce((sum,m)=>sum+m.count,0);
  }
  const before=visible();
  assert.ok(before>0);
  const layer=make(scene,decode);
  layer.update(chart,camera,1);
  await turn();
  layer.update(chart,camera,1);
  assert.equal(visible(),0);
  const batches=[];
  scene.traverse(m=>{if(/^Bay(House|Block)\d$/.test(m.name))batches.push(m);});
  assert.equal(batches.length,8);
  assert.equal(batches.reduce((sum,m)=>sum+m.count,0),district.buildings.length);
  const expected=new Set(district.buildings.map(([lon,lat])=>{
    const p=chart.toLocal(lon,lat);
    return [Math.fround(p.x),Math.fround(p.z)].join();
  }));
  for(const batch of batches){
    assert.ok(batch.geometry.hasAttribute('color')&&batch.instanceColor.count===batch.count);
    const matrix=new T.Matrix4();
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix);
      const [x,y,z]=matrix.elements.slice(12,15);
      assert.ok(expected.delete([x,z].join()));
      assert.ok(Math.abs(y-2.1)<.001&&matrix.determinant()>0);
    }
  }
  const walls=scene.getObjectByName('BayCaisson');
  assert.ok(walls.count>60&&walls.geometry.attributes.position.count>100);
  t.diagnostic(batches.map(m=>m.name+' '+m.count).join(', ')+', caissons '+walls.count);
  land.ground=()=>8.1;land.reliefRevision=1;
  layer.update(chart,camera,1);
  assert.ok(Math.abs(scene.getObjectByName('BayHouse0').instanceMatrix.array[13]-8.1)<.001);
  layer.update(null,camera,1);
  assert.equal(visible(),before);
  assert.equal(land.sakuraOccupied,undefined);
  paint.dispose();
  layer.dispose();
});
