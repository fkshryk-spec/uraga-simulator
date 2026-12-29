import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three.module.min.js';
import {startWest} from '../src/western.js';
import ships from '../data/ships.json' with {type:'json'};
import {project,unproject} from '../src/coordinates.js';
import {harbourTerrain,shorePaths} from '../src/havana-terrain.js';
import {havanaCity} from '../src/havana-city.js';
import {havanaHarbour} from '../src/havana-harbour.js';
import {eastBank,landmarks,clearMonuments} from '../src/havana-neighbourhoods.js';
import {homes} from '../src/havana-homes.js';

const sim=startWest(ships,'havana','container','archive',24);
const {buildings,polygons}=sim.west.route.chart;
const shore=shorePaths(polygons),terrain=harbourTerrain(project,shore);
const ctx={T,buildings,project,unproject,shore,terrain,ground:terrain.sample(()=>2),inland:sim.coast.inland};

test('Havana monuments are on land and the mapped churches have a single building record each',()=>{
  for(const [name,ll] of Object.entries(landmarks)){
    const {x,z}=project(...ll);
    assert.equal(ctx.inland(x,z),true,name);
    if(['cabana','cristo'].includes(name))assert.ok(clearMonuments(...ll));
    else assert.equal(buildings.filter(([a,b])=>a===ll[0]&&b===ll[1]).length,1);
  }
  assert.ok(!eastBank(-82.351,23.139));
  assert.ok(!eastBank(-80.15,25.769));
});

test('Eastern walls use only recorded dry footprints and do not substitute for churches',()=>{
  const root=new T.Group(),layer=havanaCity({...ctx,root});
  const lots=buildings.concat(homes).filter(a=>eastBank(...a));
  const keys=new Set(lots.map(([x,z])=>x.toFixed(6)+','+z.toFixed(6)));
  const seen=new Set();
  let peak=0;
  const statue=project(...landmarks.cristo);
  for(const m of root.children){
    if(m.isInstancedMesh)continue;
    const {position:v,uv}=m.geometry.attributes;
    assert.ok(v.array.every(Number.isFinite));
    assert.ok(uv.array.every(n=>n>=0&&n<=1));
    if(m.material.side===T.DoubleSide){
      for(let i=0;i<v.count;i++){
        if(Math.hypot(v.getX(i)+m.position.x-statue.x,v.getZ(i)+m.position.z-statue.z)<4)
          peak=Math.max(peak,v.getY(i)-ctx.ground(statue.x,statue.z));
      }
      continue;
    }
    for(let i=0;i<v.count;i+=16){
      const p=new T.Vector3().fromBufferAttribute(v,i).add(m.position);
      const q=new T.Vector3().fromBufferAttribute(v,i+8).add(m.position);
      const {lon,lat}=unproject(p.clone().lerp(q,.5));
      if(!eastBank(lon,lat))continue;
      const key=lon.toFixed(6)+','+lat.toFixed(6);
      assert.ok(keys.has(key),'every wall centre has a recorded footprint');
      seen.add(key);
      for(let j=0;j<4;j++){
        const pt=new T.Vector3().fromBufferAttribute(v,i+4*j).add(m.position);
        assert.ok(ctx.inland(pt.x,pt.z));
      }
    }
  }
  assert.ok(seen.size>1000);
  assert.equal(homes.length,57);
  for(const [lon,lat] of homes){
    const key=lon.toFixed(6)+','+lat.toFixed(6),{x,z}=project(lon,lat);
    assert.ok(seen.has(key),'supplementary footprint rendered at '+key);
    assert.ok(terrain.range(x,z)>31.9);
  }
  for(const ll of [landmarks.regla,landmarks.casablanca])
    assert.ok(!seen.has(ll.map(x=>x.toFixed(6)).join(',')));
  assert.ok(Math.abs(peak-23)<.05);
  layer.update(project(-80.15,25.765),false,false);
  assert.ok(root.children.every(o=>!o.visible));
  layer.dispose();
  assert.equal(root.children.length,0);
});

test('Havana quay equipment sits on dry aprons and is released on departure',()=>{
  const root=new T.Group(),layer=havanaHarbour({...ctx,root});
  let n=0;
  const mt=new T.Matrix4(),size=new T.Vector3();
  for(const m of root.children){
    if(m.geometry.type!=='BoxGeometry')continue;
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mt);
      size.setFromMatrixScale(mt);
      if(Math.abs(size.x-50)>.001||Math.abs(size.z-21)>.001)continue;
      n++;
      for(let a=-.5;a<=.5;a+=.1)for(let b=-.5;b<=.5;b+=.25){
        const p=new T.Vector3(a,0,b).applyMatrix4(mt).add(m.position);
        assert.ok(ctx.inland(p.x,p.z));
      }
    }
  }
  assert.ok(n>=3&&n<=6);
  layer.dispose();assert.equal(root.children.length,0);
});
