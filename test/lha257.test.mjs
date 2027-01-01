import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import lengths from '../data/ship-lengths.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {sourceLedger} from '../src/ship-sources.js';
import {navalChoices} from '../src/naval-picker.js';
import {launchShips} from '../src/launch.js';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {excluded,hiddenShip,historicWarship} from '../src/passage-rules.js';
import {sailingRegions,regions} from '../src/world.js';
import {startWest} from '../src/western.js';
import {newVoyage} from '../src/world-voyage.js';
import {resumeRestriction} from '../src/voyage-log.js';
import {civilianReport} from '../src/ais-coast.js';
import {startSim,makeCoast,advanceFrame} from '../src/simulation.js';
import {commandHelm,commandSpeed} from '../src/orders.js';
import {dockingGear} from '../src/docking-drive.js';
import {performanceTrials} from '../src/performance-card.js';
import {ghostShape} from '../src/ghost-view.js';
const id='lha257',spec=ships[id],options=[{value:id,dataset:{extra:''}},{value:'container',dataset:{}}];

test('Modern amphibious ship is selectable by class without a name or hull number',()=>{
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  assert.equal(shell.match(/<option value="lha257"/g)?.length,2);
  assert.equal(spec.name,'強襲揚陸艦 257.2512m級');
  for(const [dimension,feet] of [[spec.length,844],[spec.beam,118],[spec.waterlineBeam,106],[spec.draft,28]])
    assert.ok(Math.abs(dimension-feet*.3048)<1e-8);
  assert.equal(lengths.main[id].length,spec.length);
  assert.equal(lengths.main[id].status,'公表値');
  assert.ok(sourceLedger.vessels[id].refs.every(r=>!r.url));
  assert.equal(sourceLedger.vessels[id].name[0],spec.name);
  const fleet=[{id,...spec}];
  assert.deepEqual(navalChoices(fleet)[0].path,['現代','米国','強襲揚陸艦','257.2512m級','257.2512 m']);
  assert.equal(navalChoices(fleet,true)[0].path[2],'Amphibious assault ship');
  assert.deepEqual(launchShips(options,true,'north').map(o=>o.value),['container',id]);
  assert.deepEqual(launchShips(options,false,'north').map(o=>o.value),['container']);
  assert.ok(!historicWarship(spec));
});

test('The new carrier is a separate anonymous modern class with individual published dimensions',()=>{
  const id='carrier337',spec=ships[id];
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  const menu=shell.split('\n').filter(line=>line.includes('<option value="'+id+'"'));
  assert.equal(menu.length,2);
  assert.ok(menu.every(line=>line.includes('航空母艦 337.1088m級')&&line.includes('337.1088 m aircraft carrier')));
  assert.equal(spec.name,'航空母艦 337.1088m級');
  assert.equal(spec.appearance,id);
  assert.equal(ships.usCarrier.length,332.85);
  assert.equal(ships.usCarrier.beam,76.8);
  for(const [field,feet] of [[spec.length,1106],[spec.beam,256],[spec.waterlineBeam,134]])
    assert.ok(Math.abs(field-feet*.3048)<1e-8);
  assert.equal(lengths.main[id].length,spec.length);
  assert.equal(lengths.main[id].status,'公表値');
  assert.ok(sourceLedger.vessels[id].refs.every(r=>!r.url));
  const choices=navalChoices(['usCarrier',id].map(id=>({id,...ships[id]})));
  assert.deepEqual(choices[1].path,['現代','米国','航空母艦','337.1088m級','337.1088 m']);
  assert.notEqual(choices[0].path.at(-1),choices[1].path.at(-1));
});

for(const id of ['lha257','carrier337']){
const spec=ships[id],options=[{value:id,dataset:{extra:''}},{value:'container',dataset:{}}];
test(id+' responds to rudder and engine in the domestic Uraga exercise',()=>{
  const sim=startSim(ships,{features:[]},makeCoast(coast),id),b=sim.own;
  assert.equal(b.spec,spec);
  assert.equal(sim.mode,'north');
  if(id==='lha257'){
    assert.equal(dockingGear(spec).kind,'twin');
    assert.equal(dockingGear(spec).pitch,'CPP');
  }else{
    assert.equal(spec.shafts,4);
    assert.deepEqual(launchShips(options,true,'north').map(o=>o.value),['container',id]);
    assert.deepEqual(launchShips(options,false,'north').map(o=>o.value),['container']);
  }
  const speed=b.speed;
  sim.traffic=[];
  commandHelm(b,15);commandSpeed(b,7);
  for(let n=0;n<30;n++)advanceFrame(sim,1);
  assert.ok(!sim.ended&&b.heading>0&&b.speed>0&&b.speed<speed);
  const {turn,stop12}=performanceTrials(spec);
  assert.ok(turn.tactical>0&&turn.advance>0&&stop12.metres>0);
});

test(id+' stays off overseas and civilian-only passages, saves and ghosts',()=>{
  const atlas=atlasCatalogue();
  assert.equal(fits(atlas.find(p=>p.main),id),'');
  for(const p of atlas.filter(p=>p.kind!=='view'&&(p.z!=='jp'||p.both)))assert.ok(fits(p,id),p.uid);
  const state={mode:'north',own:{spec}};
  assert.equal(civilianReport({appearance:id}),false);
  assert.equal(ghostShape(id,false),undefined);
  assert.equal(ghostShape(id,true),id);
  for(const mode of [...sailingRegions.filter(k=>!regions[k].domestic||regions[k].civilOnly),'ondoKure','world']){
    assert.ok(excluded(mode,id)&&hiddenShip(mode,id),mode);
    assert.ok(!launchShips(options,true,mode).some(o=>o.value===id));
    assert.ok(resumeRestriction(state,{state:{...state,mode}}),mode);
  }
  assert.throws(()=>startWest(ships,'miami',id));
  assert.throws(()=>newVoyage(spec,{x:.1,y:.1},0),/民間船/);
});
}
