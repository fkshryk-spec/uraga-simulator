import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePosition,readPosition} from '../src/ghost-link.js';
import {signalLimiter,signalControls,callLabel,readExtra,readGear} from '../src/ghost-signals.js';
import {gearMarkers} from '../src/ghost-gear.js';
import * as T from '../vendor/three.module.min.js';

const id='aa00000000000001',time=1800000000000,now=30000;
const fishing={method:'gill',deployed:true,range:152,buoys:[[7,-8],[0,152]]};
test('Signal limiter · repeat, burst and vocabulary checks on both ends',()=>{
  const limit=signalLimiter();
  assert(limit.take(1,0));assert(!limit.take(1,11999));assert(!limit.take(2,1499));
  assert(limit.take(2,1500));assert(limit.take(13,3000));assert(!limit.take(4,12999));
  assert(limit.take(1,13000));assert(!limit.take('1',15000));
  assert.equal(callLabel(13,false),'ありがとう');assert.equal(callLabel(13,true),'Thank you');
  assert.equal(callLabel('https://example.invalid',true),'');
});
test('Ghost extras are tied to a fresh accepted pose, bounded, numeric and single use',()=>{
  const row={next:{id,time},at:now},gear=[1,1,152,7,-8,0,152];
  for(const bad of [[0,1,50,0],[1,1,3,2000,2000],[1,1,2001],[1,0,2,1,2],['gill',1,30],[1,1,NaN],[1,1,30,...Array(10).fill(1)]]){
    assert.equal(readGear(bad),undefined);
  }
  const msg=[id,-1,time,11,gear];
  for(const a of [[id,-1,time,14,gear],[id,-1,time,'Hello',gear],[id,-1,time+1,11,gear]]){
    readExtra(row,a,now,false);assert(!row.call);assert(!row.gear);
  }
  readExtra(row,msg,now+3001,false);assert(!row.call);
  readExtra(row,msg,now,false);assert.equal(row.call,11);assert.deepEqual(row.gear,fishing);
  readExtra(row,[id,-1,time,1,null],now+100,false);assert.equal(row.call,11);assert.deepEqual(row.gear,fishing);
});
test('Sharing gate, hidden menu, no audio by default, short call with no log, gear clear',t=>{
  function createElement(tag){
    return {tag,style:{},items:[],append(item){this.items.push(item);},remove(){},setAttribute(){}};
  }
  const globals={document:{createElement,body:createElement('body'),documentElement:{lang:'ja'}},window:{addEventListener(){}}};
  for(const [k,v] of Object.entries(globals)){
    const old=globalThis[k];globalThis[k]=v;
    t.after(()=>{if(old===undefined)delete globalThis[k];else globalThis[k]=old;});
  }
  const panel=createElement('div'),row={next:{id,time},at:now};
  const ui=signalControls(panel,null,new Map([[id,row]]));
  const [toggle,menu]=document.body.items;
  assert(toggle.hidden&&menu.hidden);
  assert(!panel.items[1].items[0].checked);
  ui.visible(true,now);toggle.onclick();assert(!menu.hidden);
  const buttons=menu.items.slice(1).flatMap(group=>group.items[1].items);
  assert.equal(buttons.length,13);
  buttons[12].onclick();assert(ui.pending);assert(menu.hidden);
  const pose=[id,time],extra=readPosition(encodePosition(ui.extra(pose,fishing)));
  assert.deepEqual(extra,[id,-1,time,13,[1,1,152,7,-8,0,152]]);
  assert(!ui.pending);
  readExtra(row,extra,now,false);
  const g={};ui.decorate(g,row,now);
  assert.deepEqual(g.fisheryShare,fishing);assert.equal(g.signalCode,13);
  const expired={};ui.decorate(expired,row,now+4501);assert(!expired.signalCode);assert(expired.fisheryShare);
  const stale={};ui.decorate(stale,row,now+6000);assert(!stale.fisheryShare);
  assert.deepEqual(ui.extra(pose,null),[id,-1,time,0,null]);
  assert.equal(ui.extra(pose,null),undefined);
  ui.visible(false);toggle.onclick();buttons[2].onclick();assert(!ui.pending);ui.dispose();
});
test('Fishing overlay · world-axis buoy positions never enter ship collision geometry',()=>{
  const scene=new T.Scene(),markers=gearMarkers(T,scene);
  markers.update(13,24,fishing.buoys);
  const group=scene.children[0],line=group.children[0];
  assert.equal(line.geometry.drawRange.count,2);
  assert.equal(group.children[1].position.x,7);assert.equal(group.children[2].position.z,152);
  markers.dispose();assert(!scene.children.length);
});
