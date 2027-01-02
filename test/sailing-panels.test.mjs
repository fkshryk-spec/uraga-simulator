import test from 'node:test';
import assert from 'node:assert/strict';
import {resetSailingPanels} from '../src/bridge-readout.js';

const ids=['training','oceanData','chart','dash','views','rate'];
function helm(){
  const nodes=Object.fromEntries(ids.map(id=>{
    const flags=new Set(['panel','folded']);
    flags.toggle=(name,set)=>{if(set)flags.add(name);else flags.delete(name)};
    return [id,{classList:flags,scrollTop:65}];
  }));
  const find=id=>nodes[id], automatic=new Set(['chart','training']);
  const reset=phone=>resetSailingPanels(ids.map(id=>[id]),find,phone,automatic);
  const expanded=()=>ids.filter(id=>!find(id).classList.has('folded'));
  return {find,automatic,reset,expanded};
}
test('Fresh desktop departure keeps helm and view open; detail panels can reopen and close',()=>{
  const {find,automatic,reset,expanded}=helm();
  reset(false);
  assert.deepEqual(expanded(),['dash','views']);
  assert.equal(automatic.size,0);
  for(const id of ['training','oceanData','chart','rate']){
    const p=find(id);
    assert.equal(p.scrollTop,0);
    p.classList.toggle('folded',false);
    assert.ok(expanded().includes(id));
    p.classList.toggle('folded',true);
    assert.deepEqual(expanded(),['dash','views']);
  }
  find('rate').classList.delete('folded');
  reset(false);
  assert.deepEqual(expanded(),['dash','views']);
});
test('Portrait and landscape handsets restore only helm and view on desktop resize',()=>{
  const {find,automatic,reset,expanded}=helm();
  reset(true);
  assert.deepEqual(expanded(),[]);
  assert.deepEqual([...automatic],['dash','views']);
  for(const id of ids)if(automatic.delete(id))find(id).classList.delete('folded');
  assert.deepEqual(expanded(),['dash','views']);
});

import {autoPanel} from '../src/auto-panel.js';
test('Passage and Antarctic track pilots have a visible, single take-over action while rate is folded',t=>{
  class Element{
    classList={toggle(){}};
    append(){} insertBefore(){} setAttribute(){}
    click(){this.onclick();}
  }
  const nodes={spanStack:new Element(),trackPilot:new Element()};
  const old=globalThis.document;
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
  globalThis.document={
    createElement(){return Object.defineProperty(new Element(),'id',{
      set(id){this.name=id;nodes[id]=this;},get(){return this.name;}
    });},
    addEventListener(){},getElementById:id=>nodes[id]
  };
  let en=false,calls=0;
  const sim={own:{throttle:-1},ocean:{pilot:true}};
  nodes.trackPilot.onclick=()=>{calls++;sim.ocean.pilot=false;};
  const update=autoPanel(()=>sim,(ja,english)=>en?english:ja,()=>{});
  for(const syowa of [false,true]){
    sim.syowa=syowa;sim.ocean.pilot=true;en=syowa;
    update();
    assert.equal(nodes.apControl.hidden,false);
    assert.equal(nodes.apOceanManual.hidden,false);
    assert.equal(nodes.apToggle.hidden,true);
    assert.match(nodes.apOceanManual.textContent,en?/Take over/:/手動へ/);
    update(true);
    assert.equal(nodes.apControl.hidden,true);
    update();
    nodes.apOceanManual.click();nodes.apOceanManual.click();
    assert.equal(nodes.apOceanManual.hidden,true);
    assert.equal(sim.ocean.pilot,false);
  }
  assert.equal(calls,2);
});
