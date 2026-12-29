import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {BoxGeometry,Group,InstancedMesh,MeshBasicMaterial} from '../vendor/three.module.min.js';
import {fit} from '../src/harbor-plots.js';
import chennai from '../data/chennai.json' with {type:'json'};

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {waterfront}=await import('../src/foreign-scene.js');
hook.deregister();

function fixture(buildings){
  const group=new Group(),land={ground:()=>4.5,revision:0};
  const geom=new BoxGeometry(),paint=new MeshBasicMaterial();
  let freed=0,shared=0;
  for(const item of [geom,paint])item.addEventListener('dispose',()=>shared++);
  const kit={fit,batch(name,plots){
    const m=new InstancedMesh(geom,paint,plots.length);
    m.userData.plots=plots;
    m.addEventListener('dispose',()=>freed++);
    return m;
  }};
  const update=waterfront({buildings,toLocal:(x,z)=>({x,z})},group,land,{inland:()=>true});
  const plots=()=>group.children.flatMap(m=>m.userData.plots??[]);
  const count=()=>group.children.reduce((s,m)=>s+m.count,0);
  return {land,kit,update,plots,count,freed:()=>freed,shared:()=>shared};
}

test('Waterfront swaps only matching envelopes and yields the same sites to streamed roofs',()=>{
  const at={x:10,z:19};
  const f=fixture([[10,19,21,50,12,37],[24,45,5,3,10,0]]);
  f.update(at,false,null,at);
  assert.equal(f.count(),2);
  f.update(at,false,f.kit,at);
  assert.equal(f.count(),2);
  const [p]=f.plots();
  assert.deepEqual([p.x,p.z,p.width,p.depth,p.base,p.height],[10,19,50,21,3.7,12.8]);
  assert.ok(Math.abs(p.angle-143*Math.PI/180)<1e-8);
  f.update(at,false,f.kit,at);
  assert.equal(f.freed(),0);
  f.land.detailedAt=x=>x===10;f.land.revision++;
  f.update(at,false,f.kit,at);
  assert.equal(f.freed(),1);
  assert.equal(f.count(),1);
  delete f.land.detailedAt;f.land.revision++;
  f.update(at,false,f.kit,at);
  assert.equal(f.plots().length,1);
  for(const args of [[true,f.kit,at],[false,null,at],[false,f.kit,{x:1600,z:18}]]){
    f.update(at,...args);
    assert.equal(f.plots().length,0);
    assert.equal(f.count(),2);
    f.update(at,false,f.kit,at);
  }
  f.update.dispose();
  assert.equal(f.plots().length,0);
  assert.equal(f.freed(),5);
  assert.equal(f.shared(),0);
});

test('Chennai envelopes near a densely built quay share a capped instance budget',()=>{
  const rows=chennai.buildings.map(([lon,lat,...dims])=>[(lon-80.27)*108000,(13.1-lat)*111000,...dims]);
  const f=fixture(rows);
  const [x,z]=rows.find(([cx,cz])=>rows.filter(([a,b,w,d,h])=>
    Math.hypot(cx-a,cz-b)<1100&&fit(w,d,h,.5)).length>18);
  f.update({x,z},false,f.kit,{x,z});
  assert.equal(f.plots().length,18);
  assert.ok(f.plots().every(p=>rows.some(([a,b])=>p.x===a&&p.z===b)));
  const count=f.count();
  f.update({x,z},false,null,{x,z});
  assert.equal(f.count(),count);
  assert.equal(f.shared(),0);
});
