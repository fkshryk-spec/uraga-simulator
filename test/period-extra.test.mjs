import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import lengths from '../data/ship-lengths.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {sourceLedger} from '../src/ship-sources.js';
import {periodKeys} from '../src/carrier-register.js';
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
import {performanceTrials,performanceCard} from '../src/performance-card.js';

const expected={battleship223:222.7,carrier261:260.67,carrier248:247.7,cruiser204a:203.76,cruiser204b:203.76,cruiser204c:203.76,
  cruiser201:200.6,cruiser162a:162.46,cruiser162b:162.1,cruiser175:174.5,destroyer134:134.2,destroyer118c:118.4};
const newKeys=periodKeys.filter(id=>ships[id].periodExtra);
const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
const fleet=newKeys.map(id=>({id,...ships[id]}));
test('historical periods disambiguate equal-length classes in both languages after civilian entries',()=>{
  assert.deepEqual(new Set(newKeys),new Set(Object.keys(expected)));
  const options=newKeys.map(value=>({value,dataset:{extra:''}}));
  options.push({value:'container',dataset:{}});
  assert.deepEqual(launchShips(options,true,'north').map(o=>o.value),['container',...newKeys]);
  assert.deepEqual(launchShips(options,false,'north').map(o=>o.value),['container']);
  for(const en of [false,true]){
    const rows=navalChoices(fleet,en);
    assert.equal(new Set(rows.map(v=>v.path.join('/'))).size,12);
    assert.equal(rows.filter(v=>v.path[2]===(en?'Heavy cruiser':'重巡洋艦')).length,4);
    for(const {id,path} of rows){
      assert.deepEqual(path.slice(0,2),en?['Historical','Japan']:['歴史','日本']);
      assert.ok(path[3].endsWith(ships[id].periodExtra));
      assert.equal(path[4],expected[id]+' m');
    }
  }
  for(const {id,periodExtra,name,length} of fleet){
    const entry=sourceLedger.vessels[id],source=lengths.main[id];
    assert.equal(length,expected[id]);
    assert.equal(source.length,length);
    assert.ok(entry.refs[0].scope[0].includes(source.status));
    assert.ok(entry.refs.every(r=>!r.url));
    assert.equal(name,entry.name[0]);
    assert.match(name,/^(?:戦艦|航空母艦|重巡洋艦|軽巡洋艦|駆逐艦) [\d.]+m級$/);
    const opts=shell.split('\n').filter(s=>s.includes('<option value="'+id+'"'));
    assert.equal(opts.length,2,id);
    assert.ok(opts.every(s=>s.includes(name)&&s.includes(entry.name[1])&&s.includes(periodExtra)));
  }
});

test('all twelve historical ships enter the domestic chart and respond to helm and engine changes',()=>{
  const chart=makeCoast(coast);
  for(const {id,shaftCount} of fleet){
    const sim=startSim(ships,{features:[]},chart,id),b=sim.own;
    assert.equal(sim.mode,'north');
    assert.equal(b.spec,ships[id]);
    assert.equal(dockingGear(b.spec)?.kind,shaftCount===2?'twin':undefined,id);
    const speed=b.speed;
    sim.traffic=[];
    commandHelm(b,15);commandSpeed(b,7);
    for(let n=0;n<30;n++)advanceFrame(sim,1);
    assert.equal(sim.ended,null,id);
    assert.ok(b.heading>0&&b.speed>0&&b.speed<speed,id);
    const {turn,stop12}=performanceTrials(b.spec);
    assert.ok(turn.tactical>0&&turn.advance>0&&stop12.metres>0,id);
  }
});

test('no period ship can be selected or resumed overseas or in civilian-only domestic passages',()=>{
  const atlas=atlasCatalogue(),uraga=atlas.find(p=>p.main);
  const abroad=atlas.filter(p=>p.kind!=='view'&&(p.z!=='jp'||p.both));
  const modes=[...sailingRegions.filter(k=>!regions[k].domestic||regions[k].civilOnly),'ondoKure','world'];
  for(const {id} of fleet){
    const spec=ships[id];
    assert.ok(historicWarship(spec));
    assert.equal(civilianReport({appearance:id}),false);
    assert.equal(civilianReport({name:spec.name,type:60}),false);
    assert.ok(performanceCard({...spec},true).includes(spec.periodExtra));
    assert.equal(fits(uraga,id),'');
    for(const p of abroad)assert.ok(fits(p,id),id+' / '+p.uid);
    for(const mode of modes)assert.ok(excluded(mode,id)&&hiddenShip(mode,id),id+' / '+mode);
    assert.throws(()=>startWest(ships,'miami',id),RangeError);
    assert.throws(()=>newVoyage(spec,{x:.1,y:.1},0),/民間船/);
    const own={spec};
    assert.ok(resumeRestriction({mode:'north',own},{state:{mode:'miami',own}}));
  }
});
