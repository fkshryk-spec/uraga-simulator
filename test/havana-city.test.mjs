import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {havanaCity} from '../src/havana-city.js';
import {harbourTerrain,shorePaths} from '../src/havana-terrain.js';

function setup(footprints){
  const sim=startWest(ships,'havana','container','archive',24);
  const {buildings,polygons}=sim.west.route.chart;
  const shore=shorePaths(polygons);
  const ground=harbourTerrain(project,shore).sample(()=>2);
  const root=new T.Group();
  const city=havanaCity({T,root,project,ground,inland:sim.coast.inland,shore,buildings:footprints??buildings});
  return {root,city,sim};
}

test('Havana roads and plazas cannot generate anonymous facades without footprints',()=>{
  const {root,city}=setup([]);
  assert.ok(!root.children.some(m=>!m.isInstancedMesh&&m.material.side===T.FrontSide));
  city.dispose();
});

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

test('Havana historic landmarks occupy their own shore lots and the terminal is left to the quay layer',()=>{
  const {root,city,sim}=setup();
  const m=new T.Matrix4(),size=new T.Vector3(),p=new T.Vector3();
  const parts=[];
  for(const mesh of root.children.filter(o=>o.isInstancedMesh)){
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      size.setFromMatrixScale(m);
      if(size.y<2)continue;
      p.setFromMatrixPosition(m).add(mesh.position);
      parts.push({x:p.x,z:p.z,width:size.x,height:size.y,depth:size.z,kind:mesh.geometry.type});
    }
  }
  const nearby=(lon,lat,r)=>{
    const pt=project(lon,lat);
    return parts.filter(({x,z})=>Math.hypot(pt.x-x,pt.z-z)<r);
  };
  const columns=nearby(-82.34894,23.140567,10)
    .filter(o=>o.kind==='CylinderGeometry'&&o.height>4&&o.width<1);
  assert.equal(columns.length,6,'El Templete colonnade on Plaza de Armas');
  const towers=nearby(-82.351855,23.14135,34)
    .filter(o=>o.height>19&&o.width>5&&o.width<11&&o.depth>5&&o.depth<11);
  assert.equal(towers.length,2,'Cathedral bell towers');
  assert.ok(Math.abs(towers[0].width-towers[1].width)>1);
  const punta=nearby(-82.357499,23.146189,68).filter(o=>o.height>8&&o.depth>4&&o.width>5);
  assert.ok(punta.length>=12,'La Punta ramparts');
  assert.ok([...columns,...towers,...punta].every(o=>sim.coast.inland(o.x,o.z)));
  for(const [lon,lat] of [[-82.3461,23.13792],[-82.3459,23.13677],[-82.34554,23.13556]]){
    assert.equal(nearby(lon,lat,28).length,0,'no overlapping historic pier substitutes');
  }
  city.dispose();
});
