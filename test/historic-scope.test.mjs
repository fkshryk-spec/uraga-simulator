import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {regions} from '../src/world.js';
import {itineraries,startWest} from '../src/western.js';
import {startSim,situations,advanceFrame} from '../src/simulation.js';
import {launchShips,launchParts} from '../src/launch.js';
import {limitNote,restrictSelect,excluded} from '../src/passage-rules.js';
import {restore,snapshot,voyageLog} from '../src/voyage-log.js';
import {newVoyage} from '../src/world-voyage.js';
import {entryEstimate} from '../src/harbour-space.js';

const xml=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
function options(id){
  const html=xml.split('<select id="'+id+'"')[1].split('</select>')[0];
  return [...html.matchAll(/<option value="([^"]+)"([^>]*)>([^<]*)<\/option>/g)].map(([,value,attrs,textContent])=>({
    value,textContent,dataset:{route:attrs.match(/data-route="([^"]+)"/)?.[1],extra:attrs.includes('data-extra')?'':undefined}
  }));
}
const starts=options('westPart');
for(const value of Object.keys(regions.cubaLoop.starts)){
  if(+value>=3)starts.push({value,dataset:{route:'cubaLoop'}});
}
const historic=['kurofune','historic132'];
const abroad=id=>!!regions[id]&&!regions[id].domestic;

test('The two historic passenger-model warships are domestic only at all departure points',()=>{
  for(const id of Object.keys(itineraries)){
    const restricted=abroad(id)||['iwoto','minamitori','ondoKure'].includes(id);
    const parts=launchParts(starts,id);
    assert.ok(parts.length>=3,id);
    if(abroad(id))assert.match(limitNote(id),id==='syowa'?/砕氷船専用/:/海外海域では民間船と巡視船のみ選択できます/);
    for(const key of historic){
      const select={value:key,options:options('westShip')};
      const visible=launchShips(select.options,true,id);
      assert.equal(visible.some(o=>o.value===key),!restricted,id+' '+key);
      assert.equal(visible.some(o=>o.value==='liner1912'),id!=='ondoKure'&&id!=='syowa',id);
      restrictSelect(select,id,false);
      const item=select.options.find(o=>o.value===key);
      assert.equal(item.hidden,restricted,id);
      assert.equal(item.disabled,restricted,id);
      assert.equal(!!excluded(id,key),restricted,id);
      if(restricted)assert.equal(select.value,id==='syowa'?'icebreaker':['chaophraya','ondoKure'].includes(id)?'pleasure':'container');
      else assert.equal(select.value,key);
      for(const {value} of parts){
        const launch=()=>startWest(ships,id,key,'archive',+value);
        if(restricted)assert.throws(launch,id==='syowa'?/砕氷船専用/:/民間船|商船/,id+' '+key+' '+value);
        else {
          const sim=launch();
          assert.equal(sim.own.spec,ships[key]);
          assert.ok(Number.isFinite(sim.own.x)&&Number.isFinite(sim.own.z));
          assert.equal(entryEstimate(id,ships[key],itineraries[id].chart,+value).blocked,false,id+' '+key);
        }
      }
      restrictSelect(select,'tsugaru',false);
      assert.ok(!item.disabled&&!item.hidden);
    }
  }
});
test('Oarai warns on the historical exercise draft without changing chart depth, beam or other vessels',()=>{
  const check=(spec,part=0,en=false)=>entryEstimate('oarai',spec,itineraries.oarai.chart,part,undefined,en);
  for(const part of [0,1,2]){
    const result=check(ships.historic132,part);
    assert.equal(result.blocked,false);
    assert.equal(result.space.depth,8);
    assert.match(result.message,/歴史演習に限り出航可.*喫水8\.28 m.*水深8 m/);
    assert.match(check(ships.historic132,part,true).message,/Historical exercise.*depth warning/);
    const sim=startWest(ships,'oarai','historic132','archive',part);
    assert.equal(sim.own.spec.draft,8.28);
    advanceFrame(sim,10);
    assert.equal(sim.ended,null);
  }
  assert.equal(check({...ships.historic132,beam:150}).blocked,true);
  assert.equal(check({...ships.historic132,appearance:'other'}).blocked,true);
  assert.equal(check(ships.container364).blocked,true);
  assert.doesNotMatch(check(ships.kurofune).message,/歴史演習/);
});
test('Tokyo Bay fixed historical exercises are unchanged, open world has no historic launch',()=>{
  for(const key of historic){
    const sim=startSim(ships,{features:[]},{},key);
    assert.equal(sim.own.spec,ships[key]);
    assert.equal(sim.scenario,key);
    assert.throws(()=>newVoyage(ships[key],{x:.5,y:.5},90),/民間船/);
  }
  for(const [id,[key]] of Object.entries(situations)){
    assert.ok(!abroad(id));
    if(historic.includes(key))assert.equal(id,key);
  }
});
test('Overseas restores reject both ships without replacing the live state or losing the checkpoint',()=>{
  for(const key of historic){
    const jp=startWest(ships,'tsugaru',key);
    const saved=snapshot(jp);
    restore(jp,saved);
    assert.equal(jp.own.spec,ships[key]);
    for(const id of Object.keys(itineraries).filter(abroad)){
      const sim=startWest(ships,id,id==='syowa'?'icebreaker':'container'),original=sim.own;
      const page=snapshot(sim);
      page.state.own.spec=structuredClone(ships[key]);
      const blocked=id==='syowa'?/砕氷船専用/:/海外海域では民間船と巡視船のみ/;
      assert.throws(()=>restore(sim,page),blocked);
      assert.throws(()=>restore(sim,saved),blocked);
      assert.equal(sim.own,original);
      page.state.own.spec=ships.liner1912;
      if(id==='syowa'){assert.throws(()=>restore(sim,page),blocked);continue;}
      restore(sim,page);
      assert.equal(sim.own.spec,ships.liner1912);
    }
    const log=voyageLog();
    log.save(jp);
    log.pages[0].state.own.chartKey='cuba';
    assert.throws(()=>log.resume(jp,0),/海外海域/);
    assert.equal(log.pages.length,1);
    assert.equal(jp.own.chartKey,'tsugaru');
  }
});
