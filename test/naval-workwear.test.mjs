import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {navalOutfit,navalWorkwear} from '../src/naval-workwear.js';
import {startWest} from '../src/western.js';
import {landingAt} from '../src/coastal-berth.js';

const resolver=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {lineEnds}=await import('../src/quay-fittings.js');
const {rigCrew}=await import('../src/crew-model.js');
resolver.deregister();
async function load(id){
  const buf=readFileSync(new URL('../assets/'+id+'.glb',import.meta.url));
  return (await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'')).scene;
}
test('Only contemporary domestic escorts use the new line-handler outfit',()=>{
  assert.deepEqual(Object.keys(ships).filter(k=>navalWorkwear(ships[k])).sort(),
    ['escort','escort133','escort150','escort161','escort190','escort197','escort248']);
});
test('Crew switches between deck uniforms without changing pier handlers, gear or the shared GLB',async()=>{
  const sim=startWest(ships,'chiba','coastal499','archive',127);
  const model=rigCrew(T,await load('crew/mooring')),face=landingAt(sim),ends=lineEnds(sim.own,face,0);
  const deck=model.root.getObjectByName('Deck'),quay=model.root.getObjectByName('Quay');
  const base=deck.getObjectByName('Thigh').geometry;
  assert.equal(base,quay.getObjectByName('Thigh').geometry);
  const civilian=sim.own.spec;
  sim.own.spec=ships.escort150;model.update(sim,face,ends,1);
  assert.equal(quay.getObjectByName('Thigh').geometry,base);
  for(const part of ['DeckSleeve','DeckCuff','DeckVest','TrouserSeat','Thigh','Shin']){
    const mesh=deck.getObjectByName(part);
    assert.ok(mesh.material.map?.isDataTexture);
    assert.equal(mesh.material.map.generateMipmaps,true);
    assert.ok(mesh.geometry.attributes.uv.array.every(x=>x>=0&&x<=1));
  }
  for(const part of ['Boot','Glove','DeckHelmet'])assert.equal(deck.getObjectByName(part).material.map,null);
  sim.own.spec=civilian;model.update(sim,face,ends,1);
  assert.equal(deck.getObjectByName('Thigh').geometry,base);
  assert.equal(deck.getObjectByName('Thigh').material.map,null);
  model.dispose();
});
test('Y4 handlers and flight technicians get cloth UVs, never the historical launch or tug',async()=>{
  const outfit=navalOutfit(T);
  for(const file of ['harbor/winter-tools','harbor/visit-launch','vehicles/deckair']){
    const scene=await load(file);
    for(const part of scene.children){
      const original=part.geometry;
      const changed=outfit.fit(part);
      assert.equal(changed,['Handler','Sleeves','deckTechnician'].includes(part.name));
      if(!changed){assert.equal(part.geometry,original);continue;}
      assert.notEqual(part.geometry,original);
      const uv=part.geometry.attributes.uv;
      assert.ok(uv.array.every(v=>v>=0&&v<=1));
      const u=uv.array.filter((_,i)=>i%2===0);
      assert.ok(u.includes(.75)&&u.some(v=>v<.5));
      for(let i=0;i<u.length;i+=3)assert.ok(u.slice(i,i+3).every(v=>(v<.5)===(u[i]<.5)));
    }
  }
  outfit.dispose();
});
