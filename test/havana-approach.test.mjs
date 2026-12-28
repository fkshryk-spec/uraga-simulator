import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {project} from '../src/coordinates.js';
import {startWest} from '../src/western.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {shorePaths,harbourTerrain} from '../src/havana-terrain.js';
import {havana} from '../src/havana.js';
import {KNOT} from '../src/dynamics.js';
import {commandSpeed} from '../src/orders.js';
import {changeHeading} from '../src/steady.js';
import {fallbackTraffic} from '../src/feeds.js';
import {presetWeather} from '../src/weather.js';
import {tick} from '../src/simulation.js';

const voyage=()=>startWest(ships,'havana','container','archive',24);
test('Only the inbound Havana exercise begins with a pilot, on the unmodified track',()=>{
  const s=voyage(),{x,z,heading}=s.own,original=s.west.path;
  assert.equal(applyPilotBoarding(s,2),null);
  assert.equal(applyPilotBoarding(s,1),null);
  const p=applyPilotBoarding(s,24);
  assert.equal(s.pilotStation,p);
  assert.ok(p.lat>23.18&&p.lon< -82.39);
  assert.equal(s.west.path,original);
  assert.deepEqual([s.own.x,s.own.z,s.own.heading],[x,z,heading]);
  assert.equal(applyPilotBoarding(s,24),null);
  assert.match(rulesFor('havana').fields.speed.note,/6 kt/);
  assert.equal(applyPilotBoarding(startWest(ships,'mariel','container','archive',25),24),null);
});
test('Havana terrain resolves the headland and shore, preserving the outlying base surface',()=>{
  const s=voyage(),chart=s.west.route.chart,lines=shorePaths(chart.polygons);
  const terrain=harbourTerrain(project,lines),sample=terrain.sample(()=>77);
  const {x,z}=terrain.origin;
  assert.ok(lines.length);
  assert.ok(terrain.range(...Object.values(project(...lines[0][0])))<1e-4);
  assert.ok(sample(x+70,z-20,false)>10);
  assert.ok(sample(x+70,z-20,true)<5);
  assert.equal(sample(x-20000,z,false),77);
  assert.equal(terrain.spacing(x+14000,z,256,256),256);
  assert.equal(terrain.spacing(x-80,z-80,128,128),8);
  const layer=havana({project,chart,source:{refine:()=>assert.fail('unexpected distant terrain')}});
  layer.update({x:x+16000,z},false,false,0);
  layer.update({x,z},false,true,0);
  assert.equal(layer.occupied(x,z),false);
  layer.dispose();
});
test('The recorded engine and rudder orders slow the container ship before the entrance',()=>{
  const sim=voyage(),b=sim.own,{x,z}=b;
  sim.feed.weather=presetWeather('fair',b,sim.epoch);
  fallbackTraffic(sim,sim.traffic);
  applyPilotBoarding(sim,24);
  commandSpeed(b,-6);
  for(let i=0;i<60*955;i++){
    if(i===60*135)commandSpeed(b,6);
    if(i===60*400)changeHeading(b,-1);
    if(i===60*850)changeHeading(b,1);
    if(i===60*910)changeHeading(b,2);
    tick(sim);
    if((i%60===0)&&Math.hypot(x-b.x,z-b.z)>1300)assert.ok(b.speed/KNOT<=6);
  }
  assert.equal(sim.ended,null);
  assert.ok(Math.hypot(x-b.x,z-b.z)>3100);
});
