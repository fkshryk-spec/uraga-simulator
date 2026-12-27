import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {launchShips,launchParts} from '../src/launch.js';
import {itineraries,startWest} from '../src/western.js';
import {excluded,operatingDraft} from '../src/passage-rules.js';
import {regions} from '../src/world.js';
import {presetTime} from '../src/preset.js';
import {indicated} from '../src/orders.js';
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
test('all playable ships appear in extras while the primary Uraga menu stays unchanged',()=>{
  const primary=launchShips(fleet,false).map(o=>o.value);
  assert.deepEqual(primary,['container','container364','ropax','tanker','vlcc','pleasure','escort']);
  const playable=new Set(Object.values(situations).map(([id])=>id));
  playable.delete('asev');
  const extras=launchShips(fleet,true);
  assert.equal(extras.length,playable.size);
  assert.deepEqual(new Set(extras.map(o=>o.value)),playable);
  assert.ok(extras.every(o=>o.text&&o.dataset.en));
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
          const strait=['bosporus','dardanelles'].includes(mode)||mode==='blacksea'&&part==='0';
          assert.equal(indicated(sim.own),id==='pleasure'?0:regions[mode]?.port?6:id==='kurofune'?8:mode==='suez'?canalSpeed:mode==='panama'?8.5:strait?10:12,label);
          advanceFrame(sim,1);
          assert.equal(sim.ended,null,label);
          assert.ok(sim.time>0&&Number.isFinite(sim.own.x+sim.own.z+sim.own.speed),label);
        }
      }
    }
  }
});
