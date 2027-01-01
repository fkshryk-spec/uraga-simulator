import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {gradeSecondFort,addSecondFort} from '../src/second-fort.js';
import {bayMarks} from '../src/bay-aids.js';
import {fitLightGround} from '../src/light-ground.js';
import coast from '../data/coast.json' with {type:'json'};
import terrain from '../data/terrain.json' with {type:'json'};
import coastal from '../data/coastal-buildings.json' with {type:'json'};
import chiba from '../data/chiba-buildings.json' with {type:'json'};

const hook=registerHooks({resolve(specifier,context,next){
  return specifier==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(specifier,context);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();

const aid=bayMarks.find(m=>m.name==='第二海堡灯台');
const local=(x,z)=>Math.hypot(x-aid.x,z-aid.z)<420;
const ring=coast.polygons.find(q=>q.every(p=>local(...p)));

function display(){
  const xyz=terrain.positions.slice(),indices=terrain.indices.slice();
  for(let i=1;i<xyz.length;i+=3)xyz[i]=2.1+1.48*xyz[i];
  fitLightGround(xyz,indices);
  return {xyz,indices};
}

function geometry(xyz,idx){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setIndex(idx);
  return new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
}

test('second fort · isolate the 54-vertex coast, 72 original terrain points, four nonzero samples and empty roof coverage',()=>{
  const xyz=terrain.positions,heights=[];
  for(let i=0;i<xyz.length;i+=3)if(local(xyz[i],xyz[i+2]))heights.push(xyz[i+1]);
  assert.equal(ring.length,54);
  assert.equal(heights.length,72);
  assert.deepEqual(heights.filter(Boolean).sort(),[6,6,6,9]);
  for(const data of [coastal,chiba])assert.equal(data.roofs.filter(([,x,z])=>local(x,z)).length,0);
});

test('second fort · render-only face refinement retains the footprint, winding, seams, crown and existing lamp level',()=>{
  const {xyz,indices}=display();
  const initial=xyz.slice(),ix=indices.slice();
  const before=geometry(xyz,indices);
  const site=gradeSecondFort(xyz,indices,coast.polygons);
  assert.equal(site.ring,ring);
  assert.equal(gradeSecondFort([],[],[]),undefined);
  assert.ok(xyz.every(Number.isFinite)&&indices.every(i=>Number.isInteger(i)&&i>=0&&i*3<xyz.length));
  for(let i=0;i<initial.length;i+=3){
    if(local(initial[i],initial[i+2]))continue;
    assert.equal(xyz[i+1],initial[i+1]);
  }
  let area=0,faces=0,max=0;
  const edges=new Map();
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2];
    if(!local(xyz[a*3],xyz[a*3+2])){
      assert.ok(j<ix.length&&ix[j]===a&&ix[j+1]===b&&ix[j+2]===c);
      continue;
    }
    const dx=xyz[b*3]-xyz[a*3],dz=xyz[b*3+2]-xyz[a*3+2];
    const ux=xyz[c*3]-xyz[a*3],uz=xyz[c*3+2]-xyz[a*3+2];
    const cross=dx*uz-dz*ux;
    assert.ok(cross<0);
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const k=p<q?p+','+q:q+','+p;
      edges.set(k,(edges.get(k)??0)+1);
    }
    area-=cross*.5;
    faces++;max=Math.max(max,xyz[a*3+1],xyz[b*3+1],xyz[c*3+1]);
  }
  for(const [key,n] of edges){
    assert.ok(n===2||n===1);
    if(n===1)for(const id of key.split(','))assert.equal(xyz[id*3+1],2.1);
  }
  // The pre-existing terrain rounds 14 extra shoreline intersections to
  // centimetres. Compare against that same mesh, not the 54-point vector.
  let originalArea=0;
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    if(!local(initial[a],initial[a+2]))continue;
    originalArea+=((initial[b+2]-initial[a+2])*(initial[c]-initial[a])-
      (initial[b]-initial[a])*(initial[c+2]-initial[a+2]))/2;
  }
  assert.ok(Math.abs(area-originalArea)<1e-6);
  assert.ok(max>13&&max<14.4);
  assert.ok(faces>1000&&faces<4500);
  const scene=new T.Scene(),oldScene=new T.Scene();
  const after=geometry(xyz,indices);
  addMarks(oldScene,before,[aid]);addMarks(scene,after,[aid]);
  const lamp=s=>s.getObjectByName('Lighthouse signals').geometry.attributes.position.array;
  assert.equal(lamp(scene).length,3);
  assert.ok(lamp(scene).every((v,i)=>Math.abs(v-lamp(oldScene)[i])<.001));
  assert.equal(scene.userData.fixedMarks.length,1);
  for(const m of [after,before]){m.geometry.dispose();m.material.dispose();}
});

test('second fort · grouped details stay with the tide and respect bay visibility and reduced detail',()=>{
  const {xyz,indices}=display();
  const site=gradeSecondFort(xyz,indices,coast.polygons);
  const land=new T.Group();
  const draw=addSecondFort(T,land,site);
  assert.equal(addSecondFort(T,land,null),undefined);
  const eye={x:aid.x,z:aid.z+630,y:37};
  draw({x:0,z:0});
  assert.equal(land.children.length,0);
  draw(eye,false);
  const root=land.getObjectByName('second-fort'),near=root.getObjectByName('fort-near');
  assert.ok(root.visible&&near.visible);
  assert.ok(root.getObjectByName('fort-piles').count>200);
  const matrix=new T.Matrix4();
  let count=0;
  root.traverse(o=>{
    if(!o.isInstancedMesh)return;
    count++;
    assert.ok(o.instanceColor.array.every(Number.isFinite));
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix);
      assert.ok(matrix.elements.every(Number.isFinite)&&matrix.determinant()>0,o.name+' '+i);
    }
  });
  assert.ok(count>3&&count<=8);
  draw(eye,true);
  assert.equal(near.visible,false);
  land.position.y=-1.43;land.updateMatrixWorld();
  assert.equal(root.matrixWorld.elements[13],land.position.y);
  land.visible=false;draw(eye,false);
  assert.equal(root.visible,false);
  land.visible=true;draw(eye,false);
  assert.equal(land.children.length,1);
  assert.equal(root.visible,true);
});
