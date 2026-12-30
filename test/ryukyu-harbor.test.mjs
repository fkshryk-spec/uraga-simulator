import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {voyageProjection} from '../src/offshore.js';
import {ryukyuHarbors} from '../src/ryukyu-harbor.js';
import {callSites} from '../src/amami-calls.js';
import sites from '../assets/ryukyu/ports.json' with {type:'json'};
import ports from '../data/ryukyu.json' with {type:'json'};
import roofs from '../data/ryukyu-roofs.json' with {type:'json'};

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();
const chart={...ports,toLocal:voyageProjection('ryukyu').local};
const packs=Object.fromEntries(sites.map(({key})=>[key,key]));
async function decode(key){
  const raw=readFileSync(new URL('../assets/ryukyu/'+key+'.glb',import.meta.url));
  const {scene,asset,parser}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
  assert.match(asset.generator,/Blender/);
  assert.ok(!parser.json.images);
  return scene;
}
const turn=()=>new Promise(r=>setImmediate(r));
const point=([lon,lat])=>chart.toLocal(lon,lat);

test('伊延・茶花の岸壁は寄港変更の前から見え、実際の岸線の始点と長さに合う',async()=>{
  const models=Object.fromEntries(callSites.map(({key})=>[key,key]));
  const scene=new T.Scene(),layer=ryukyuHarbors(T,{scene,packs:models,decode,loadSurface:()=>({})});
  for(const {key,berth} of callSites){
    const [a,b]=berth.map(point);
    assert.equal(chart.ports.some(p=>p.key===key),false);
    assert.equal(layer.update(chart,a,1),true);
    await turn();
    const group=scene.children[0];
    assert.equal(scene.children.length,1);
    assert.ok(group.name.startsWith(key));
    assert.equal(group.position.x,a.x);assert.equal(group.position.z,a.z);
    for(const name of ['Terminal','Apron','Breakwaters','InnerBasin','ReefTint','Hills']){
      assert.ok(group.getObjectByName(name)?.geometry.attributes.color,name);
    }
    const g=group.getObjectByName('Quay').geometry.attributes.position;
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    let u0=Infinity,u1=-Infinity;
    for(let i=0;i<g.count;i++){
      const u=(g.getX(i)*(b.x-a.x)+g.getZ(i)*(b.z-a.z))/length;
      u0=Math.min(u0,u);u1=Math.max(u1,u);
    }
    assert.ok(Math.abs(u0)<.1&&Math.abs(u1-length)<.1);
    const changed={...chart,ports:[{key,lon:berth[0][0],lat:berth[0][1]}]};
    assert.equal(layer.update(changed,a,1),false);
    assert.equal(scene.children.length,1);
    layer.update(chart,{x:a.x+6000,z:a.z},1);
    assert.equal(scene.children.length,0);
  }
  layer.dispose();
});

test('奄美・沖縄の乗り場7か所と岸壁の向きが航路の投影面に一致する',async()=>{
  assert.equal(sites.length,7);
  assert.deepEqual(chart.ports.map(({key})=>key),Object.keys(packs));
  for(const [i,{key,a,b,terminal,sea,buildings}] of sites.entries()){
    const {lon,lat}=chart.ports[i];
    assert.deepEqual(terminal,[lon,lat]);
    const s=await decode(key);
    const hall=s.getObjectByName('Terminal'),quay=s.getObjectByName('Quay');
    const bounds=new T.Box3().setFromObject(hall);
    assert.ok(bounds.getCenter(new T.Vector3()).length()<60,key);
    const base=point(terminal),start=point(a),end=point(b),water=point(sea);
    const theta=Math.atan2(end.z-start.z,end.x-start.x);
    const dx=Math.cos(theta),dz=Math.sin(theta);
    const cross=(x,z)=>dx*(z-start.z)-dz*(x-start.x);
    const seaSign=Math.sign(cross(water.x,water.z));
    const coords=quay.geometry.getAttribute('position');
    let min=Infinity,max=-Infinity,edge=-Infinity;
    for(let j=0;j<coords.count;j++){
      const x=coords.getX(j)+base.x,z=coords.getZ(j)+base.z;
      const along=dx*(x-start.x)+dz*(z-start.z);
      min=Math.min(min,along);max=Math.max(max,along);
      edge=Math.max(edge,cross(x,z)*seaSign);
    }
    assert.ok(Math.abs(min)<1&&Math.abs(max-Math.hypot(end.x-start.x,end.z-start.z))<1,key+' berth length');
    assert.ok(edge>0&&edge<2,key+' sea edge');
    assert.equal(s.children.filter(o=>o.name.startsWith('Tank')).length,buildings.filter(b=>b.at(-1)==='tank').length);
    if(key==='naze'){
      const walk=new T.Box3().setFromObject(s.getObjectByName('Walk'));
      assert.ok(walk.max.x>70&&walk.min.x<18&&walk.max.z-walk.min.z>=93);
    }
    s.traverse(o=>{
      if(!o.isMesh)return;
      assert.ok(o.geometry.getAttribute('color'));
      assert.ok(o.geometry.getAttribute('position').array.every(Number.isFinite));
    });
  }
});

