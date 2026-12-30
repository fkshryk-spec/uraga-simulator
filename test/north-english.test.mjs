import test from 'node:test';
import assert from 'node:assert/strict';
import {northEnglish as en} from '../src/north-en.js';
import {routes,ports,notes,marks} from '../src/north-routes.js';
import {gulfDimensions} from '../src/gulf-dimensions.js';
import {groupFor,fleet,initial,chart,embark,sampleState,limits} from '../src/north-voyage.js';
import {berthText} from '../src/gulf-info.js';
import {localWater} from '../src/coastal-water.js';
import {nordicRule} from '../src/nordic-ice.js';

const assertEnglish=value=>{
  if(value==null)return;
  const output=en(value);
  assert.doesNotMatch(output,/[ぁ-ゖァ-ヶ一-龠]/,String(value)+' → '+output);
  if(value)assert.notEqual(output,'');
};

test('Ocean routes, ships, seasons and passage checks have English labels',()=>{
  for(const r of routes){
    const t=chart(r),o=initial(t);
    assertEnglish(r.name);assertEnglish(r.note);assertEnglish(notes[r.region]);assertEnglish(r.region==='no'?nordicRule(r):'');
    for(const p of t.stages)assertEnglish(p.name);
    for(const ship of fleet(groupFor(r))){assertEnglish(ship.name);const lim=limits({...o,ship},t);assertEnglish(lim.note);assertEnglish(lim.error)}
    for(const season of ['summer','winter','aurora','today']){
      const s=embark({...o,season},t),{w,ice:i}=sampleState(s,{});
      assertEnglish(s.segment);assertEnglish(localWater(s));assertEnglish(w.kind);assertEnglish(w.source);
      if(i)for(const key of ['status','kind','radio','source','reason','permit'])assertEnglish(i[key]);
    }
  }
});

test('Ocean port names, berth metadata and signals have English labels',()=>{
  for(const p of ports){
    assertEnglish(p.name);
    assertEnglish(p.note);
    if(p.coastal||p.gulf)assertEnglish(berthText(p,{length:125,beam:23,draft:8}));
  }
  for(const p of marks)assertEnglish(p.name);
  for(const p of Object.values(gulfDimensions))assertEnglish(p.note);
});
