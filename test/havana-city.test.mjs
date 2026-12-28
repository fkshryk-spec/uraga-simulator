import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {havanaCity} from '../src/havana-city.js';
import {harbourTerrain,shorePaths} from '../src/havana-terrain.js';

function setup(){
  const sim=startWest(ships,'havana','container','archive',24);
  const {buildings,polygons}=sim.west.route.chart;
  const shore=shorePaths(polygons);
  const ground=harbourTerrain(project,shore).sample(()=>2);
  const root=new T.Group();
  const city=havanaCity({T,root,project,ground,inland:sim.coast.inland,shore,buildings});
  return {root,city,sim};
}

test('Havana street frontages and the simplified OSM building walls remain on dry ground',()=>{
  const {root,city,sim}=setup();
  const walls=root.children.filter(m=>!m.isInstancedMesh&&m.material.side===T.FrontSide);
  assert.ok(walls.length>0);
  let checked=0;
  for(const mesh of walls){
    const {position,uv}=mesh.geometry.attributes;
    assert.ok(uv.array.every(x=>x>=0&&x<=1));
    assert.ok(position.array.every(Number.isFinite));
    for(let j=0;j<position.count;j+=4){
      const x=mesh.position.x+position.getX(j),z=mesh.position.z+position.getZ(j);
      assert.ok(sim.coast.inland(x,z));
      ++checked;
    }
  }
  assert.ok(checked>3000);
  city.dispose();
});

test('Havana detail is confined to the west bank, with a reduced chart and distant view',()=>{
  const {root,city}=setup();
  const inside=(lon,lat)=>{const {x,z}=project(lon,lat);return city.occupied(x,z)};
  assert.ok(inside(-82.351804,23.14128));
  assert.ok(inside(-82.35940,23.13530));
  assert.ok(!inside(-82.357202,23.150228));
  assert.ok(!inside(-80.155,25.766));
  const visible=()=>root.children.filter(m=>m.visible).length;
  const pos=project(-82.356,23.147);
  city.update(pos,false,false);
  const detailed=visible();
  city.update(pos,true,true);
  assert.ok(visible()>0&&visible()<detailed);
  city.update(project(-82.398,23.243),false,false);
  assert.equal(visible(),0);
  city.dispose();
  assert.equal(root.children.length,0);
});
