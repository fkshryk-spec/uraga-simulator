import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {fitSternPaint,sternLayout} from '../src/stern-paint.js';
import {applyWinterMarkings} from '../src/winter-markings.js';
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
async function load(path){
  const b=readFileSync(new URL('../assets/'+path+'.glb',import.meta.url));
  return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene;
}
test('Only existing five low-contrast transom masks, nine samples per glyph on actual hulls',async()=>{
  const saved=globalThis.document;
  try{
    const context=new Proxy({canvas:{width:1024,height:256}},{get:(t,k)=>t[k]??(()=>{})});
    globalThis.document={createElement:()=>({getContext:()=>context})};
    let samples=0;
    for(const id of ['escort133','escort','escort161','escort197','escort248']){
      const body=await load('fleet/'+id),mesh=body.children[0],spec=ships[id];
      mesh.material.side=T.DoubleSide;
      fitSternPaint(T,body,spec);fitSternPaint(T,body,spec);
      assert.equal(body.children.length,2);
      const mark=body.children[1],layout=sternLayout(id,'TEST');
      assert.ok(mark.userData.lettering);
      assert.equal(mark.material.color.getHex(),layout.colour);
      body.updateMatrixWorld(true);
      for(let j=0;j<layout.count;j++)for(const dx of [-.5,0,.5])for(const dy of [-.5,0,.5]){
        const x=(j-(layout.count-1)/2)*layout.pitch+dx*layout.size;
        const p=mark.localToWorld(new T.Vector3(x,dy*layout.size,0));
        const hit=new T.Raycaster(p,new T.Vector3(0,0,-1)).intersectObject(mesh,false)[0];
        assert.ok(Math.abs(hit.distance-.032)<.001);
        samples++;
      }
    }
    assert.equal(samples,18*9);
    for(const id of ['escort150','escort190','transport80','transport120','container','usCarrier']){
      const body=new T.Group();body.add(new T.Mesh());
      fitSternPaint(T,body,ships[id]);
      assert.equal(body.children.length,1);
    }
  }finally{globalThis.document=saved;}
});
test('Base and packed hull omit the former bow paint on both sides',async()=>{
  const packed=(await load('fleet/escort')).children[0].geometry;
  const base=makeBoat('escort').children[0].geometry;
  for(const g of [base,packed]){
    const {position:p}=g.attributes;
    let count=0;
    for(let i=0;i<p.count;i++){
      // Avoid fittings and the upper hull knuckle above the paint band.
      if(p.getY(i)>2.1&&p.getY(i)<4&&p.getZ(i)<-58&&p.getZ(i)>-64&&Math.abs(p.getX(i))<6)count++;
    }
    assert.equal(count,0);
  }
});
test('Existing visitor aft paint is retained separately from the hidden forward numerals',async()=>{
  const scene=await load('harbor/visit-fleet');
  for(const [length,key] of [[133,0x697883],[151,0x63707e]]){
    const rgb=[16,8,0].map(s=>(((key>>s)&255)/255)**2.2);
    const match=g=>{
      const {position:p,color:c}=g.attributes;
      let fore=0,aft=0;
      for(const i of g.index.array){
        if(p.getY(i)<1.8||p.getY(i)>8.6||![c.getX(i),c.getY(i),c.getZ(i)].every((a,j)=>Math.abs(a-rgb[j])<.0012))continue;
        if(p.getZ(i)>length*.48)aft++;
        if(p.getZ(i)<-length*.33)fore++;
      }
      return {fore,aft};
    };
    const ship=scene.children.find(m=>m.isMesh&&match(m.geometry).aft>500);
    const before=match(ship.geometry);
    assert.ok(before.fore&&before.aft);
    applyWinterMarkings(T,ship);
    assert.deepEqual(match(ship.geometry),{fore:0,aft:before.aft});
  }
});
