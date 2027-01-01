import {test} from 'node:test';
import assert from 'node:assert/strict';
import {soundOptions,engineBell} from '../src/bridge-sound.js';
import {bridgeGain,updateBridgeMix} from '../src/bridge-mix.js';
import ships from '../data/ships.json' with {type:'json'};
import {issueHorn} from '../src/bridge.js';
import {commandSpeed} from '../src/orders.js';
import {patterns,soundSamples,telegraphCue,telegraphTime} from '../src/bridge-effects.js';

test('one identical buzzer for an actual engine order, no response or automatic chatter',()=>{
  const step=engineBell(),own={throttle:.25},sim={own};
  assert.equal(step(sim,true),false);
  own.throttle=.5;
  assert.equal(step(sim,true),true);
  own.thrust=.18;own.speed=4;
  assert.equal(step(sim,true),false);
  sim.automatic={mode:'route'};own.throttle=.51;
  assert.equal(step(sim,true),false);
  sim.automatic=null;own.throttle=0;
  assert.equal(step(sim,true),true);
  own.docking={order:{port:0,starboard:0}};
  assert.equal(step(sim,true),false);
  Object.assign(own.docking.order,{port:.5,starboard:-.5});
  assert.equal(step(sim,true),true);
  own.docking.order.bow=1;
  assert.equal(step(sim,true),false);
  own.docking.order={main:.4,pod:0};
  assert.equal(step(sim,true),true);
  own.docking.order.pod=.5;
  assert.equal(step(sim,true),true);
  assert.equal(step({own:{throttle:1}},true),false);
  assert.deepEqual(soundSamples('telegraph'),soundSamples('telegraph'));
});

test('master and category controls persist independently with watch disabled by default',()=>{
  const initial=soundOptions();
  assert.equal(initial.watch,false);assert.equal(initial.auto,false);
  const restored=soundOptions(JSON.parse(JSON.stringify({...initial,whistle:false,volume:17,watchMinutes:12})));
  assert.equal(restored.watchMinutes,12);
  updateBridgeMix(restored);
  assert.equal(bridgeGain('ambient'),.17);assert.equal(bridgeGain('whistle'),0);
  updateBridgeMix({...restored,enabled:false});
  for(const category of ['ambient','telegraph','call','watch','whistle','alarm'])assert.equal(bridgeGain(category),0);
  assert.equal(soundOptions({enabled:'false',watchMinutes:-1}).watchMinutes,3);
  updateBridgeMix(null);
});

test('single manual whistle groups and distinct finite mono cues without starting audio',()=>{
  assert.deepEqual(patterns.left[2],[1,1]);assert.equal(patterns.right[2].length,1);
  assert.equal(patterns.astern[2].length,3);assert.equal(patterns.warning[2].length,5);
  assert.deepEqual(patterns.fogStopped[2],[4.2,4.2]);
  const cues=['bell','bellGong','telegraph','phone','call','emergency','alarm','warning','caution','watch1','watch2','watch3'];
  const samples=cues.map(k=>soundSamples(k));
  for(const data of samples){
    assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
    assert.ok(data.some(n=>Math.abs(n)>.1));
  }
  assert.ok(samples[0].length/24000>=5&&samples[1].length/24000>=10);
  for(const [i,a] of samples.entries())for(const b of samples.slice(i+1))assert.notDeepEqual(a,b);
});

test('ferry order and reply has one cue on all eight ferry and passenger freighter profiles, including on a helm-only pilot',()=>{
  const ids=['ferry73','ropax','izu118','cargoFerry121','ferry144','ferry145','ferry199','ferry224'];
  const selected=Object.keys(ships).filter(id=>telegraphCue(ships[id])==='ferryBell');
  assert.deepEqual(selected.sort(),ids.sort());
  for(const spec of Object.values(ships)){
    const sim={own:{spec,throttle:0},ocean:{pilot:true}},step=engineBell();
    const code=telegraphCue(spec),data=soundSamples(code);
    assert.equal(data.length,Math.round(24000*telegraphTime(code)));
    assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
    assert.ok(data.some(n=>Math.abs(n)>.2));
    assert.equal(step(sim,true),false);
    for(const v of spec.reverseKnots?[2,0,-2]:[2,0]){
      commandSpeed(sim.own,v);
      assert.equal(step(sim,true,false,1,true),true);
      commandSpeed(sim.own,v);
      assert.equal(step(sim,true,false,2,true),false);
      assert.equal(step(sim,true),false);
    }
  }
});

test('autopilot announces a stable change once and cancels a pending cue on pause',()=>{
  const step=engineBell(),own={throttle:0},sim={own,automatic:{}};
  assert.equal(step(sim,true,true,0),false);
  for(let i=1;i<=10;i++){
    own.throttle=.05*i;
    assert.equal(step(sim,true,true,i*25),false);
  }
  assert.equal(step(sim,true,true,489),false);
  assert.equal(step(sim,true,true,490),true);
  assert.equal(step(sim,true,true,501),false);
  own.throttle=.6;
  assert.equal(step(sim,true,true,502),false);
  assert.equal(step(sim,false,true,503),false);
  assert.equal(step(sim,true,true,801),false);
});

test('muting local whistle output preserves the simulated signal for a nearby vessel',()=>{
  const sim={own:{spec:ships.container,x:0,z:0,heading:0},
    traffic:[{spec:ships.pleasure,x:0,z:-60,active:true,speed:1,fishingRun:true}]};
  updateBridgeMix(soundOptions({enabled:false}));
  const result=issueHorn(sim,1);
  assert.equal(result.played,false);
  assert.equal(result.fishing,1);
  assert.ok(sim.traffic[0].hornArrivalMs>=sim.signal.start);
  assert.equal(sim.signal.duration,1);
  updateBridgeMix(null);
});

test('buzzer trim is persistent, independent and subordinate to master and category mute',()=>{
  const mix=soundOptions({volume:40,telegraphLevel:25});
  updateBridgeMix(mix);
  assert.equal(bridgeGain('telegraph'),.1);
  assert.equal(bridgeGain('whistle'),.4);
  updateBridgeMix({...mix,telegraph:false});
  assert.equal(bridgeGain('telegraph'),0);
  assert.equal(bridgeGain('voice'),.4);
  updateBridgeMix({...mix,enabled:false});
  assert.equal(bridgeGain('voice'),0);
  updateBridgeMix(null);
});
