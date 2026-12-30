import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {advanceFrame,makeCoast,startSim} from '../src/simulation.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {gameEntry,decodeEntry,restoreGame} from '../src/atlas-store.js';
import {pilotOptions} from '../src/auto-steering.js';

const chart=makeCoast(coast);
function launch(id){
  const s=startSim(ships,{features:[]},chart,id);
  applyPilotBoarding(s);
  s.epoch=Date.UTC(2026,4,20);s.traffic=[];
  return s;
}
function resume(s,legacy=false){
  const id=s.scenario,key=id==='cargo'?'container':'escort';
  const data=gameEntry(s,{id,key,part:0,weather:'fair'});
  if(legacy){
    delete data.trip.yokoLeaving;delete data.trip.yokoExit;
  }
  const record=decodeEntry(JSON.stringify({name:'Uraga',version:1,at:s.epoch,data}));
  const restored=launch(id);
  restoreGame(restored,record.data);
  assert.deepEqual(restored.zone,s.zone);
  assert.deepEqual(pilotOptions(restored),pilotOptions(s));
  return restored;
}

test('legacy merchant save resumes on the correct side of the Uraga pilot leg',()=>{
  const s=launch('cargo');
  advanceFrame(s,100);
  const before=resume(s,true);
  assert.ok(before.trip.pilotApproach);
  assert.deepEqual(before.trip.pilotLeg,s.trip.pilotLeg);
  advanceFrame(before,660);
  assert.equal(before.zone.id,'uraga');
  assert.equal(before.trip.pilotApproach,false);
  const inside=resume(before,true);
  assert.equal(inside.trip.pilotApproach,false);
  assert.ok(pilotOptions(inside).includes('route'));
  advanceFrame(inside,1);
  assert.equal(inside.ended,null);
  assert.equal(inside.zone.id,'uraga');
});

test('the previous position for E-line detection is the saved fix in both directions',()=>{
  for(const id of ['inbound','outbound']){
    const s=launch(id);
    advanceFrame(s,250);
    assert.ok(id==='inbound'?s.trip.crossedE:s.trip.exited);
    const restored=resume(s);
    assert.deepEqual(restored.trip.position,s.trip.position);
    assert.equal(restored.trip.crossedE,s.trip.crossedE);
    assert.equal(restored.trip.exited,s.trip.exited);
    advanceFrame(restored,1);
    assert.equal(restored.ended,null);
  }
});

test('portable saves keep an intentional western departure distinct from a through passage',()=>{
  const s=launch('north');
  s.trip.yokoLeaving=true;
  const leaving=resume(s);
  assert.ok(leaving.trip.yokoLeaving);
  assert.ok(!pilotOptions(leaving).includes('route'));
  s.trip.yokoLeaving=false;s.trip.yokoExit=true;
  assert.ok(resume(s).trip.yokoExit);
});
