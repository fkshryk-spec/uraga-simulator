import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {merchantRoutes,situations} from '../src/simulation.js';
import {dockingGear,dockingOrder,dockingStep,setDocking} from '../src/docking-drive.js';
import {performanceTrials,performanceCard} from '../src/performance-card.js';
import {sourceLedger,modelFigures} from '../src/ship-sources.js';
import {createBoat} from '../src/dynamics.js';
import {bridgePose,bridgeLook} from '../src/bridge-camera.js';
import {lineEnds} from '../src/line-stations.js';
import {contactSection,waterline} from '../src/hull-gap.js';
import {mountFleet} from '../src/fleet-model.js';
import {positionMessage,positionReport} from '../src/ghost-session.js';
const spec=ships.izu118;
test('Izu island freighter · public figures, trial estimates and regular civilian starts',()=>{
  assert.deepEqual([spec.length,spec.beam,spec.draft,spec.gt,spec.containerCount,spec.serviceKnots],[118,17,5.4,6099,38,20]);
  assert.equal(spec.maxKnots,spec.serviceKnots);
  assert.equal(spec.handlingEstimate,true);
  assert.equal(spec.draftSource,sourceLedger.vessels.izu118.refs[0].url);
  assert.match(modelFigures('izu118'),/6099 GT/);
  assert.match(performanceCard(spec),/電動アジマス/);
  const cases=merchantRoutes.filter(r=>r.key==='izu118');
  assert.deepEqual(cases.map(r=>r.route),['north','south','inbound','outbound']);
  for(const c of cases)assert.equal(situations[c.scenario][0],'izu118');
  const {turn,stop12,stopMax}=performanceTrials(spec);
  assert.deepEqual([turn.advance,turn.tactical,stop12.metres,stopMax.metres].map(Math.round),[259,377,135,284]);
  const packet=positionMessage('0123456789abcdef',spec,{lon:139.8,lat:35.23},0,1);
  assert.equal(positionReport(packet,Date.now()).model,'izu118');
});

test('Izu island freighter · low-speed azimuth, main drive and bow pair act independently',()=>{
  const gear=dockingGear(spec);
  assert.equal(gear.kind,'pod');
  assert.ok(gear.bow&&!gear.stern&&spec.bowThrusters===2);
  function turn(order){
    const own=createBoat(spec),s={own};
    assert.ok(setDocking(s,true)&&dockingOrder(s,order));
    for(let i=0;i<2700;i++)dockingStep(own,1/60);
    return own;
  }
  const ahead=turn({main:1}),bow=turn({bow:1});
  assert.ok(ahead.z<0&&ahead.heading===0);
  assert.ok(bow.x>0&&bow.heading>0);
  for(const side of [-1,1]){
    const aft=turn({pod:1,podAngle:side*90});
    assert.ok(aft.heading*side>0&&aft.x*side<0);
    assert.equal(aft.docking.actual.podAngle,side*90);
  }
});

test('Izu island freighter · GLB envelope, bridge visibility, contact stations and mooring bitts',async()=>{
  const hooks=registerHooks({resolve(id,context,next){
    return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,context);
  }});
  const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js').finally(()=>hooks.deregister());
  const b=readFileSync(new URL('../assets/fleet/izu118.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  const mesh=new T.Mesh(mountFleet(T,scene),new T.MeshBasicMaterial({side:T.DoubleSide}));
  const box=new T.Box3().setFromObject(mesh,true);
  assert.deepEqual([box.min.z,box.max.z,box.min.x,box.max.x,box.max.y],[-59,59,-8.5,8.5,31]);
  assert.ok(Math.abs(box.min.y+5.4)<.00001);
  const ray=new T.Raycaster(),eye=bridgePose(spec,bridgeLook());
  ray.ray.origin.set(eye.x,eye.y,eye.z);
  ray.ray.direction.set(0,Math.sin(eye.pitch),-Math.cos(eye.pitch));
  assert.equal(ray.intersectObject(mesh).length,0);
  const row=waterline(mesh,118),cache=contactSection(spec);
  for(const side of ['left','right'])for(const [i,v] of row[side].entries())assert.ok(Math.abs(cache[side][i]-v)<.0001);
  for(const side of [-1,1]){
    const edge={x:side*10,z:-100,u:side*10,v:100,nx:-side,nz:0};
    const ends=lineEnds(createBoat(spec),{edge,side},0);
    assert.equal(ends.length,2);
    for(const {ship:p} of ends){
      ray.ray.origin.set(p.x,p.y+2,p.z);
      ray.ray.direction.set(0,-1,0);
      assert.ok(ray.intersectObject(mesh).some(i=>i.point.y>p.y&&i.point.y<p.y+.4));
    }
  }
});
