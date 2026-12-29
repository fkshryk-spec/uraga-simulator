import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {nagoyaScene,pools,crossings,aprons} from '../src/irago-waterfront.js';
import chart from '../data/irago.json' with {type:'json'};
import works from '../assets/nagoya/works.json' with {type:'json'};

const glb=fs.readFileSync(new URL('../assets/nagoya/harbor.glb',import.meta.url));
const end=20+glb.readUInt32LE(12);
const doc=JSON.parse(glb.toString('utf8',20,end));
const bounds=name=>doc.accessors[doc.meshes.find(m=>m.name===name).primitives[0].attributes.POSITION];
const land=chart.polygons.map(p=>p.map(([x,y])=>project(x,y)));
function dry({x,z}){
  return land.some(p=>{
    let inside=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];
      if((a.z>z)!==(b.z>z)&&x<a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z))inside=!inside;
    }
    return inside;
  });
}
test('Nagoya Port: vehicle aprons, mapped chimneys, tank centres and six gantries stay on the playable land',()=>{
  assert.deepEqual(new Set(pools.map(p=>p[0])),new Set(['kinjo','shinpo']));
  for(const [key,lon,lat,deg,w,d] of pools){
    const p=project(lon,lat),a=deg*Math.PI/180;
    for(let u=-.5;u<=.5;u+=.125)for(let v=-.5;v<=.5;v+=.125){
      const x=p.x+u*w*Math.cos(a)-v*d*Math.sin(a);
      const z=p.z-u*w*Math.sin(a)-v*d*Math.cos(a);
      assert.ok(dry({x,z}),key+' '+lon+' '+lat);
    }
  }
  for(const group of Object.values(works))for(const [lon,lat] of group)assert.ok(dry(project(lon,lat)));
  assert.equal(works.tank.length,165);
  assert.equal(works.crane.length,6);
  for(const line of aprons)for(const [a,b] of line){
    const q=project(a,b);
    assert.ok(land.some(r=>r.some((p,i)=>{
      const n=r[(i+1)%r.length],u=n.x-p.x,v=n.z-p.z;
      const f=Math.max(0,Math.min(1,((q.x-p.x)*u+(q.z-p.z)*v)/(u*u+v*v||1)));
      return Math.hypot(p.x+f*u-q.x,p.z+f*v-q.z)<1;
    })),a+' '+b);
  }
});
test('Packaged Nagoya scene receives the shared Three namespace without minifier collisions',async()=>{
  const dir=new URL('../docs/areas/',import.meta.url);
  const files=fs.readdirSync(dir).filter(s=>/^nagoya-scene-[a-f0-9]{16}\.js$/.test(s));
  assert.equal(files.length,1);
  const document={currentScript:{}};
  vm.runInNewContext(fs.readFileSync(new URL(files[0],dir),'utf8'),{document},{timeout:1000});
  const scene=new T.Scene();
  const pack=await document.currentScript.areaData(T,{scene,loadSurface:()=>({}),decode:async meta=>{
    assert.match(meta.file,/^areas\/nagoya-harbor-[a-f0-9]{16}\.js$/);
    assert.ok(fs.existsSync(new URL(meta.file,new URL('../docs/',import.meta.url))));
    return new T.Group();
  }});
  assert.equal(scene.children.length,1);
  pack.dispose();assert.equal(scene.children.length,0);
});
test('Three cable-stayed crossings have the published principal dimensions and two western decks',()=>{
  assert.deepEqual(crossings.map(b=>b[0]),['West','West','Central','East']);
  for(const [name,h] of [['West',127],['Central',195],['East',130]]){
    const {min,max}=bounds(name);
    assert.ok(Math.abs(max[1]-h)<1.1);
    assert.equal(max[0]-min[0],crossings.find(b=>b[0]===name)[4]);
  }
  assert.ok(Math.abs(bounds('Tower').max[1]-86.75)<.02);
});
test('Vehicle LOD, synchronized central bridge lights, terrain replacement and disposal',()=>{
  const scene=new T.Scene(),model=new T.Group(),land=scene.userData.coastalLand={ground:()=>2.65};
  for(const {name,mesh:i} of doc.nodes){
    const attr=doc.accessors[doc.meshes[i].primitives[0].attributes.POSITION],v=doc.bufferViews[attr.bufferView];
    const array=new Float32Array(glb.buffer,glb.byteOffset+end+8+(v.byteOffset??0)+(attr.byteOffset??0),3*attr.count);
    const node=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(array,3)));
    node.name=name;model.add(node);
  }
  const pack=nagoyaScene(T,scene,model,{});
  const north=project(136.8458,35.0354);
  pack.update(true,north,0,1,false,project);
  const parts=scene.children[0].children;
  assert.ok(parts.some(m=>m.visible&&m.name==='Ise · Auto'));
  assert.equal(parts.filter(m=>m.isSprite&&m.visible).length,3);
  assert.ok(land.iragoOccupied(...Object.values(project(...works.tank[0]))));
  for(const m of parts)if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  pack.update(true,project(136.86029,35.0534),.05,4,false,project);
  assert.equal(parts.filter(m=>m.isSprite&&m.visible).length,0);
  assert.ok(parts.some(m=>m.visible&&m.name==='Ise · DistantAuto'));
  pack.update(false,north,1,5,false,project);
  assert.equal(scene.children[0].visible,false);
  assert.equal(land.iragoOccupied,undefined);
  pack.dispose();assert.equal(scene.children.length,0);
});
