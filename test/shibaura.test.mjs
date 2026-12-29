import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {yuriHeight} from '../src/yurikamome.js';
import {shibauraLayer} from '../src/shibaura.js';

const glb=readFileSync(new URL('../assets/shibaura/loop.glb',import.meta.url));
const end=20+glb.readUInt32LE(12);
const doc=JSON.parse(glb.toString('utf8',20,end));
const path=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/shibaura-path.mjs',import.meta.url))]));
const positions=name=>{
  const mesh=doc.meshes.find(m=>m.name===name),prim=mesh.primitives[0];
  assert.ok(Number.isInteger(prim.attributes.COLOR_0));
  const attr=doc.accessors[prim.attributes.POSITION],view=doc.bufferViews[attr.bufferView];
  assert.equal(attr.componentType,5126);
  assert.equal(view.byteStride??12,12);
  return new Float32Array(glb.buffer,glb.byteOffset+end+8+(view.byteOffset??0)+(attr.byteOffset??0),3*attr.count);
};

test('Shibaura approach: two swept carriageways track the existing rail alignment through the crossing',()=>{
  const points=positions('Loop'),keys=new Set();
  for(let i=0;i<points.length;i+=3)keys.add(points.slice(i,i+3).join());
  const arc=path.frames.slice(3560-path.first,4450-path.first);
  for(const axis of [0,1]){
    const vals=arc.map(p=>p[axis]),diameter=Math.max(...vals)-Math.min(...vals);
    assert.ok(diameter>250&&diameter<280,String(diameter));
  }
  const rise=arc.at(-1)[2]-path.frames[3300-path.first][2];
  assert.ok(rise>29&&rise<33);
  for(let s=path.first;s<=path.last;s+=5){
    const [x,y,z,r,sep]=path.frames[s-path.first];
    assert.equal(z,yuriHeight(s));
    for(const sign of [-1,1]){
      const d=sign*(sep+1.875+8.12);
      const edge=Float32Array.of(x-d*Math.sin(r),z-.46,-y-d*Math.cos(r));
      assert.ok(keys.has(edge.join()),'missing outside pavement edge at '+s+' m');
    }
  }
});

test('Shibaura: office, pontoon and a single generic launch align with the reference photographs',()=>{
  assert.deepEqual(doc.nodes.map(n=>n.name).sort(),['Hydrofoil','Loop','Office','Pontoon']);
  const centre=project(139.7564,35.63735);
  assert.deepEqual(path.base,centre);
  function near(name,lon,lat,tolerance){
    const points=positions(name),p=project(lon,lat);
    let min=Infinity;
    for(let i=0;i<points.length;i+=3){
      min=Math.min(min,Math.hypot(centre.x+points[i]-p.x,centre.z+points[i+2]-p.z));
    }
    assert.ok(min<tolerance,name+' '+min);
  }
  near('Office',139.753314,35.636407,7);
  near('Pontoon',139.753749,35.636808,3);
  near('Pontoon',139.754570,35.636551,5);
  near('Hydrofoil',139.7541618,35.6365418,2);
  near('Hydrofoil',139.7544461,35.6364503,2);
});

test('Shibaura: tide affects the shore and track together, while the floating platform and ship stay at water level',()=>{
  const root=new T.Group(),model=new T.Group();
  for(const {name} of doc.nodes){
    const mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(positions(name),3)));
    mesh.name=name;model.add(mesh);
  }
  const layer=shibauraLayer(T,root,model,{});
  layer.update(true,path.base,1.4,1);
  for(const o of model.children)assert.equal(o.position.y,['Loop','Office'].includes(o.name)?-1.4:0);
  layer.update(false,path.base,-.6,.5);
  assert.equal(model.visible,false);
  layer.dispose();
  assert.equal(root.children.length,0);
});
