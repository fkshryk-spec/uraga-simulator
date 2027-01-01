import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {capePatch,center,distanceCape} from '../src/cape-patch.js';
import {fitLightGround} from '../src/light-ground.js';
import terrain from '../data/terrain.json' with {type:'json'};
import data from '../data/cape-relief.json' with {type:'json'};
const hook=registerHooks({resolve(id,c,n){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:n(id,c);
}});
const {terrainSampler}=await import('../src/city.js');
const {capeStands,mergeCapeCells}=await import('../src/cape-forest.js');
hook.deregister();
const p=terrain.positions.slice(),f=terrain.indices.slice();
for(let i=1;i<p.length;i+=3)p[i]=2.1+1.48*p[i];
const patch=capePatch(p,f);
patch.vertices.forEach((v,i)=>p[v*3+1]=data.heights[i]);
fitLightGround(p,f);
const job=terrainSampler({positions:p,indices:f},true);
let q;do q=job.next();while(!q.done);
const sample=q.value;
function area(points,indices){
  let sum=0;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    sum+=Math.abs((points[b]-points[a])*(points[c+2]-points[a+2])-(points[b+2]-points[a+2])*(points[c]-points[a]));
  }
  return sum/2;
}
test('Headland relief keeps horizontal land and chart data unchanged',()=>{
  assert.equal(patch.vertices.length,data.heights.length);
  assert.equal(patch.start,101692);
  assert.ok(Math.abs(area(p,f)-area(terrain.positions,terrain.indices))<.02);
  for(let i=0;i<patch.start;i++){
    assert.equal(p[3*i],terrain.positions[3*i]);
    assert.equal(p[3*i+2],terrain.positions[3*i+2]);
  }
  for(const i of patch.vertices)if(patch.coast.has(i))assert.equal(p[i*3+1],2.1);
});
test('Cape ground agrees with the 56.1 m focal plane, and canopy follows the actual triangles',()=>{
  assert.ok(Math.abs(sample(...center)+16.235-56.1)<.001);
  const cells=capeStands(sample);
  const batches=mergeCapeCells(cells);
  assert.ok(batches.length<=cells.size/2);
  for(const stride of [1,6,18]){
    const roots=c=>c.trees.filter((_,j)=>j%stride===0);
    const before=[...cells.values()].flatMap(roots);
    const after=new Set(batches.flatMap(b=>b.cells.flatMap(roots)));
    assert.equal(after.size,before.length);
    assert.ok(before.every(t=>after.has(t)));
  }
  for(const {trees} of cells.values())for(const t of trees){
    assert.ok(distanceCape(t.x,t.z)>22);
    assert.equal(t.y,sample(t.x,t.z));
    assert.ok(t.h>=3&&t.h<13);
  }
});
