import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {launchShips,launchParts} from '../src/launch.js';
import {pickerRank} from '../src/launch-atlas.js';
import {itineraries,startWest} from '../src/western.js';
import {excluded,operatingDraft,restrictSelect} from '../src/passage-rules.js';
import {performanceCard,performanceTrials} from '../src/performance-card.js';
import {pilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {regions} from '../src/world.js';
import {presetTime} from '../src/preset.js';
import {indicated} from '../src/orders.js';
import {sourceLedger} from '../src/ship-sources.js';
import {advanceFrame,situations} from '../src/simulation.js';

// Exercise the same options that the bridge and departure screen share.
const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
function options(id){
  const html=shell.split('<select id="'+id+'"')[1].split('</select>')[0];
  return [...html.matchAll(/<option value="([^"]+)"([^>]*)>([^<]+)<\/option>/g)].map(([,value,attrs,text])=>({
    value,text,dataset:{
      en:attrs.match(/data-en="([^"]+)"/)?.[1],
      extra:attrs.includes('data-extra')?'':undefined,
      route:attrs.match(/data-route="([^"]+)"/)?.[1]
    }
  }));
}
const fleet=options('westShip'),parts=options('westPart');
test('setup keeps the 200 m cover scenario and moves late-arriving civilian options ahead of historic and naval entries',()=>{
  const cover=ships[situations.cargo[0]];
  assert.equal(cover,ships.container);
  assert.equal(cover.length,200);
  const ids=['container','escort','historic132','liner1912','sea.ferry@145','icebreaker','kurofune','usCarrier','jetfoil30'];
  const inputs=ids.map(value=>({value,dataset:{}}));
  const expected=['container','sea.ferry@145','icebreaker','jetfoil30','escort','historic132','liner1912','kurofune','usCarrier'];
  assert.deepEqual([...ids].sort((a,b)=>pickerRank(a)-pickerRank(b)),expected);
  // The ship filter spans every map, while departure still obeys the local route.
  assert.deepEqual(launchShips(inputs,true).map(o=>o.value),expected.filter(id=>id!=='icebreaker'));
  assert.deepEqual(launchShips(inputs,true,'syowa').map(o=>o.value),['icebreaker']);
  assert.deepEqual(inputs.map(o=>o.value),ids);
});
test('all playable ships appear in extras while the primary Uraga menu leads with civilian options',()=>{
  const primary=launchShips(fleet,false).map(o=>o.value);
  assert.deepEqual(primary,['container','cadetGinga','cadetSeiun','cadetNippon','cadetKaiwo',
    'container364','container400','lng','cape290','roro','bunker95','cable','coastal499','box499','oil499','cement499','izu118','cargoFerry121','jetfoil30','ferry73','ropax','ferry144','ferry145','cruise230','ferry199','ferry224','tanker','vlcc','pleasure','patrol428','jplh150','jplh140','jpl120','jpl95','jpl89','jpm72','jpm56','jps46','jps50','jpc35','jpc30','jpc23','jcl20','usnsc','usopc','usfrc','escort']);
  const playable=new Set(Object.values(situations).map(([id])=>id));
  playable.delete('escort190');
  const extras=launchShips(fleet,true);
  assert.equal(extras.length,playable.size);
  assert.deepEqual(new Set(extras.map(o=>o.value)),playable);
  assert.ok(extras.every(o=>o.text&&o.dataset.en));
});

test('LNG | one civilian four-tank carrier, sourced particulars and interpolated handling on all Uraga starts',()=>{
  const {lng,tanker,vlcc}=ships;
  assert.equal(fleet.filter(o=>o.text==='LNG船').length,1);
  assert.equal(lng.appearance,'lng');
  assert.deepEqual([lng.length,lng.beam,lng.draft,lng.tankCount,lng.serviceKnots],[289.5,49,11.9,4,19.5]);
  const record=sourceLedger.vessels.lng;
  assert.equal(record.refs[0].url,lng.draftSource);
  assert.match(record.note[0],/推定/);
  assert.equal(lng.handlingEstimate,true);
  const ratio=(lng.length-tanker.length)/(vlcc.length-tanker.length);
  for(const param of ['turnRatio','stopRatio','thrustLag','shiftDelay','rudderRate'])
    assert.ok(Math.abs(lng[param]-(tanker[param]+(vlcc[param]-tanker[param])*ratio))<.001,param);
  for(const id of ['lng','lng-south','lng-inbound','lng-outbound'])assert.equal(situations[id][0],'lng');
});

