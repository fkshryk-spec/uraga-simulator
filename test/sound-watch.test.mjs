import test from 'node:test';
import assert from 'node:assert/strict';
import {createWatch} from '../src/sound-watch.js';

function setup(){
  const events={},calls=[];
  const watch=createWatch({
    addEventListener:(k,f)=>events[k]=f,
    removeEventListener:k=>delete events[k]
  });
  const sim={own:{x:0,z:0,dx:0,dz:0},time:1e10,rate:1e8};
  const run=(dt,on=true,options={watch:true,watchMinutes:3})=>watch(sim,dt,on,options,(...a)=>calls.push(a));
  return {calls,events,watch,sim,run};
}
test('Watch uses active real seconds, ignores key repeat, clears after real input',()=>{
  const {run,events,calls,watch}=setup();
  run(4000,true,{});run(6000,false);
  run(179);events.keydown({isTrusted:true,repeat:true});events.pointerdown({isTrusted:false});
  assert.deepEqual(calls,[]);
  run(1);run(15);run(15);run(89);
  assert.deepEqual(calls,[['watch',0],['watch',1],['watch',2]]);
  run(1);run(1000);events.pointerdown({isTrusted:true});
  assert.deepEqual(calls.slice(3),[['watch',3],['watch',-1]]);
  run(179);events.keydown({isTrusted:true});run(179);
  assert.equal(calls.length,5);
  run(1);watch.reset();watch.dispose();
  assert.deepEqual(calls.slice(5),[['watch',0],['watch',-1]]);
  assert.deepEqual(events,{});
});
test('Watch intervals, disabling, departure reset',()=>{
  const {run,calls,sim}=setup();
  for(const m of [3,6,9,12]){
    const o={watch:true,watchMinutes:String(m)};
    run(60*m-1,true,o);sim.own={};run(1,true,o);
    assert.deepEqual(calls,[]);
    run(60*m-1,true,o);run(1,true,{});
    assert.deepEqual(calls.splice(0),[['watch',0],['watch',-1]]);
  }
});
test('Bridge alerts need actual evidence and clear before re-triggering',()=>{
  const {run,calls,sim}=setup();
  const t={x:0,z:100,observed:true,id:12,dz:-4,dx:0};
  sim.traffic=[t];sim.depthUnverified=true;sim.west={wrongLane:true};
  sim.own.rudder=35;sim.own.order=-10;
  run(1);
  assert.deepEqual(calls,[]);
  sim.feed={snapshot:{features:[{id:12,properties:{sog:8,cog:0}}]}};
  sim.shallowWarning=true;sim.west.nav={off:3};
  sim.own.engineFault=true;sim.own.rudderFault=true;
  run(1);run(1);
  assert.deepEqual(calls.splice(0),[['rudder'],['engine'],['depth'],['track'],['cpa']]);
  t.dz=4;run(1);t.dz=-.01;run(1);t.dz=-4;run(1);
  assert.deepEqual(calls,[['cpa']]);
});
