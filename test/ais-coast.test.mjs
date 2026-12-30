import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {coastFrames,coastLabel,coastSpec,civilianReport} from '../src/ais-coast.js';
import {coastView} from '../src/coast-view.js';
import {readTraffic,trafficModel} from '../src/simulation.js';
import {trafficAppearance} from '../src/vessel-kind.js';
import {trafficFilter,screenRestoredTraffic} from '../src/merchant-port.js';
import {trackContacts,selectContact} from '../src/traffic-labels.js';
import {createTrackLoader} from '../src/traffic-traces.js';
import {historyCandidates} from '../src/morning.js';
const hooks=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
const {makeBoat}=await import('../src/boats.js');
hooks.deregister();
const feature=(id,p)=>({type:'Feature',id,properties:{kind:'vessel',name:'SAMPLE',...p},
  geometry:{type:'Point',coordinates:[139.76,35.25]}});
test('Four display classes, reported LOA/beam override estimates, no playable hulls',()=>{
  for(const [coastKey,[length,beam]] of Object.entries(coastFrames)){
    const a=trafficModel({name:'ＪＣＧＳ TEST',type:55,length,beam},431000000);
    assert.equal(a.coastKey,coastKey);
    assert.ok(a.jcg&&!a.beamEstimated&&!a.lengthEstimated);
    assert.equal(trafficAppearance({spec:a},6000,true),a.model);
    assert.equal(coastSpec({type:55,beam}).coastKey,coastKey);
    assert.equal(coastSpec({type:55,length}).beam,beam);
    assert.equal(coastSpec({type:55,length:length+1,beam:beam+.7}).beam,beam+.7);
    assert.ok(!ships[coastKey]&&!ships[a.model]);
    assert.ok(!Object.values(ships).some(s=>s.appearance===coastKey||s.model===a.model));
  }
  const withMid=coastSpec({type:39,mmsi:432000000,length:46});
  assert.ok(withMid&&!withMid.jcg);
  assert.equal(coastSpec({name:'JCG TEST',mmsi:311000000,type:55}).jcg,false);
  assert.equal(coastSpec({name:'JCG PLH SAMPLE',type:0}).coastKey,'coast145');
  assert.equal(coastSpec({name:'JCG PC SAMPLE',type:51}).coastKey,'coast30');
  assert.equal(coastSpec({type:55}).jcg,false);
});
test('Dimensions, MID, name fragments, commercial, military and ambiguous SAR are insufficient',()=>{
  for(const data of [{},{type:0},{type:39,mmsi:311000000},{type:51},{type:52},{type:30},{type:35,name:'JCG DEMO'},
    {name:'MY JCG DEMO'},{type:70,name:'JCG SAMPLE'},{type:60,name:'JCG TEST'},{type:55,ais_type:70},
    {type:55,operator:'Navy'},{type:55,naval:true},{type:55,subtype:'submarine'},{type:55,model:'escort'}]){
    assert.equal(coastSpec({length:105,beam:14,mmsi:431000000,...data}),undefined,JSON.stringify(data));
  }
  assert.equal(trafficModel({type:70,name:'JCG SAMPLE',length:105}).model,'cargo');
});
test('Foreign AIS only admits generic non-naval patrols with affirmative evidence, including after reload',()=>{
  for(const chartKey of ['cuba','djibouti','singapore']){
    const own={x:10000,z:10000,chartKey};
    const snapshot={features:[{type:55},{type:0,operator:'COAST GUARD'},{type:51,name:'USCGC TEST'},
      {type:55,name:'HMS TEST'},{type:35,name:'JCG TEST'},{type:39,mmsi:431000000},{type:55,ship_type:35},
      {type:70,name:'USCGC TEST'},{type:55,isMilitary:true},{type:55,appearance:'escort161'}].map((p,i)=>feature(i+1,p))};
    assert.ok(trafficFilter(chartKey));
    const traffic=readTraffic(snapshot,{},own,true);
    const guards=traffic.filter(s=>s.spec.coastKey);
    assert.deepEqual(guards.map(s=>s.id),[1,2,3]);
    assert.ok(traffic.every(t=>t.id<=3));
    for(const s of guards){
      assert.ok(s.spec.coastOverseas&&!s.spec.jcg);
      assert.match(coastLabel(s.spec,ja=>ja),/汎用/);
    }
    const sim={mode:chartKey,own,traffic,feed:{snapshot}};
    screenRestoredTraffic(sim);
    assert.deepEqual(sim.traffic.map(t=>t.id),[1,2,3]);
    sim.traffic[0].spec.appearance='usCarrier';
    screenRestoredTraffic(sim);
    assert.deepEqual(sim.traffic.map(t=>t.id),[2,3]);
  }
});
test('Snapshot-only display never selects these contacts for track lookup',()=>{
  const p={type:55,name:'SAMPLE',length:103,beam:13.9};
  const snap={features:[feature(431000000,p)]},sim={own:{x:10000,z:10000}};
  const [ship]=readTraffic(snap,{},sim.own,true);
  selectContact(sim,ship.id);
  assert.deepEqual(trackContacts(sim,[ship]),[]);
  assert.deepEqual(historyCandidates(snap,sim.own),[]);
  assert.equal(createTrackLoader(Date.now,[])({...ship,seen:Date.now()}),null);
  assert.equal(civilianReport(p),false);
});
test('One lazy Blender package, 4 near and 4 far meshes with paint, scaling and level hysteresis',async()=>{
  const bytes=readFileSync(new URL('../assets/harbor/ais-white.glb',import.meta.url));
  const {scene,asset}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  assert.match(asset.generator,/Blender/);
  let calls=0;
  const view=coastView(T,async()=>{calls++;return scene;});
  assert.equal(calls,0);
  for(const [key,[length,beam]] of Object.entries(coastFrames)){
    const spec=coastSpec({type:55,length:length+1,beam:beam+.5});
    const body=makeBoat(spec.model,spec.length,spec.beam);
    view.apply(body,spec,50,false);
    await new Promise(r=>setImmediate(r));
    view.apply(body,spec,50,false);
    const mesh=body.children[0];
    assert.equal(body.userData.coastLevel,key);
    const tri=mesh.geometry.index.count/3;
    for(const distance of [50,2000]){
      view.apply(body,spec,distance,true);
      assert.equal(body.userData.coastLevel,key+(distance>100?'Far':''));
      const g=mesh.geometry;
      g.computeBoundingBox();
      const span=g.boundingBox.getSize(new T.Vector3()).multiply(mesh.scale);
      assert.ok(Math.abs(span.x-spec.beam)<.2,key+' width '+span.x);
      assert.ok(Math.abs(span.z-spec.length)<.2,key+' length '+span.z);
      assert.ok(g.attributes.color.count===g.attributes.position.count);
      if(distance>100)assert.ok(g.index.count/3<tri/5&&g.index.count/3<=250);
    }
    const edge=Math.max(140,spec.length*3.5);
    view.apply(body,spec,edge-1,true);
    view.apply(body,spec,edge+1,true);
    assert.equal(body.userData.coastLevel,key);
  }
  assert.equal(calls,1);
  view.dispose();
});
