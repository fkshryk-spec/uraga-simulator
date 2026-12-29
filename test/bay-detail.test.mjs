import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,Matrix4} from '../vendor/three.module.min.js';
import {bayLandmarks} from '../src/bay-landmarks.js';
import {bayBridges,bayIcons,bayQuays,bayStacks} from '../src/bay-landmarks-data.js';
import {bayMarks} from '../src/bay-aids.js';
import {project} from '../src/coordinates.js';
import {shoreSections} from '../src/bay-detail.js';
import {makeCoast} from '../src/simulation.js';
import geo from '../data/coast.json' with {type:'json'};
const coast=makeCoast(geo);
const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(specifier,context);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();

test('coping sits on an observed coastline and stops at empty water, rocks and existing Uraga sections',()=>{
  const runs=new Map();
  for(const row of bayQuays){
    const [name,,lon,lat,,degrees]=row,{x,z}=project(lon,lat);
    const angle=degrees*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
    const site={row,x,z,cs,sn};
    const land=(u,v)=>coast.inland(x+u*cs-v*sn,z+u*sn+v*cs)?2.1:null;
    const sections=shoreSections(site,land);
    for(const s of sections){
      assert.equal(land(s.x,s.z-.5),null,name);
      assert.equal(land(s.x,s.z+.5),2.1,name);
    }
    runs.set(name,sections.length);
    assert.equal(shoreSections(site,()=>null).length,0);
    assert.equal(shoreSections(site,()=>2.1).length,0);
    assert.equal(shoreSections(site,(u,v)=>v>0?14:null).length,0);
  }
  for(const name of ['本牧・南','川崎・東扇島','青海・北','千葉中央','横須賀・平成','久里浜'])assert.ok(runs.get(name)>12,name);
  for(const name of ['君津・東','富津','横須賀・新港'])assert.equal(runs.get(name),0,name);
});

test('all close shots share finite instanced detail, with range hysteresis and a low-quality fallback',()=>{
  const scene=new Scene(),draw=bayLandmarks(scene),mat=new Matrix4();
  const root=scene.getObjectByName('東京湾・沿岸の目印');
  const stacks=bayStacks.map(([name,lon,lat])=>[name,'stack',lon,lat]);
  for(const [name,,lon,lat] of [...bayQuays,...bayBridges,...bayIcons.filter(r=>r[1]==='brick'),...stacks]){
    const position=project(lon,lat);
    draw({coast},{position},1,0,false);
    const detail=root.children.find(s=>s.name===name+'・近景'&&s.position.x===position.x&&s.position.z===position.z);
    assert.ok(detail,name);
    assert.ok(detail.children.length>0&&detail.children.length<=2,name);
    for(const mesh of detail.children){
      assert.ok(mesh.isInstancedMesh&&mesh.count>0&&mesh.material.vertexColors);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,mat);
        assert.ok(mat.elements.every(Number.isFinite)&&mat.determinant()>0,name);
      }
    }
  }
  const quay=project(139.678799,35.437183);
  const move=(dx,low=false)=>draw({coast},{position:{x:quay.x+dx,z:quay.z}},1,0,false,low);
  move(0);
  const near=scene.getObjectByName('本牧・南・近景');
  let disposed=0;
  near.children[0].geometry.addEventListener('dispose',()=>disposed++);
  move(2200);
  assert.equal(near.parent,root);
  move(2600);
  assert.equal(disposed,1);
  assert.equal(near.parent,null);
  assert.ok(scene.getObjectByName('本牧・南'));
  move(0,true);
  assert.ok(scene.getObjectByName('本牧・南'));
  assert.ok(root.children.every(s=>!s.name.endsWith('・近景')));
});

test('Uraga model detail changes silhouettes while preserving every lantern position',()=>{
  const bay=new Scene(),plain=new Scene();
  addMarks(bay,null);
  addMarks(plain,null,[...bayMarks]);
  const lampPositions=s=>s.getObjectByName('Lighthouse signals').geometry.getAttribute('position').array;
  assert.deepEqual(lampPositions(bay),lampPositions(plain));
  for(const name of ['観音埼灯台','海獺島灯台','第二海堡灯台','剱埼灯台','buoy-striped','beacon-red','beacon-green']){
    const shape=s=>s.children.find(c=>c.name.split(':')[0]===name).geometry.attributes.position;
    assert.ok(shape(bay).count>shape(plain).count,name);
    assert.ok(shape(bay).array.every(Number.isFinite),name);
  }
});