test('港への接近時だけ1港ずつモデルを追加し、離れると解放する',async()=>{
  const scene=new T.Scene(),loaded=[];
  const layer=ryukyuHarbors(T,{scene,packs,decode:async key=>{loaded.push(key);return decode(key);},loadSurface:()=>({})});
  layer.update(null,{},1);
  layer.update(chart,{x:0,z:0},1);
  assert.equal(loaded.length,0);
  for(const [i,{key,terminal}] of sites.entries()){
    const camera=point(terminal);
    assert.equal(layer.update(chart,camera,1),true);
    await turn();
    assert.equal(layer.update(chart,camera,0),false);
    assert.equal(loaded.length,i+1);
    assert.equal(loaded[i],key);
    assert.equal(scene.children.length,1);
    const model=scene.children[0];
    assert.ok(model.name.startsWith(key));
    assert.ok(model.getObjectByName('Quay').layers.isEnabled(12));
    let disposed=false;
    model.getObjectByName('Terminal').geometry.addEventListener('dispose',()=>disposed=true);
    layer.update(chart,{...camera,x:camera.x+8201},1);
    assert.ok(disposed);
    assert.equal(scene.children.length,0);
  }
  layer.dispose();
});

test('離島をまたぐ速い移動で読み込み途中のモデルが残らない',async()=>{
  const scene=new T.Scene();
  const layer=ryukyuHarbors(T,{scene,packs,decode,loadSurface:()=>({})});
  layer.update(chart,point(sites[0].terminal),1);
  layer.update(chart,point(sites[1].terminal),1);
  await turn();
  assert.equal(scene.children.length,0);
  layer.update(chart,point(sites[1].terminal),1);
  await turn();
  assert.equal(scene.children.length,1);
  layer.dispose();
  assert.equal(scene.children.length,0);
});

test('周辺建物には7港それぞれの中心から1,275 m以内のデータを使う',()=>{
  const counts=new Map();
  for(const [lon,lat,w,d,h] of roofs){
    const p=chart.toLocal(lon,lat);
    const site=sites.find(({terminal})=>{
      const port=point(terminal);
      return Math.hypot(p.x-port.x,p.z-port.z)<1275.2;
    });
    assert.ok(site&&w>0&&d>0&&h>0);
    counts.set(site.key,(counts.get(site.key)||0)+1);
  }
  assert.equal(counts.size,7);
  for(const n of counts.values())assert.ok(n<=780);
});

test('到着前に地形が読み込まれた港では、出航時の仮標高で建物が埋まらない',()=>{
  const group=new T.Group(),first=point(sites[0].terminal),next=point(sites[1].terminal);
  let height=2.1;
  const showing=waterfront({...chart,buildings:[[...sites[1].terminal,24,15,10,0]]},
    group,{ground:()=>height},{inland:()=>true},null,'ryukyu');
  showing(first,false,null,first);
  assert.equal(group.children[0].visible,false);
  height=32.9;
  showing(next,false,null,next);
  assert.equal(group.children[0].visible,true);
  assert.equal(group.children[0].instanceMatrix.array[13],37.5);
  showing.dispose();
});
