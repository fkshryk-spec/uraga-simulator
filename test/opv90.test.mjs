import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as THREE from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import lengths from '../data/ship-lengths.json' with {type:'json'};
import {sourceLedger} from '../src/ship-sources.js';
import {performanceTrials} from '../src/performance-card.js';
import {shipHeight} from '../src/ship-height.js';
import {bridgeLook,bridgePose} from '../src/bridge-camera.js';
import {orders} from '../src/orders.js';
import {contactSection,waterline} from '../src/hull-gap.js';
import {mountFleet} from '../src/fleet-model.js';

const p=ships.opv90;
test('90 m patrol vessel · published dimensions, estimated draft, model bridge',()=>{
  assert.equal(p.name,'哨戒艦 90.5m級');
  assert.deepEqual([p.length,p.beam,p.draft,p.draftEstimate,p.displacementTons],[90.5,13.5,3.8,true,2000]);
  assert.deepEqual([p.propulsion,p.shafts,p.shiftDelay,p.handlingEstimate],['diesel-cpp',2,0,true]);
  const entry=sourceLedger.vessels.opv90;
  assert.equal(entry.name[0],p.name);
  assert.equal(lengths.main.opv90.length,p.length);
  assert.equal(lengths.main.opv90.url,entry.refs[0].url);
  for(const r of entry.refs){
    assert.match(r.url,/^https:\/\//);
    assert.doesNotMatch([r.title,r.scope,entry.name,entry.note].flat().join(' '),/spey|medway|スペイ|P234/i);
  }
  const b=bridgePose(p,bridgeLook());
  assert.deepEqual([b.x,b.y,b.z],[0,16.2,-20.4]);
  assert.deepEqual(shipHeight(p),{height:38.1,verified:false,source:'model'});
  assert.equal(Math.max(...orders(p).ahead.map(o=>o.v)),24);
  assert.equal(Math.min(...orders(p).astern.map(o=>o.v)),-8);
});
test('90 m patrol vessel · open-water simulation regression, not sea trials',()=>{
  const {turn,stop12,stopMax}=performanceTrials(p);
  assert.equal(turn.knots,12);
  assert.equal(turn.angle,30);
  const close=(v,t)=>assert.ok(Math.abs(v-t)<.1,v+' should be near '+t);
  close(turn.advance,152.75);close(turn.transfer,83.84);close(turn.tactical,182.38);
  close(stop12.metres,116.36);close(stop12.seconds,34.21);
  close(stopMax.metres,352.18);close(stopMax.seconds,56.53);
});
test('90 m patrol vessel · both precalculated sections match model at 1 m above water',async()=>{
  const hooks=registerHooks({resolve(id,ctx,next){
    return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
  }});
  const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js').finally(()=>hooks.deregister());
  const raw=readFileSync(new URL('../assets/fleet/opv90.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
  const geometry=mountFleet(THREE,scene),bounds=geometry.boundingBox;
  assert.ok(Math.abs(bounds.max.y-shipHeight(p).height)<1e-4);
  assert.ok(Math.abs(bounds.max.z-bounds.min.z-p.length)<1e-4);
  assert.ok(Math.abs(bounds.max.x-bounds.min.x-p.beam)<1e-4);
  const shape=waterline(new THREE.Mesh(geometry),p.length),saved=contactSection(p);
  for(const side of ['left','right']){
    assert.equal(saved[side].length,401);
    for(let i=0;i<=400;i++)assert.ok(Math.abs(shape[side][i]-saved[side][i])<.00005);
  }
});
