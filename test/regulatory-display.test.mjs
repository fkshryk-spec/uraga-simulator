import test from 'node:test';
import assert from 'node:assert/strict';
import {itineraries,startWest} from '../src/western.js';
import {sailingRegions} from '../src/world.js';
import {situations} from '../src/simulation.js';
import {pilotAdvice} from '../src/pilot-display.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {entryEstimate,chartSpace,fitReasons,waterDimensions} from '../src/harbour-space.js';
import {rulesFor,normalizeAudit,statusText,fieldKeys,routeReviews} from '../src/regulatory-audit.js';
import {excluded,limitNote} from '../src/passage-rules.js';
import ships from '../data/ships.json' with {type:'json'};

test('every departure has five evidence states · missing data is never a zero limit',()=>{
  for(const id of new Set([...Object.keys(itineraries),...sailingRegions,...Object.keys(situations)])){
    const r=rulesFor(id);
    assert.notEqual(r.name,id,id);
    for(const k of fieldKeys){
      const f=r.fields[k];
      assert.equal(typeof f.verified,'boolean',id);
      if(f.verified)assert.ok(f.note&&new URL(f.url).protocol.startsWith('http'),id);
      else assert.equal(f.url,null,id);
    }
    if(r.status==='確認済み')assert.equal(r.count,5,id);
    assert.ok(routeReviews(id).every(Boolean));
  }
  assert.equal(normalizeAudit('unknown',{speed:{note:'12kt'}}).status,'未確認');
  assert.equal(rulesFor('unlisted').status,'未確認');
  assert.equal(statusText(rulesFor('cebu')),'法規未確認');
  assert.equal(statusText(rulesFor('rotterdam')),'法規は部分確認');
  assert.equal(statusText(rulesFor('melbourne')),'法規確認済み');
  assert.notEqual(rulesFor('kanmon').fields.boarding.lon,rulesFor('kanmonEast').fields.boarding.lon);
  assert.equal(rulesFor('kurushima').fields.boarding.verified,false);
  assert.equal(rulesFor('oarai').fields.boarding.verified,false);
});
test('physical estimates use metres, not statutory restrictions or ship class cutoffs',()=>{
  for(const k of ['piraeus','busan','cebu','manila','rotterdam','singaporeStrait','kaohsiung']){
    assert.equal(excluded(k,'container364'),'');
    assert.doesNotMatch(limitNote(k),/220|33m|14m/);
    assert.ok(excluded(k,'escort'));
  }
  const blocked=entryEstimate('oarai',ships.container364,itineraries.oarai.chart);
  assert.ok(blocked.blocked);
  assert.match(blocked.message,/推定：この船型は入港困難.*16 m.*8 m/);
  assert.equal(entryEstimate('oarai',ships.ferry144,itineraries.oarai.chart).blocked,false);
  assert.equal(entryEstimate('rotterdam',ships.container364,itineraries.rotterdam.chart).blocked,false);
  assert.equal(entryEstimate('kaohsiung',ships.vlcc,itineraries.kaohsiung.chart).blocked,true);
  assert.equal(fitReasons(ships.container364,{}).length,0);
  assert.equal(fitReasons(ships.container364,{width:50,basin:360,depth:16}).length,3);
  assert.equal(fitReasons(ships.container364,{width:51,basin:364,depth:16.1}).length,0);
  for(const d of Object.values(waterDimensions))assert.ok(d.note&&new URL(d.url).hostname);
});
test('two banks are measured across the actual track. Open water has no synthetic limit',()=>{
  const route=[[0,.04],[0,.001],[0,0]];
  const bank=(a,b)=>[[a,-.02],[a,.05],[b,.05],[b,-.02]];
  assert.deepEqual(chartSpace(route,[bank(.0001,.03)]),{});
  const narrow=chartSpace(route,[bank(-.001,-.03),bank(.0001,.03)]);
  assert.ok(narrow.width>115&&narrow.width<130);
  assert.ok(narrow.basin<200&&narrow.basin>=narrow.width);
  assert.ok(fitReasons(ships.container364,narrow).length);
});
test('H signal and subtitles follow successful boarding and never change the helm',()=>{
  const sim=startWest(ships,'niigata','ferry144');
  assert.equal(pilotAdvice(sim,null),'');
  assert.ok(applyPilotBoarding(sim,0));
  const saved=structuredClone(sim.own);
  const captions=[0,13,23,33].map(t=>{sim.time=t;return pilotAdvice(sim,{current:45});});
  assert.match(captions[0],/乗船済み/);
  assert.match(captions[1],/045.0°/);
  assert.match(captions[2],/速力/);
  assert.match(captions[3],/タグボート/);
  assert.deepEqual(sim.own,saved);
  assert.equal(applyPilotBoarding(sim),null);
});

