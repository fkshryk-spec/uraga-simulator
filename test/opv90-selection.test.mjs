import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {navalChoices} from '../src/naval-picker.js';
import {launchShips} from '../src/launch.js';
import {startSim} from '../src/simulation.js';
import {excluded,hiddenShip,restrictSelect} from '../src/passage-rules.js';
import {sailingRegions,regions} from '../src/world.js';
import {startWest} from '../src/western.js';
import {resumeRestriction} from '../src/voyage-log.js';
import {newVoyage} from '../src/world-voyage.js';
import {ghostShape} from '../src/ghost-view.js';
import {civilianReport} from '../src/ais-coast.js';

const id='opv90',spec=ships[id];
test('OPV can be selected in the Uraga northbound exercise, after merchant vessels',()=>{
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  assert.equal(shell.match(/<option value="opv90"/g)?.length,2);
  assert.ok(shell.includes('data-extra data-en="Offshore patrol vessel · 90.5 m">哨戒艦 90.5m級'));
  assert.equal(spec.name,'哨戒艦 90.5m級');
  const options=[{value:id,dataset:{extra:''}},{value:'container',dataset:{}}];
  assert.deepEqual(launchShips(options,true,'north').map(o=>o.value),['container',id]);
  assert.deepEqual(launchShips(options,false,'north').map(o=>o.value),['container']);
  const sim=startSim(ships,{features:[]},null,id);
  assert.equal(sim.own.spec,spec);
  assert.equal(sim.mode,'north');
  assert.equal(sim.own.spec.length,90.5);
  assert.equal(ghostShape(id,true),id);
  assert.equal(ghostShape(id,false),undefined);
  assert.equal(civilianReport({appearance:id}),false);
});

test('Naval picker uses eligible anonymous classes only, including exact length and same-length variants',()=>{
  const options=['container','jplh150',id,'destroyer118b','destroyer118a','usCruiser'].map(id=>({...ships[id],id}));
  const rows=navalChoices(options);
  assert.equal(rows.length,4);
  assert.deepEqual(rows[0].path,['現代','英国','哨戒艦','90.5m級','90.5 m']);
  assert.deepEqual(navalChoices(options,true)[0].path,['Modern','United Kingdom','Offshore patrol vessel','90.5 m class','90.5 m']);
  assert.notDeepEqual(rows[1].path,rows[2].path);
  assert.equal(rows[3].path.at(-1),'172.8216 m');
  assert.deepEqual(navalChoices(options.slice(0,2)),[]);
});

test('Domestic OPV never appears on overseas, cross-border or civilian-only routes',()=>{
  const atlas=atlasCatalogue();
  assert.equal(fits(atlas.find(p=>p.main),id),'');
  assert.ok(atlas.some(p=>p.both));
  for(const p of atlas.filter(p=>p.kind!=='view'&&(p.z!=='jp'||p.both)))assert.ok(fits(p,id),p.uid);
  const opts=[{value:id,textContent:spec.name,dataset:{extra:''}},{value:'container',textContent:'Container',dataset:{}}];
  for(const mode of [...sailingRegions.filter(k=>!regions[k].domestic||regions[k].civilOnly),'ondoKure','world']){
    assert.ok(excluded(mode,id),mode);
    assert.ok(hiddenShip(mode,id),mode);
    assert.ok(!launchShips(opts,true,mode).some(o=>o.value===id),mode);
    const select={value:id,options:opts};
    restrictSelect(select,mode,false);
    assert.notEqual(select.value,id,mode);
    assert.ok(opts[0].disabled&&opts[0].hidden,mode);
  }
  assert.throws(()=>startWest(ships,'miami',id));
  assert.throws(()=>newVoyage(spec,{x:.1,y:.1},0),/民間船/);
  const state={mode:'north',own:{spec}};
  assert.equal(resumeRestriction(state,{state}),'');
  for(const mode of ['miami','ondoKure','world']){
    assert.ok(resumeRestriction(state,{state:{...state,mode}}));
    assert.ok(resumeRestriction({...state,mode},{state}));
  }
});
