import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {sakuraLandscape,sakuraRelief} from '../src/sakura-land.js';
import {extent} from '../src/sakura-grid.js';
import {startWest} from '../src/western.js';
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {westLand}=await import('../src/west-land.js');
hook.deregister();
const dem=readFileSync(new URL('../assets/ryukyu/sakura-dem.gz',import.meta.url));
const glb=readFileSync(new URL('../assets/ryukyu/sakura-nature.glb',import.meta.url));
test('Sakurajima · valley relief is bounded and excludes the summit, port and shore',()=>{
  const unpack=gunzipSync(dem),grid=new Int16Array(unpack.buffer,unpack.byteOffset,unpack.byteLength/2);
  const {read,spacing,sample}=sakuraRelief(grid),height=sample(()=>2.1),{x0,z0}=extent;
  assert.equal(spacing(x0+4900,z0+5000,32,32),16);
  assert.equal(spacing(x0+1450,z0+5000,32,32),32);
  assert.equal(spacing(0,0,32,32),256);
  let valleys=0,spurs=0;
  for(let i=210;i<540;i+=2)for(let j=180;j<480;j+=2){
    const x=x0+16*i,z=z0+16*j,h=read(x,z);
    if(h<48)continue;
    const delta=height(x,z,false)-h;
    assert.ok(Math.abs(delta)<=5.001);
    if(h>=1000)assert.equal(delta,0);
    assert.ok(height(x,z,true)<=13.1);
    if(delta< -1)valleys++;
    if(delta>1)spurs++;
  }
  assert.ok(valleys>1000&&spurs>1000);
});
test('Sakurajima · GSI relief retains two main summits and never changes the original water mask',async t=>{
  const s=startWest(ships,'ryukyu',undefined,'archive',0);
  const chart=s.west.route.chart,scene=new T.Scene(),toLocal=chart.toLocal;
  const before=JSON.stringify([chart.polygons,chart.elevation]);
  const land=westLand(scene,s.west.geography);
  const eye={position:{...s.own,y:30}};
  land(eye,s.own,true,false);
  const n=toLocal(130.656667,31.5925),q=toLocal(130.659,31.5772);
  const peak=land.ground(n.x,n.z);
  const unpack=gunzipSync(dem),grid=new Int16Array(unpack.buffer,unpack.byteOffset,unpack.byteLength/2);
  assert.equal(grid.length,extent.nx*extent.nz);
  const detail=sakuraRelief(grid),base=(x,z)=>71;
  assert.ok(detail.read(n.x,n.z)>1100&&detail.read(n.x,n.z)<1120);
  assert.ok(detail.read(q.x,q.z)>1040&&detail.read(q.x,q.z)<1070);
  assert.equal(detail.sample(base)(0,0,false),71);
  const decode=async()=>{
    const {asset,scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
    assert.match(asset.generator,/Blender/);
    return scene;
  };
  let loads=0;
  const layer=sakuraLandscape(T,{scene,readPack:()=>{loads++;return dem.toString('base64');},decode,packs:{sakuraDem:1,sakuraNature:2}});
  assert.ok(!layer.update(chart,toLocal(129.49,28.37)));
  assert.equal(loads,0);
  const until=Date.now()+10000;
  while(layer.update(chart,s.own)){
    assert.ok(Date.now()<until,'Sakurajima layer timed out');
    await new Promise(r=>setImmediate(r));
  }
  const trees=land.root.children.flatMap(o=>o.children.filter(m=>m.isInstancedMesh));
  const {x,z}=toLocal(130.59851,31.59217);
  for(const i of [0,53,106])for(const j of [0,54,108])assert.ok(Math.abs(land.ground(x+i,z+j)-2.1)<.001);
  const count=trees.reduce((n,t)=>n+t.count,0);
  t.diagnostic(trees.map(o=>o.name+' '+o.count).join(', '));
  assert.ok(count>300&&count<1600);
  const matrix=new T.Matrix4();
  for(const t of trees)for(let i=0;i<t.count;i++){
    t.getMatrixAt(i,matrix);
    const [u,h,v]=matrix.elements.slice(12,15);
    assert.ok(h>1.7&&Math.abs(land.ground(u,v)-h-.35)<.5);
    assert.ok(Math.hypot(u-x,v-z)>350);
    assert.ok(s.coast.inland(u,v));
  }
  assert.equal(loads,1);
  assert.equal(trees.length,5);
  assert.ok(land.ground(n.x,n.z)>1100);
  assert.equal(before,JSON.stringify([chart.polygons,chart.elevation]));
  assert.ok(!s.coast.ground(s.own));
  layer.dispose();
  assert.equal(land.ground(n.x,n.z),peak);
  land.dispose();
});
