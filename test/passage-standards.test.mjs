import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflight,pilotStandard,hayatoAdvice} from '../src/pilotage.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,westInfo} from '../src/western.js';
import {presetTime} from '../src/preset.js';
const tr=(j,e)=>j;
test('Kanmon standard, LOA inclusive and conditional UKC',()=>{
  for(const night of [true,false]){
    const length=night?295:330;
    assert.equal(preflight('kanmon',{length,draft:11.4},night).blocked,false);
    assert.equal(preflight('kanmon',{length:length+.001,draft:10},night).blocked,true);
  }
  assert.equal(pilotStandard({draft:10.4}).tideCheck,false);
  assert.equal(pilotStandard({draft:10.41}).tideCheck,true);
  assert.equal(pilotStandard({draft:11.4,tide:1.11}).failsUKC,false);
  assert.equal(pilotStandard({draft:11.4,tide:1.109}).failsUKC,true);
  assert.equal(pilotStandard({draft:11.401}).tooDeep,true);
});
test('Do not infer dangerous goods or GT',()=>{
  const check=(gt,dangerous,night=true,passenger=false)=>pilotStandard({gt,dangerous,night,passenger});
  assert.equal(check(10000,true).nightGT,true);
  assert.equal(check(9999,true).nightGT,false);
  assert.equal(check(10000,true,false).needsEscort,true);
  assert.equal(check(10000,false).nightGT,false);
  assert.equal(check(60000,false).nightGT,true);
  assert.equal(check(60000,false,true,true).nightGT,false);
  assert.equal(check(60000,false,true,true).maxCurrent,3);
  assert.equal(check(80000,false,true,true).nightGT,true);
  assert.equal(check(undefined,true).nightGT,false);
  assert.equal(pilotStandard({length:250}).needsEscort,true);
  assert.equal(pilotStandard({height:56}).consult,true);
  assert.equal(pilotStandard({height:61}).tooTall,false);
  assert.equal(pilotStandard({height:62,estimatedHeight:true}).tooTall,false);
});
test('Kanmon departures exclude oversize or deep ships across three routes only',()=>{
  for(const id of ['kanmon','kanmonEast','kureKanmon'])for(const night of [true,false]){
    for(const key of ['container364','container','vlcc','usCarrier'])assert.equal(preflight(id,ships[key],night).blocked,true);
    for(const key of ['escort','tanker','liner1912'])assert.equal(preflight(id,ships[key],night).blocked,false);
  }
  assert.equal(preflight('cargo',ships.vlcc,true).blocked,false);
  assert.equal(preflight('kurushima',ships.container,true).blocked,false);
  assert.match(preflight('kurushimaEast',ships.container,false).message,/転流/);
});
test('Hayatomo rule and pilot margins differ, use station value rather than attenuated field',()=>{
  const v={name:'関門海峡・早鞆瀬戸',flow:'E',knots:1,stationKnots:6,forecast:true};
  const check=(s,id='kanmon')=>hayatoAdvice(id,v,s,ships.escort,false);
  assert.match(check(9.99).text,/法令・水先/);
  assert.match(check(10).text,/水先標準の速力未満/);
  assert.equal(check(11).warn,false);
  assert.equal(check(7,'kanmonEast').warn,false);
  assert.equal(check(6,'kurushima'),null);
});
test('Native west simulation returns a reference tide and renders the guidance',()=>{
  const sim=startWest(ships,'kanmon','escort','archive',1,presetTime(12));
  const info=westInfo(sim,tr);
  assert.match(info.cue,/右側通航/);
  assert.ok(Number.isFinite(sim.west.local.stationKnots));
});
