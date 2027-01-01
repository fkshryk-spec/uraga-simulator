import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as THREE from '../vendor/three.module.min.js';
import {packGeometry} from '../build-meshopt.mjs';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,stepBoat,setCruise,KNOT,rudderRange} from '../src/dynamics.js';
import {commandHelm,commandSpeed,orders} from '../src/orders.js';
import {situations,startSim} from '../src/simulation.js';
import {historicWarship,excluded} from '../src/passage-rules.js';
import {civilianContact} from '../src/merchant-port.js';
import {performanceTrials} from '../src/performance-card.js';
import {sourceLedger} from '../src/ship-sources.js';
import {mountFleet} from '../src/fleet-model.js';

const spec=ships.historic263;
test('historical 263 m ship starts on Uraga north and stays out of overseas and civil traffic',()=>{
  assert.deepEqual(situations.historic263,[spec.appearance,139.781,35.218,0,12]);
  const s=startSim(ships,{features:[]},{},'historic263');
  assert.equal(s.own.spec,spec);
  assert.equal(s.mode,'north');
  assert.ok(historicWarship(spec));
  assert.ok(excluded('miami','historic263'));
  assert.ok(!civilianContact({spec}));
  const refs=sourceLedger.vessels.historic263.refs;
  assert.equal(refs.length,1);
  assert.equal(refs[0].title[0],'公表諸元');
  assert.equal(refs[0].url,undefined);
});
test('linked four-shaft order, 35 degree main rudder, gradual yaw and residual yaw',()=>{
  const b=setCruise(createBoat(spec),26);
  assert.equal(rudderRange(spec),35);
  assert.ok(orders(spec,26).angles.includes(35));
  commandHelm(b,-35);
  let maximum=0;
  for(let i=1;i<=6000;i++){
    stepBoat(b,1/60);
    if(i===300)assert.ok(Math.abs(b.heading)<Math.PI/180);
    if(i===1200)assert.ok(b.heading<-.15);
    maximum=Math.max(maximum,Math.abs(b.turnHeel)*180/Math.PI);
  }
  assert.ok(maximum>8.8&&maximum<=9.01);
  assert.ok(Math.abs(b.x+640)<4);
  assert.ok(b.speed<24*KNOT);
  const h=b.heading;
  commandHelm(b,0);commandSpeed(b,0);
  for(let i=0;i<1200;i++)stepBoat(b,1/60);
  assert.equal(b.shaftLoads.length,4);
  assert.equal(b.shaftLoads[0],b.shaftLoads[3]);
  assert.ok(b.shaftLoads[0]>b.shaftLoads[1]);
  assert.ok(b.heading<h-.3);
  const {turn}=performanceTrials(spec);
  assert.equal(turn.knots,26);
  assert.equal(turn.angle,35);
  assert.ok(Math.abs(turn.advance-589)<2);
  assert.ok(Math.abs(turn.tactical-640)<2);
});
test('Blender ship loads through the shipped mesh compressor and fleet loader',async()=>{
  const hook=registerHooks({resolve(id,ctx,next){
    return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
  }});
  const {modelRuntime}=await import('../src/model-runtime.js');
  hook.deregister();
  const glb=readFileSync(new URL('../assets/fleet/historic263.glb',import.meta.url));
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.match(doc.asset.generator,/Blender/);
  assert.equal(doc.animations?.length??0,0);
  const runtime=modelRuntime(THREE,{});
  const root=await runtime.decode(null,()=>gzipSync(packGeometry(glb),{level:9}).toString('base64'));
  const mesh=mountFleet(THREE,root);
  const ext=mesh.boundingBox.getSize(new THREE.Vector3());
  assert.ok(Math.abs(ext.x-38.9)<.02&&Math.abs(ext.z-263)<.02);
  assert.ok(Math.abs(mesh.boundingBox.min.y+10.4)<.02&&Math.abs(mesh.boundingBox.max.y-43.7)<.02);
  mesh.dispose();
});
