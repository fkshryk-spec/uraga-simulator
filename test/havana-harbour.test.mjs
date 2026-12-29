import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project,unproject} from '../src/coordinates.js';
import {havana} from '../src/havana.js';
import {shorePaths,harbourTerrain} from '../src/havana-terrain.js';
import {havanaHarbour,edgesOfHarbour,passengerPiers} from '../src/havana-harbour.js';

const sim=startWest(ships,'havana','container','archive',24);
const {polygons,buildings}=sim.west.route.chart;
const shore=shorePaths(polygons),terrain=harbourTerrain(project,shore);
const layer=()=>{const root=new T.Group();
  const harbour=havanaHarbour({T,project,unproject,root,ground:terrain.sample(()=>2),
    inland:sim.coast.inland,buildings,shore,terrain});
  return {root,harbour};
};
test('Havana quay faces use consecutive chart shoreline vertices; no chords across inlets',()=>{
  const edges=edgesOfHarbour(shore);
  assert.ok(edges.length>150);
  for(const [a,b] of edges){
    assert.ok(shore.some(line=>line[line.indexOf(a)+1]===b&&line.includes(a)));
  }
  const ctx=havana({project,unproject});
  const custom=(lon,lat)=>{const p=project(lon,lat);return ctx.replacesQuay(p.x,p.z)};
  assert.equal(custom(-80.15,25.765),false);
  assert.equal(custom(-82.3473,23.1371),true);
  for(const [a,b] of edges)assert.ok(custom((a[0]+b[0])/2,(a[1]+b[1])/2));
});
test('Passenger terminal hall positions agree with the published building sources',()=>{
  const guide=readFileSync(new URL('../docs/havana.md',import.meta.url),'utf8');
  const ids=[415366060,358554268,241185592];
  for(const [i,[a,b]] of passengerPiers.entries()){
    const line=guide.split('\n').find(s=>s.includes('openstreetmap.org/way/'+ids[i]+')'));
    assert.ok(line);
    const [lat,lon]=line.split('|').slice(2,4).map(Number);
    assert.ok(Math.abs(lat-(a[1]+b[1])/2)<1e-8);
    assert.ok(Math.abs(lon-(a[0]+b[0])/2)<1e-8);
  }
});
test('Three terminal halls stay on land and the unsupported row of sheds is absent',()=>{
  const {root,harbour}=layer();
  const m=new T.Matrix4(),size=new T.Vector3(),v=new T.Vector3();
  let halls=0,sheds=0;
  for(const mesh of root.children){
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    if(mesh.geometry.type!=='BoxGeometry')continue;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      size.setFromMatrixScale(m);
      if(size.y<11||size.z<24||size.x<41)continue;
      if(size.x>100)halls++;else sheds++;
      for(const x of [-.5,0,.5])for(const z of [-.5,0,.5]){
        v.set(x,0,z).applyMatrix4(m).add(mesh.position);
        assert.ok(sim.coast.inland(v.x,v.z),JSON.stringify(unproject(v)));
      }
    }
  }
  assert.equal(halls,passengerPiers.length);assert.equal(halls,3);
  assert.equal(sheds,0);
  harbour.dispose();assert.equal(root.children.length,0);
});
test('Havana quay fittings are culled in distant and plan views',()=>{
  const {root,harbour}=layer();
  const p=project(-82.346,23.137);
  const count=()=>root.children.filter(m=>m.visible).length;
  harbour.update(p,false,false);const close=count();
  harbour.update(p,true,true);assert.ok(count()>0&&count()<close);
  harbour.update(project(-80.15,25.76),false,false);assert.equal(count(),0);
  harbour.dispose();
});
