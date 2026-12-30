import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {landingAt} from '../src/coastal-berth.js';

const resolver=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {rigCrew}=await import('../src/crew-model.js');
const {lineEnds,leadPlan,bollardLayout}=await import('../src/quay-fittings.js');
resolver.deregister();

const data=readFileSync(new URL('../assets/crew/mooring.glb',import.meta.url));
const load=()=>new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
test('Blender exports both high-visibility outfits and a 44 mm line, without external files',async()=>{
  const {scene,asset,parser}=await load();
  assert.match(asset.generator,/Blender/);
  assert.ok(parser.json.buffers.every(buffer=>!buffer.uri)&&!parser.json.images);
  for(const part of ['DeckHelmet','QuayHelmet','DeckVest','QuayVest','Glove','Boot','Serving']){
    const g=scene.getObjectByName(part).geometry;
    assert.equal(g.attributes.position.count,g.attributes.color.count);
  }
  const p=scene.getObjectByName('Hawser44').geometry.attributes.position;
  let r=0;
  for(let j=0;j<p.count;j++)r=Math.max(r,Math.hypot(p.getX(j),p.getZ(j)));
  assert.ok(Math.abs(2*r-.044)<1e-7);
});
test('Chiba 499 GT handover follows the simulation clock and settles both eyes around their posts',async()=>{
  const sim=startWest(ships,'chiba','coastal499','archive',127);
  const crew=rigCrew(T,(await load()).scene),root=crew.root;
  sim.mooring=landingAt(sim);sim.tieSince=0;
  const ends=lineEnds(sim.own,sim.mooring,0);
  const frame=t=>{sim.time=1.5+t;crew.update(sim,sim.mooring,ends,1);root.updateMatrixWorld(true);};
  const people=root.children.filter(child=>child.isGroup);
  const lines=root.children.filter(child=>child.name==='Hawser44');
  assert.equal(people.length,4);assert.equal(lines.length,4);
  frame(-1.5);
  const initial=people[0].getObjectByName('Glove').position.clone();
  frame(1.4);
  const raised=people[0].getObjectByName('Glove').position.clone();
  assert.ok(raised.distanceTo(initial)>.4);
  frame(1.4);assert.ok(people[0].getObjectByName('Glove').position.equals(raised));
  frame(2.18);
  for(const i of [0,1]){
    const {shore}=ends[i],g=lines[2*i+1].geometry;
    assert.ok(g.boundingSphere.center.y>shore.y+.4);
  }
  frame(4.6);
  for(const i of [0,1]){
    const {shore}=ends[i],g=lines[2*i+1].geometry.attributes.position;
    for(let k=0;k<g.count;k++){
      const world=new T.Vector3().fromBufferAttribute(g,k).applyMatrix4(root.matrixWorld);
      const r=Math.hypot(world.x-shore.x,world.z-shore.z);
      assert.ok(r>.23&&r<.29);assert.ok(Math.abs(world.y-shore.y)<.023);
    }
  }
  for(const obj of lines)assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
  sim.mooring=null;crew.update(sim,null,null,1);assert.equal(root.visible,false);crew.dispose();
});

test('投げ綱、巻き取り、潮位調整は時刻と繰出量に追従し、作業終了時に装具を隠す',async()=>{
  const sim=startWest(ships,'chiba','coastal499','archive',127);
  const crew=rigCrew(T,(await load()).scene),root=crew.root;
  sim.mooring=landingAt(sim);sim.mooring.work={start:0,offset:0,drop:1.05};
  const ends=lineEnds(sim.own,sim.mooring,0),plan=leadPlan(sim.own,sim.mooring,ends,0);
  const frame=t=>{sim.time=t;crew.update(sim,sim.mooring,ends,1,plan);root.updateMatrixWorld(true);};
  frame(.78);
  const drum=root.getObjectByName('WinchDrum'),pouch=root.getObjectByName('MessengerPouch');
  assert.ok(drum&&pouch.visible);
  assert.ok(pouch.position.y>ends[0].ship.y);
  frame(3.7);assert.ok(!pouch.visible);assert.equal(drum.rotation.y,0);
  frame(4.85);assert.ok(drum.rotation.y>2);
  frame(33);const before=drum.rotation.y;
  sim.mooring.work.paid=.1;sim.mooring.work.tending=true;frame(34);
  assert.ok(drum.rotation.y<before);
  for(const mesh of root.children.filter(q=>q.name==='Hawser44'&&q.visible))
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  sim.mooring=null;crew.update(sim,null,null,1);assert.ok(!root.visible);crew.dispose();
});

test('岸壁長で係船柱の間隔を分け、目差し係留の配置は変えない',()=>{
  const layout=(u,raftId)=>bollardLayout({x:0,z:0,u,v:0,raftId});
  assert.ok(layout(84).spacing<layout(150).spacing);
  assert.ok(layout(150).spacing<layout(600).spacing);
  assert.equal(layout(84,'side').count,Math.round(84/17));
});
