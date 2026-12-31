import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startSim,merchantRoutes,STEP} from '../src/simulation.js';
import {orders,commandSpeed} from '../src/orders.js';
import {KNOT,setCruise,stepBoat,createBoat} from '../src/dynamics.js';
import {performanceCard,performanceTrials} from '../src/performance-card.js';
import {modelFigures,sourceLedger} from '../src/ship-sources.js';
import {excluded,hiddenShip} from '../src/passage-rules.js';
import {pilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {hasCalendarTraffic} from '../src/traffic-calendar.js';
import {vesselLighting} from '../src/vessel-signals.js';
import {trafficAppearance} from '../src/vessel-kind.js';
import {bridgeLook,bridgePose} from '../src/bridge-camera.js';
import {shipHeight} from '../src/ship-height.js';
import {civilianReport} from '../src/merchant-port.js';

const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const profiles={roro:[180.3,27,7.2,15816,21.1],cable:[133.5,19.6,7,9510,15]};

function reduceSpeed(spec,knots,order,target){
  const boat=setCruise(createBoat(spec),knots);
  commandSpeed(boat,order);
  let distance=0;
  for(let i=0;i<1200/STEP;i++){
    const {x,z,speed}=boat;
    stepBoat(boat,STEP);
    const move=Math.hypot(boat.x-x,boat.z-z);
    if(boat.speed<=target*KNOT){
      const fraction=(speed-target*KNOT)/(speed-boat.speed);
      return [Math.round(distance+move*fraction),Math.round((i+fraction)*STEP)];
    }
    distance+=move;
  }
  assert.fail('speed target not reached');
}

test('Ro-ro harbour engine orders and full-astern distances follow the comparable CPP reference',()=>{
  const {roro}=ships;
  assert.deepEqual(orders(roro).ahead.map(o=>o.v),[3,6,9,12,21.1]);
  for(const [k,ref] of [[6,160],[9,330],[12,540]]){
    const [metres]=reduceSpeed(roro,k,-roro.reverseKnots,0);
    assert.ok(Math.abs(metres-ref)<.02*ref);
  }
});

test('New vessel estimates distinguish a crash stop from coasting and reverse acceleration',()=>{
  for(const [id,stop,full,coast,seconds] of [['roro',540,1368,2132,72],['cable',419,596,983,60]]){
    const p=ships[id],trial=performanceTrials(p);
    assert.equal(Math.round(trial.stop12.metres),stop);
    assert.equal(Math.round(trial.stopMax.metres),full);
    assert.equal(reduceSpeed(p,12,0,6)[0],coast);
    assert.equal(reduceSpeed(p,0,-p.reverseKnots,-4)[1],seconds);
    assert.ok(coast>stop&&stop<p.length*3.5&&stop>p.length*2.9);
  }
});

test('Ro-ro and cable layer carry independent sourced dimensions and estimated controls',()=>{
  for(const [key,profile] of Object.entries(profiles)){
    const spec=ships[key],ref=sourceLedger.vessels[key];
    assert.deepEqual([spec.length,spec.beam,spec.draft,spec.gt,spec.serviceKnots],profile);
    assert.equal(ref.name[0],spec.name);
    assert.equal(ref.refs[0].url??ref.refs[0].title[0],spec.draftSource);
    assert.equal(spec.handlingEstimate,true);
    assert.equal(spec.draftEstimate,false);
    assert.equal(spec.appearance,key);
    assert.equal(orders(spec).ahead.at(-1).v,spec.serviceKnots);
    assert.match(performanceCard(spec),/推定/);
    assert.match(modelFigures(key),/ GT/);
    const {turn,stop12,stopMax}=performanceTrials(spec);
    assert.ok(turn.tactical>spec.length*2&&stop12.metres>0&&stopMax.metres>stop12.metres);
    const {foreCount,special,shapes}=vesselLighting({spec,speed:6});
    assert.deepEqual([foreCount,special,shapes],[1,'','']);
    assert.equal(trafficAppearance({spec},200),key);
  }
  for(const p of [ships.cable,ships.roro]){
    assert.equal(p.shafts,2);
    assert.ok(p.twinShaft.spacingM>0&&p.twinShaft.spacingM<p.beam);
  }
  assert.match(performanceCard(ships.cable),/敷設作業.*未実装/);
});

test('Both civilian additions retain Uraga starts, pilot data, calendar, overseas eligibility and course restrictions',()=>{
  for(const id of Object.keys(profiles)){
    const routes=merchantRoutes.filter(r=>r.key===id);
    assert.deepEqual(routes.map(r=>r.route),['north','south','inbound','outbound']);
    for(const {scenario,route} of routes){
      const sim=startSim(ships,{features:[]},{},scenario);
      assert.equal(sim.mode,route);
      assert.equal(sim.own.spec,ships[id]);
      assert.equal(rulesFor(scenario).id,'uraga');
      assert.ok(hasCalendarTraffic(scenario));
    }
    assert.deepEqual(pilotBoarding(id),pilotBoarding('cargo'));
    for(const mode of ['kanmon','bisan','havana','chennai','suez','panama','world']){
      assert.ok(!hiddenShip(mode,id)&&!excluded(mode,id),id+' '+mode);
    }
    for(const mode of ['syowa','ondoKure'])assert.ok(hiddenShip(mode,id)&&excluded(mode,id));
  }
});

test('Ship envelopes, draft, clear bridge sightlines and wing cameras match the two new hulls',()=>{
  for(const id of Object.keys(profiles)){
    const p=ships[id],hull=makeBoat(id,p.length,p.beam);
    const bounds=new T.Box3().setFromObject(hull,true);
    for(const [v,n] of [[bounds.min.x,-p.beam/2],[bounds.max.x,p.beam/2],[bounds.min.z,-p.length/2],
      [bounds.max.z,p.length/2],[bounds.min.y,-p.draft],[bounds.max.y,shipHeight(p).height]])assert.ok(Math.abs(v-n)<1e-4,id+' '+v+' / '+n);
    const eye=bridgePose(p,bridgeLook()),ray=new T.Raycaster();
    ray.ray.origin.set(eye.x,eye.y,eye.z);
    ray.ray.direction.set(0,Math.sin(eye.pitch),-Math.cos(eye.pitch));
    assert.equal(ray.intersectObject(hull,true).length,0,id);
    for(const sign of [-1,1])assert.ok(bridgePose(p,bridgeLook(sign)).x*sign>p.beam/2);
  }
});

test('Historical and icebreaking ship IDs keep distinct generic bilingual display names',()=>{
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  const names=new Set();
  for(const key of ['icebreaker','mikasa','kurofune','shimakaze','yukikaze','hibiki']){
    const [ja,en]=sourceLedger.vessels[key].name;
    assert.equal(ships[key].name,ja);
    if(key!=='icebreaker'){
      assert.equal(civilianReport({name:ja}),false);
      assert.equal(civilianReport({name:en}),false);
    }
    for(const name of [ja,en]){
      assert.doesNotMatch(name,/三笠|サスケハナ|島風|雪風|響|しらせ|mikasa|susquehanna|shimakaze|yukikaze|hibiki|shirase/i);
      assert.ok(!names.has(name));
      names.add(name);
      if(key!=='icebreaker')assert.ok(shell.includes(name));
    }
  }
});

test('Bilingual vessel labels agree with launch options and sourced lengths',()=>{
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  for(const id of ['escort','escort150','escort133','escort161','escort248','yamato263','mikasa','shimakaze','yukikaze','hibiki','usCarrier','usCruiser','kurofune']){
    const source=sourceLedger.vessels[id], [ja,en]=source.name;
    const length=id==='usCruiser'?567*3048/10000:ships[id].length;
    assert.equal(ships[id].name,ja);
    assert.ok(ja.includes(' '+length+'m級'),ja);
    assert.ok(en.startsWith(length+' m '),en);
    assert.ok(source.refs.some(r=>r.url&&r.scope[0].includes(String(length))),id);
    const options=shell.split('\n').filter(s=>s.includes('<option value="'+id+'"'));
    assert.ok(options.length>0&&options.every(s=>s.includes(ja)&&s.includes(en)),id);
  }
});
