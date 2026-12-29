import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {coastalKeys,domesticHull,coastalAppearanceFor} from '../src/coastal-fleet.js';
import {startWest,itineraries} from '../src/western.js';
import {readTraffic,startSim,merchantRoutes} from '../src/simulation.js';
import {launchShips} from '../src/launch.js';
import {excluded,hiddenShip} from '../src/passage-rules.js';
import {regions} from '../src/world.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {newVoyage} from '../src/world-voyage.js';
import {exerciseFleet,westernFleet} from '../src/training-traffic.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {hasCalendarTraffic} from '../src/traffic-calendar.js';
import {trafficAppearance} from '../src/vessel-kind.js';
import {bisanLaunch} from '../src/bisan-rules.js';

test('499 GT | all Tokyo Bay merchant passages, coastal tonnage and Bisan dangerous goods guidance',()=>{
  for(const key of coastalKeys){
    const routes=merchantRoutes.filter(o=>o.key===key);
    assert.deepEqual(routes.map(o=>o.route),['north','south','inbound','outbound','harumiRun']);
    for(const {scenario,route} of routes){
      const sim=startSim(ships,{features:[]},{},scenario);
      assert.equal(sim.own.spec,ships[key]);
      assert.equal(sim.mode,route);
      assert.equal(sim.own.spec.gt,499);
      assert.equal(rulesFor(scenario).id,'uraga');
      assert.ok(hasCalendarTraffic(scenario));
    }
    const notice=bisanLaunch('bisan',ships[key],{visibility:900});
    assert.match(notice,/50m以上/);
    assert.equal(notice.includes('視程1,000m以下'),key==='oil499');
  }
});

test('499 GT | menu and launch enforce domestic-only scope across all routes',()=>{
  const options=coastalKeys.map(value=>({value,dataset:{}}));
  for(const mode of Object.keys(itineraries)){
    const abroad=!!regions[mode]&&!regions[mode].domestic;
    assert.equal(launchShips(options,true,mode).length,abroad?0:4,mode);
    for(const key of coastalKeys){
      assert.equal(hiddenShip(mode,key),abroad,mode);
      assert.equal(!!excluded(mode,key),abroad,mode);
      if(abroad)assert.throws(()=>startWest(ships,mode,key),/国内海域/,mode);
      else assert.equal(startWest(ships,mode,key).own.spec,ships[key],mode);
    }
  }
  for(const key of coastalKeys){
    assert.ok(hiddenShip('world',key));
    assert.throws(()=>newVoyage(ships[key],{x:.5,y:.5},90),/国内海域/);
  }
});

test('499 GT | overseas restart blocks stale own ship and filters restricted traffic',()=>{
  for(const key of coastalKeys){
    const jp=startWest(ships,'tsugaru',key),saved=snapshot(jp);
    restore(jp,saved);
    assert.equal(jp.own.spec,ships[key]);
    const abroad=startWest(ships,'havana','container'),page=snapshot(abroad);
    assert.throws(()=>restore(abroad,saved),/国内海域/);
    assert.equal(abroad.own.spec,ships.container);
    page.state.traffic.push({id:'test',spec:{model:'cargo',appearance:key}});
    restore(abroad,page);
    assert.ok(!abroad.traffic.some(t=>domesticHull(t.spec)));
  }
});

test('499 GT | illustrative hull requires Japanese registry, measured length and compatible AIS class',()=>{
  const cargo={type:70,flag:'JP',length:60};
  for(const [extra,want] of [
    [{},'coastal499'],[{length:85,type:79,subtype:'Container'},'box499'],
    [{type_name:'Limestone carrier'},'cement499'],[{type:80},'oil499'],
    [{type:89,subtype:'LNG'},undefined],[{length:59.9},undefined],[{length:85.1},undefined],
    [{length:null},undefined],[{type:69},undefined],[{type:90},undefined],[{flag:''},undefined],
    [{flag:'US'},undefined],[{mmsi:'366'+'0'.repeat(6)},undefined],
    [{flag:'',mmsi:'432'+'0'.repeat(6)},'coastal499']
  ])assert.equal(coastalAppearanceFor({...cargo,...extra}),want,JSON.stringify(extra));
  assert.equal(coastalAppearanceFor({...cargo,flag:''},'431'+'0'.repeat(6)),'coastal499');
});

test('499 GT | AIS retains measured dimensions and draught, no overseas substitution',()=>{
  const p={kind:'vessel',type:70,flag:'JPN',length:68,beam:11,draught:3.1};
  const input={features:[{id:'test',properties:p,geometry:{type:'Point',coordinates:[139.78,35.2]}}]};
  const traffic=chartKey=>readTraffic(input,ships,{x:-1e6,z:0,chartKey},true)[0];
  const {spec}=traffic();
  assert.deepEqual([spec.model,spec.length,spec.beam,spec.draft],['cargo',68,11,3.1]);
  assert.equal(spec.gt,undefined);
  assert.ok(spec.appearanceEstimate);
  assert.equal(trafficAppearance(traffic(),300),'coastal499');
  for(const mode of ['havana','cuba','suez','djibouti'])
    assert.ok(!domesticHull(traffic(mode).spec),mode);
});

test('499 GT | existing exercise traffic includes coasters in Japan only',()=>{
  assert.deepEqual(new Set(exerciseFleet().map(t=>t.spec.appearance).filter(Boolean)),new Set(coastalKeys));
  for(const mode of ['akashi','bisan','kurushima','kanmon','irago','kiiOsaka',
    'bayTokyo','chiba','yokohama','bayYokosuka','oarai','hakodate','aomori','havana','suez']){
    const sim=startWest(ships,mode,'container');
    const fleet=westernFleet(sim,sim.traffic);
    assert.equal(fleet.some(t=>domesticHull(t.spec)),!['havana','suez'].includes(mode),mode);
  }
});
