import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {apparentAir} from '../src/flag-fabric.js';
import {drawRouteFlags} from '../src/route-flags.js';
import {bareStaff,sternColours} from '../src/stern-colours.js';

function load(key){
  const b=readFileSync(new URL('../assets/fleet/'+key+'.glb',import.meta.url));
  const end=20+b.readUInt32LE(12),d=JSON.parse(b.toString('utf8',20,end));
  const prim=d.meshes[0].primitives[0],g=new T.BufferGeometry();
  function get(id){
    const a=d.accessors[id],v=d.bufferViews[a.bufferView];
    const type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const n=a.type==='VEC3'?3:1;
    return new T.BufferAttribute(new type(b.buffer,b.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n);
  }
  g.setAttribute('position',get(prim.attributes.POSITION));
  if(prim.indices!=null)g.setIndex(get(prim.indices));
  return g;
}
test('Wind from true north and own ground motion combine in hull axes, including reversal and drift',()=>{
  const own={x:0,z:0,heading:0,speed:6},sim={own};
  const air=()=>apparentAir(sim,own,{wind:6,from:0});
  assert.equal(air().z,1);assert.equal(air().ms,12);
  own.speed=-6;
  assert.equal(air().strength,0);
  own.speed=0;own.heading=Math.PI/2;
  assert.equal(air().x,1);
  sim.groundVx=8;sim.groundVz=0;
  assert.equal(air().ms,10);assert.equal(air().z,.8);
  assert.equal(apparentAir(sim,{dx:3,dz:4,giveWayFactor:.5}).ms,2.5);
  assert.equal(apparentAir(sim,{dx:3,dz:4,line:true,wait:5}).ms,0);
});
test('Known baked cloth triangles are replaced once, with no mutation of base geometry',()=>{
  for(const [key,q] of [['escort',72*48],['escort161',48*32]]){
    const g=load(key),before=g.index.array.slice(),trim=bareStaff(T,g,key);
    assert.equal(before.length-trim.index.count,6*q);
    assert.deepEqual(g.index.array,before);
    assert.equal(trim.attributes.position,g.attributes.position);
    assert.equal(bareStaff(T,trim,key),trim);
    assert.equal(bareStaff(T,g,key),trim);
    assert.equal(bareStaff(T,new T.BoxGeometry(),key),null);
  }
});
test('Signal, pilot, stern and full dress share apparent direction, pinned edges and static GPU buffers',()=>{
  const prior=globalThis.document;
  try{
    const ctx=new Proxy({},{get:()=>()=>{}});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    const spec=ships.container,body=new T.Group();
    body.userData={length:spec.length,beam:spec.beam};
    body.add(new T.Mesh(load('cargo')));
    const groups=new Map([['own-'+spec.model,body]]);
    const sim={own:{spec,heading:0,speed:6,x:0,z:0},time:1,epoch:Date.parse('2027-01-01T00:00:00Z'),
      portHoist:{flags:'1S'},showIntentFlag:true,pilotStation:{},dressScene:'review'};
    const draw=(x,low=false)=>drawRouteFlags(T,sim,groups,1,false,[],{wind:8,from:90,eye:{x,z:0},low});
    draw(10);
    const signals=body.getObjectByName('routeHoist').children[2],pilot=body.getObjectByName('pilotHoist').children[2];
    const stern=body.getObjectByName('sternCloth'),dress=body.getObjectByName('signalCloth');
    const panels=[signals,pilot,stern,dress];
    function uniforms(panel){
      const s={uniforms:{},vertexShader:'#include <begin_vertex>'};
      panel.material.onBeforeCompile(s);
      assert.ok(s.vertexShader.includes('transformed.xz'));
      return s.uniforms;
    }
    const near=panels.map(uniforms);
    for(const [i,p] of panels.entries()){
      const {stream}=near[i],mirror=i===1?-1:1;
      assert.ok(Math.abs(stream.value.x+.8*mirror)<1e-7&&Math.abs(stream.value.y-.6*mirror)<1e-7);
      assert.ok(stream.value.w>0);
      assert.equal(p.geometry.attributes.fly.getX(0),0);
    }
    const counts=()=>[signals,pilot,stern].map(p=>p.geometry.attributes.position.count).concat(dress.geometry.drawRange.count);
    assert.deepEqual(counts(),[27,48,40,36*5*6]);
    sim.time+=.1;draw(10);
    for(const [i,p] of panels.entries()){
      assert.ok(near[i].clothPhase.value.x>0);
      assert.equal(p.geometry.attributes.position.version,0);
    }
    draw(670);
    assert.deepEqual(counts(),[4,12,4,36*6]);
    assert.ok(near.every(u=>u.stream.value.w===0));
    draw(10,true);
    assert.deepEqual(counts(),[4,12,4,36*6]);
    draw(10);
    assert.deepEqual(counts(),[27,48,40,36*5*6]);
    for(const key of ['usCarrier','battleship223','liner1912','opv90']){
      sim.own.spec=ships[key];
      sternColours(T,body,sim,apparentAir(sim,sim.own),1);
      assert.equal(stern.parent.visible,false);
    }
  }finally{globalThis.document=prior;}
});
