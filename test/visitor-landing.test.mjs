import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {visitorEdge} from '../src/visitor-edge.js';
import {landingPose} from '../src/verny.js';
import front from '../data/uraga-front.json' with {type:'json'};

test('the replacement is confined to the matching shoreline in either direction',()=>{
  const edges=front.segments.filter(e=>visitorEdge(...e));
  assert.equal(edges.length,1);
  const [[x,z,u,v]]=edges;
  assert.ok(visitorEdge(u,v,x,z));
  assert.ok(!visitorEdge(x,z,u+3,v));
});

test('real landing and facade packs round-trip through the viewer and ramp ends meet both levels',async()=>{
  const hook=registerHooks({resolve(id,ctx,next){
    return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
  }});
  const {modelRuntime}=await import('../src/model-runtime.js');
  hook.deregister();
  const runtime=modelRuntime(T,{});
  for(const name of ['visitor-landing','landing-facade']){
    const glb=readFileSync(new URL('../assets/harbor/'+name+'.glb',import.meta.url));
    const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.match(doc.asset.generator,/Blender/);
    assert.equal(doc.images?.length??0,0);
    const root=await runtime.decode(null,()=>gzipSync(packGeometry(glb),{level:9}).toString('base64'));
    root.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.color)});
    if(name==='landing-facade')continue;
    const ramp=root.getObjectByName('Gangway'),deck=root.getObjectByName('Float'),piles=root.getObjectByName('FixedPiles');
    for(const level of [-1,0,.8,1.85]){
      const pose=landingPose(level,3000,.35);
      root.position.y=-level;
      deck.position.y=pose.deck;
      ramp.rotation.x=pose.ramp;
      root.updateMatrixWorld(true);
      const head=ramp.localToWorld(new T.Vector3());
      const foot=ramp.localToWorld(new T.Vector3(0,0,-12.4));
      assert.ok(Math.abs(head.y-(2.26-level))<.001);
      assert.ok(Math.abs(foot.y-(.99+deck.getWorldPosition(new T.Vector3()).y))<.001);
      assert.ok(Math.abs(piles.getWorldPosition(new T.Vector3()).y+level)<.001);
      assert.ok(Math.abs(deck.getWorldPosition(new T.Vector3()).y)<=.046);
    }
  }
});
