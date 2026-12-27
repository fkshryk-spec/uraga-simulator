import test from 'node:test';
import assert from 'node:assert/strict';
import {labelContacts,reserveLabel,NEAR_METRES,CPA_METRES} from '../src/traffic-labels.js';

const sim={own:{x:0,z:0,dx:0,dz:-5}};
const ship=(x,z,more={})=>({x,z,dx:0,dz:0,...more});
const visible=(ships,mode)=>labelContacts(sim,ships,mode).map(row=>row.ship);

test('near is the default and includes the boundary independent of course or motion data',()=>{
  const near=ship(0,NEAR_METRES,{dz:undefined});
  const far=ship(0,NEAR_METRES+1);
  assert.deepEqual(visible([near,far]),[near]);
  assert.deepEqual(visible([near,far],'near'),[near]);
  assert.deepEqual(visible([near,far],'all'),[near,far]);
  assert.deepEqual(visible([near,far],'off'),[]);
});

test('distant contacts require a real, approaching CPA within the threshold',()=>{
  const close=ship(CPA_METRES,-4000);
  const wide=ship(CPA_METRES+1,-4000);
  const passed=ship(0,4000);
  const parallel=ship(0,-4000,{dz:-5});
  const missing=ship(0,-4000,{dz:undefined});
  const reference=ship(0,-4000,{reference:true});
  const ships=[wide,passed,parallel,missing,reference,close];
  assert.deepEqual(visible(ships),[close]);
  assert.equal(visible(ships,'all').length,ships.length);
  assert.equal(labelContacts(sim,ships)[0].prediction.seconds,800);
});

test('a missing reported vector never generates a spurious distant CPA when a snapshot is replaced',()=>{
  const contact=ship(0,-3000,{observed:true,id:1});
  const snapshot=properties=>({features:[{id:'1',properties}]});
  const voyage={...sim,feed:{snapshot:snapshot({sog:10,cog:0})}};
  assert.equal(labelContacts(voyage,[contact]).length,1);
  voyage.feed.snapshot=snapshot({sog:10,cog:null});
  assert.equal(labelContacts(voyage,[contact]).length,0);
});

test('nearest contact wins for both modes even over priority traffic without changing ship order',()=>{
  const nearest=ship(50,-200),ferry=ship(50,-300,{line:true}),far=ship(50,-2500);
  const input=[far,ferry,nearest];
  for(const mode of ['near','all']){
    const rects=[];
    const shown=visible(input,mode).filter(s=>reserveLabel(rects,400,s===nearest?160:180,s===nearest));
    assert.deepEqual(shown,[nearest]);
    assert.equal(reserveLabel(rects,400,226,true),true);
    assert.equal(reserveLabel(rects,670,226,false),true);
    assert.deepEqual(input,[far,ferry,nearest]);
  }
});
