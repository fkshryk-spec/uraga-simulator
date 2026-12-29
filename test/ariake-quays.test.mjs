import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Matrix4,Vector3} from '../vendor/three.module.min.js';
import {createAriakeQuays} from '../src/ariake-quays.js';
import {project} from '../src/coordinates.js';

function model(){
  const root=new Group();
  createAriakeQuays(root,{value:1});
  root.updateMatrixWorld(true);
  return root;
}

test('Ariake and Aomi sit on their OSM outlines and the cruise roof peaks 35 m above its apron',()=>{
  const root=model(),frame=root.getObjectByName('青海・有明の水際');
  for(const [x,v,lon,lat,eps] of [
    [0,0,139.7698724,35.6183289,.1],[371,0,139.7721297,35.6155487,1],
    [210,30,139.7714214,35.616909,1],[70,73,139.7709647,35.6181743,1],
    [271,2388,139.7933744,35.6282206,2],[571,2388,139.7952023,35.6259678,2],
    [119,2331,139.7919132,35.6290922,3]
  ]){
    const p=frame.localToWorld(new Vector3(x,0,-v)),q=project(lon,lat);
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<eps,lon+' '+lat);
  }
  const roof=new Box3().setFromObject(root.getObjectByName('東京国際クルーズターミナル・屋根'));
  assert.ok(Math.abs(roof.max.y-4.1-35)<.01);
});

test('two quays have finite geometry, stay clear of the canal and batch by geometry type',()=>{
  const root=model();
  let batches=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    batches++;
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    if(!mesh.isInstancedMesh)return;
    const mat=new Matrix4(),bounds=new Box3();
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);
      assert.ok(mat.elements.every(Number.isFinite));
      bounds.copy(mesh.geometry.boundingBox).applyMatrix4(mat);
      if(bounds.max.x>155&&bounds.min.x<1100){
        assert.ok(bounds.min.z>-2100||bounds.max.z< -2310,mesh.name);
      }
    }
  });
  // Four primitive families per district: box, cylinder, crown and custom surface.
  assert.ok(batches>0&&batches<=8);
});
