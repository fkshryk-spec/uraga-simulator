import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {districtLayer,occupiesAtrium} from '../src/harbour-blocks.js';
import {project} from '../src/coordinates.js';

const load=id=>JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url)));
const reference={
  aomori:[1077,'0f123eacc9f82a9ec741d6f755f66654ab029cabfdf5bbdbdf5995669dbb3842'],
  hakodate:[1680,'14b6cf4965b63e6a605e63fab7d01e9bb28e6db1bafb7b48c4fb9b60031f2eef'],
  honiara:[1725,'79d607a5fa8d2898b4c831315a0bca18ca6b2a528f7cc61fd7622081964dd17a']
};

for(const [id,[prefix,hash]] of Object.entries(reference)){
  test(id+' | preserve the previous building list, extend beyond its envelope and keep road geometry inside the chart',()=>{
    const {buildings,ports,districts,bounds}=load(id);
    const old=buildings.slice(0,prefix),fresh=buildings.slice(prefix);
    assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'),hash);
    const [west,south,east,north]=bounds;
    const lon=old.map(b=>b[0]),lat=old.map(b=>b[1]);
    const [x0,x1,y0,y1]=[Math.min(...lon),Math.max(...lon),Math.min(...lat),Math.max(...lat)];
    const outside=fresh.filter(([x,y])=>x<x0||x>x1||y<y0||y>y1);
    assert.ok(outside.length>.9*fresh.length);
    assert.ok(fresh.some(row=>row[4]>=15));
    assert.ok(ports.length>0&&districts.edition);
    for(const key of ['main','street','town','wood','zone','field']){
      assert.ok(districts[key].length);
      for(const path of districts[key]){
        assert.ok(path.length>=2);
        if(key!=='main'&&key!=='street')assert.deepEqual(path[0],path.at(-1));
        assert.ok(path.every(([x,y])=>west<=x&&x<=east&&south<=y&&y<=north));
      }
    }
  });
}

test('Aomori | triangular landmark follows its terrain datum and excludes streamed duplicates',()=>{
  const chart=load('aomori'),group=new T.Group();
  const [lon,lat]=chart.districts.aspam;
  const centre=project(lon,lat);
  const inside=occupiesAtrium(chart.districts,project);
  assert.ok(inside(centre.x,centre.z));
  assert.ok(!inside(centre.x+90,centre.z));
  assert.ok(chart.buildings.every(([lon,lat])=>{
    const p=project(lon,lat);return !inside(p.x,p.z);
  }));
  let ground=4;
  const update=districtLayer(T,group,chart,project,{ground:()=>ground});
  update(centre,false);
  assert.equal(group.children.length,1);
  const shape=group.children[0];shape.geometry.computeBoundingBox();
  assert.equal(shape.geometry.boundingBox.max.y,76);
  assert.equal(shape.position.y,ground);
  assert.ok(shape.geometry.attributes.position.count/3<100);
  ground=6;
  update(centre,true);
  assert.equal(shape.position.y,ground);
  update.dispose();
  assert.equal(group.children.length,0);
});

test('Honiara | keep fallback and online materials in the same frame, release the texture without adding meshes',()=>{
  const chart=load('honiara'),group=new T.Group(),terrain=new T.MeshLambertMaterial();
  const tile={mesh:{material:terrain}};
  const land={ground:()=>2,tiles:[tile]};
  const previous=terrain.onBeforeCompile;
  const ctx={stroke(){},fill(){}};
  const update=districtLayer(T,group,chart,project,land);
  const camera=project(159.9578,-9.4282);
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Path2D=class{moveTo(){} lineTo(){} closePath(){}};
  try{
    update(camera,true);
    const shader={...T.ShaderLib.lambert,uniforms:{}};
    terrain.onBeforeCompile(shader);
    assert.ok(shader.fragmentShader.includes('streetInk(harbourXY)'));
    const photo=new T.ShaderMaterial({fragmentShader:'uniform sampler2D coastWide; void main(){float air=d*fogDensity;}'});
    tile.mesh.material=photo;
    update(camera,true);
    const overlay={fragmentShader:photo.fragmentShader,uniforms:{}};
    photo.onBeforeCompile(overlay);
    assert.ok(overlay.fragmentShader.includes('streetInk(wp.xz)'));
    const atlas=shader.uniforms.districtMap.value;
    assert.equal(atlas,overlay.uniforms.districtMap.value);
    let releases=0;
    atlas.addEventListener('dispose',()=>releases++);
    update.dispose();
    assert.equal(group.children.length,0);
    assert.equal(terrain.onBeforeCompile,previous);
    assert.equal(releases,1);
  }finally{
    delete globalThis.document;delete globalThis.Path2D;
  }
});