test('Capesize | loaded dimensions and slower response than the existing geared bulker',()=>{
  const {cape290:p,bulk190:b,vlcc:v}=ships;
  assert.deepEqual([p.length,p.beam,p.draft,p.holdCount,p.serviceKnots],[292,45,18.2,9,15.3]);
  const record=sourceLedger.vessels.cape290;
  assert.equal(record.refs[0].url,p.draftSource);
  assert.match(record.refs[1].scope[0],/9船倉/);
  assert.match(performanceCard(p),/補間した推定/);
  assert.equal(p.handlingEstimate,true);
  const fraction=(p.length-b.length)/(v.length-b.length);
  for(const k of ['turnRatio','stopRatio','thrustLag','shiftDelay','yawLag','rudderRate'])
    assert.ok(Math.abs(p[k]-b[k]-(v[k]-b[k])*fraction)<.00001,k);
  const trial=performanceTrials(p),smaller=performanceTrials(b);
  assert.ok(trial.turn.tactical>smaller.turn.tactical);
  assert.ok(trial.stop12.metres>smaller.stop12.metres);
  assert.ok(p.thrustLag>b.thrustLag&&p.shiftDelay>b.shiftDelay);
  for(const id of ['cape290','cape290-south','cape290-inbound','cape290-outbound']){
    assert.equal(situations[id][0],'cape290');
    assert.equal(rulesFor(id).id,'uraga');
  }
  assert.deepEqual(pilotBoarding('cape290'),pilotBoarding('cargo'));
});

test('Capesize | non-fit approaches are disabled in the vessel menu and cannot be started directly',()=>{
  const option={value:'cape290',dataset:{},textContent:ships.cape290.name};
  const menu={value:'cape290',options:[option]};
  for(const mode of ['oarai','aomori','niigata','maizuruEast','cairns','honiara','chaophraya']){
    menu.value='cape290';
    restrictSelect(menu,mode,false);
    assert.ok(option.disabled,mode);
    assert.match(option.title,/推定.*喫水18.2 m/);
    assert.notEqual(menu.value,'cape290');
    assert.throws(()=>startWest(ships,mode,'cape290'),RangeError,mode);
  }
  restrictSelect(menu,'longbeach',true);
  assert.equal(option.disabled,false);
  assert.equal(option.textContent,ships.cape290.name);
  assert.match(excluded('panama','cape290'),/喫水/);
});

test('the geared bulk carrier is offered only at Djibouti, with its own source entry',()=>{
  const id='bulk190',spec=ships[id];
  assert.equal(sourceLedger.vessels[id].name[0],spec.name);
  assert.equal(sourceLedger.vessels[id].refs[0].url,spec.draftSource);
  assert.equal(spec.appearance,id);
  assert.ok(spec.length<200&&spec.beam<=32.3);
  assert.ok(!launchShips(fleet,false,'djibouti').some(o=>o.value===id));
  for(const route of Object.keys(itineraries)){
    const offered=launchShips(fleet,true,route).filter(o=>o.value===id);
    assert.equal(offered.length,route==='djibouti'?1:0,route);
    assert.equal(!excluded(route,id),route==='djibouti',route);
  }
  const sim=startWest(ships,'djibouti',id);
  assert.equal(sim.own.spec,spec);
  assert.equal(sim.freeSailing,true);
  advanceFrame(sim,1);
  assert.equal(sim.ended,null);
});

test('each ship can start at every selectable western waypoint and current branch',()=>{
  for(const [mode,route] of Object.entries(itineraries)){
    for(const {value:part} of launchParts(parts,mode)){
      for(const flow of route.westPoints?['archive','N','S']:['archive']){
        for(const {value:id} of fleet){
          const label=[mode,part,flow,id].join(' / ');
          if(excluded(mode,id)){
            assert.throws(()=>startWest(ships,mode,id,flow,Number(part)),RangeError,label);
            continue;
          }
          const sim=startWest(ships,mode,id,flow,Number(part),presetTime(12));
          assert.equal(sim.own.spec,ships[id],label);
          const canalSpeed=ships[id].model==='tanker'&&ships[id].draft>44*.3048?7.5:8.6;
          const strait=['bosporus','dardanelles'].includes(mode)||mode==='blacksea'&&part==='0'||mode==='redSea'&&part==='2';
          const nagoyaApproach=mode==='irago'&&['2','147'].includes(part);
          assert.equal(indicated(sim.own),mode==='ryukyu'?(part==='0'?4:6):mode==='ikiTsushima'?(part==='0'?3:4):mode==='ondoKure'?6:id==='pleasure'||['15','16'].includes(part)?0:nagoyaApproach?Math.min(8,ships[id].maxKnots):regions[mode]?.port?6:id==='kurofune'?8:mode==='suez'||mode==='redSea'&&part==='1'?canalSpeed:mode==='panama'?8.5:strait?10:Math.min(12,ships[id].maxKnots),label);
          advanceFrame(sim,1);
          assert.equal(sim.ended,null,label);
          assert.ok(sim.time>0&&Number.isFinite(sim.own.x+sim.own.z+sim.own.speed),label);
        }
      }
    }
  }
});
