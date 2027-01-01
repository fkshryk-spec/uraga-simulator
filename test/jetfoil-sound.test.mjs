import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {ambientState} from '../src/ambience.js';
import {soundOptions} from '../src/bridge-sound.js';
import {bridgeGain,updateBridgeMix} from '../src/bridge-mix.js';
import {createBoat,KNOT,setCruise} from '../src/dynamics.js';

function tone(k,changes={}){
 const own=Object.assign(setCruise(createBoat(ships.jetfoil30),k),changes);
 return ambientState({own},0);
}
test('Jetfoil pump load follows delivered power, including opposite harbour buckets',()=>{
 const idle=tone(0),low=tone(8),high=tone(43);
 assert.equal(idle.load,0);
 assert.equal(idle.jetGain,0);
 assert.equal(high.rpm,2060);
 assert.ok(high.foilHz>low.foilHz&&high.jetGain>low.jetGain);
 const split=tone(0,{docking:{kind:'jet',actual:{port:.5,starboard:-.5}}});
 assert.equal(split.load,.5);
 assert.equal(split.rpm,1030);
 assert.ok(split.jetGain>0);
 const drift=tone(30,{thrust:0});
 assert.equal(drift.jetGain,0);
 assert.equal(drift.load,0);
 assert.ok(drift.wash>0);
});
test('Lift changes spray and wash smoothly with STW; sternway never lifts',()=>{
 const hull=tone(15),half=tone(20),clear=tone(25),full=tone(35);
 assert.equal(hull.lift,0);
 assert.ok(half.lift>0&&half.lift<1);
 assert.equal(clear.lift,1);
 assert.equal(hull.jetMist,0);
 assert.ok(half.jetMist>0);
 assert.equal(clear.jetMist,0);
 assert.ok(hull.wash>half.wash&&half.wash>clear.wash&&clear.wash>full.wash);
 assert.equal(tone(15,{speed:-30*KNOT}).lift,0);
 for(const k of [15,25,35]){
  const a=tone(k-.001),b=tone(k+.001);
  assert.ok(Math.abs(a.wash-b.wash)<.001);
  assert.ok(Math.abs(a.jetHz-b.jetHz)<1);
 }
 const ferry=ambientState({own:setCruise(createBoat(ships.ferry145),15)},0);
 assert.ok(!('foilHz'in ferry));
});
test('Jetfoil layer settings survive serialization and default on with quiet master',()=>{
 const prefs=soundOptions();
 assert.equal(prefs.volume,32);
 assert.equal(prefs.ambientLevel,22);
 assert.equal(prefs.foilTurbine,true);
 assert.equal(prefs.foilJet,true);
 const saved=soundOptions(JSON.parse(JSON.stringify({...prefs,foilTurbine:false})));
 updateBridgeMix(saved);
 assert.equal(bridgeGain('foilTurbine'),0);
 assert.equal(bridgeGain('foilJet'),.32);
 updateBridgeMix({...prefs,enabled:false});
 assert.equal(bridgeGain('foilJet'),0);
 updateBridgeMix(prefs);
});
