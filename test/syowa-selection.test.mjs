import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {launchShips} from '../src/launch.js';
import {limitNote,excluded,syowaBlocked} from '../src/passage-rules.js';
import {startWest} from '../src/western.js';
import {snapshot,restore,resumeRestriction} from '../src/voyage-log.js';
import {newVoyage} from '../src/world-voyage.js';
import {latitude,mercator} from '../src/watch-geo.js';

const parts=[0,1,2,128,129];
const refusal=/砕氷船以外は入れません/;
test('Syowa · only the registered icebreaker is offered, at every departure point',()=>{
  const shipsMenu=Object.keys(ships).map(value=>({value,dataset:value==='icebreaker'?{route:'syowa'}:{}}));
  assert.deepEqual(launchShips(shipsMenu,true,'syowa').map(o=>o.value),['icebreaker']);
  assert.match(limitNote('syowa'),/ゲーム内の制限/);
  assert.match(syowaBlocked(),refusal);
  assert.match(syowaBlocked(true),/Icebreaker/);
  for(const key of [...Object.keys(ships),'','missing']){
    if(key==='icebreaker')continue;
    assert.match(excluded('syowa',key),refusal);
    for(const part of parts)assert.throws(()=>startWest(ships,'syowa',key,'archive',part),refusal);
  }
});

test('Syowa · a new ship, a relabelled model or a mismatched chart cannot resume the course',()=>{
  const abroad=startWest(ships,'fremantle','container');
  for(const part of parts){
    const sim=startWest(ships,'syowa','icebreaker','archive',part),before=sim.own;
    const entry=snapshot(sim);
    for(const spec of [ships.container,{...ships.container,appearance:'icebreaker'},ships.coastal499]){
      entry.state.own.spec=spec;
      assert.match(resumeRestriction(sim,entry),refusal);
      assert.throws(()=>restore(sim,entry),refusal);
      assert.equal(sim.own,before);
    }
    const saved=snapshot(abroad);
    saved.state.own.chartKey='syowa';
    assert.throws(()=>restore(abroad,saved),refusal);
    const mismatch=snapshot(sim);
    mismatch.state.mode='fremantle';
    assert.throws(()=>restore(sim,mismatch),refusal);
    restore(sim,snapshot(sim));
    assert.equal(sim.own.spec,ships.icebreaker);
  }
});

test('World · a non-icebreaker can still freely cross 60°S',()=>{
  const run=newVoyage(ships.container,mercator(39.58,-59.9999),180);
  run.update(20);
  assert.ok(latitude(run.own.y)<-60);
  assert.ok(run.own.sog>0);
});
