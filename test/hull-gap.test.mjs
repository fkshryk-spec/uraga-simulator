import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {mountFleet} from '../src/fleet-model.js';
import {hullGap,bindHullSection,fenderLayout} from '../src/hull-gap.js';
import ships from '../data/ships.json' with {type:'json'};

const hooks=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hooks.deregister();
const b=()=>({x:0,z:0,heading:0,spec:ships.coastal499});
const edge=(side=-1,span=1127,d=6.67)=>({x:side*d,z:-span/2,u:side*d,v:span/2,nx:-side,nz:0});
const close=(x,y,tol=.0001)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<tol,x+' / '+y);

test('Tatsumi 499: static GLB sections match independent ray intersections and reveal overlap at a 67 cm box gap',async()=>{
  const boat=b(),body=makeBoat('coastal499',75,12);
  bindHullSection(boat,body);
  const baseline=hullGap(boat,-1,[edge()]);
  assert.equal(baseline.source,'mesh');
  const glb=readFileSync(new URL('../assets/fleet/coastal499.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
  body.children[0].geometry=mountFleet(T,scene);
  body.updateMatrixWorld(true);
  bindHullSection(boat,body);
  const material=body.children[0].material;
  const prev=material.side;
  try{
    material.side=T.DoubleSide;
    for(const side of [-1,1]){
      const range=hullGap(boat,side,[edge(side)]);
      const ray=new T.Raycaster();
      for(const [label,fore] of [['bow',31.5],['mid',0],['stern',-31.5]]){
        ray.set(new T.Vector3(side*6.67,1,-fore),new T.Vector3(-side,0,0));
        close(range[label],ray.intersectObject(body.children[0],false)[0].distance);
      }
      close(range.mid,.786,.005);
      close(range.fender,-.069,.005);
      assert.ok(range.bow>range.stern&&range.stern>range.mid);
      const fallback=hullGap(boat,side,[edge(side)],true);
      assert.equal(fallback.source,'box');
      close(fallback.mid,.67);
      close(fallback.fender,.67-.855);
    }
  }finally{material.side=prev;}
  bindHullSection(boat,null);
  assert.equal(hullGap(boat,-1,[edge()]).source,'profile');
});

test('Fixed fender faces use the renderer spacing and reach, on both orientations',()=>{
  const boat=b();
  for(const [len,form,reach] of [[70,'cylinder',.91],[120,'V',.89],[300,'cell',.855]]){
    const wall=edge(1,len,8);
    assert.equal(fenderLayout(wall,75).form,form);
    for(const e of [wall,{...wall,z:wall.v,v:wall.z}]){
      const g=hullGap(boat,1,[e],true);
      close(g.mid,2);
      close(g.fender,2-reach);
    }
  }
});

test('No phantom ship or fender at the end of the berth, behind the wall or across a perpendicular face',()=>{
  const boat=b(),wall={...edge(-1,110),v:0};
  const q=hullGap(boat,-1,[wall]);
  assert.equal(q.stern,null);
  assert.ok(q.bow>q.mid);
  assert.equal(hullGap(boat,1,[wall]).mid,null);
  const short={...wall,v:-36};
  assert.equal(hullGap(boat,-1,[short]).fender,null);
  const cross={x:-40,z:20,u:40,v:20,nx:0,nz:-1};
  assert.equal(hullGap(boat,-1,[cross]).fender,null);
  assert.equal(hullGap(boat,-1,[{...wall,nx:-1}]).bow,null);
});

test('Oblique parallel approach projects each section separately and keeps box physics independent of camera detail',()=>{
  const boat=b(),e=edge(-1,300,15);
  boat.heading=.08;
  const raw=hullGap(boat,-1,[e],true);
  close(raw.bow,15/Math.cos(.08)+31.5*Math.tan(.08)-6);
  close(raw.stern,15/Math.cos(.08)-31.5*Math.tan(.08)-6);
  bindHullSection(boat,makeBoat('coastal499',75,12));
  assert.deepEqual(hullGap(boat,-1,[e],true),raw);
});
