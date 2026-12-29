import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three.module.min.js';
import {createAriakeHalls,inAriakeHalls} from '../src/ariake-halls.js';

test('有明の4棟では既存の屋根を重ねず、周囲の建物を残す',()=>{
  for(const [x,z] of [[4011,-42156],[4129,-42032],[4151,-41818],[4338,-42380],[4512,-42484]]){
    assert.ok(inAriakeHalls(x,z));
  }
  for(const [x,z] of [[3778,-42374],[4499,-42146],[3684,-41719],[4594,-42238]]){
    assert.ok(!inAriakeHalls(x,z));
  }
});

test('会議棟の屋根は実位置で4隅の塔屋を持ち、全館を2つの描画にまとめる',()=>{
  const scene=new T.Group();
  const g=createAriakeHalls(scene,{value:1});
  assert.equal(g.parent,scene);
  assert.equal(g.children.length,2);
  assert.ok(Math.abs(g.position.x-4011)<.2&&Math.abs(g.position.z+42156)<.2);
  const towerCaps=new Set();
  const cells=g.children.find(o=>o.isInstancedMesh),m=new T.Matrix4();
  for(let i=0;i<cells.count;i++){
    cells.getMatrixAt(i,m);
    assert.ok(m.elements.every(Number.isFinite));
    assert.ok(m.determinant()>0);
    const [x,y,z]=m.elements.slice(12,15);
    if(y>61)towerCaps.add([Math.sign(x),Math.sign(z)].join(','));
  }
  assert.equal(towerCaps.size,4);
  const skin=g.children.find(o=>!o.isInstancedMesh);
  for(const a of Object.values(skin.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  const n=skin.geometry.attributes.normal;
  for(let i=0;i<n.count;i++)assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.99);
});
