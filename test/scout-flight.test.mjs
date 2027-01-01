import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scouts,parkedScout,stepScout,scoutBlock,scoutStatus,scoutWarning} from '../src/scout-flight.js';
const c={deck:14,width:35,length:240,heading:0,shipKt:30,windKt:30,bearing:0,wave:.5,allowed:true};
const advance=(s,dt,cmd='',opts={})=>stepScout(s,dt,{...c,...opts},cmd);
function ready(i){
  const s=parkedScout(i);
  advance(s,15,'prepare');
  assert.equal(s.remaining,105);
  assert.ok(scoutStatus(s,true));
  advance(s,105);
  assert.equal(s.phase,'ready');
  return s;
}
function airborne(i){
  const s=ready(i);
  advance(s,1,'launch');
  assert.equal(s.phase,'launch');
  advance(s,14);
  assert.equal(s.phase,'flight');
  assert.ok(s.y>c.deck);
  return s;
}
test('Flight area, speed, wind and wave limits are checked at the command',()=>{
  const s=parkedScout(0);
  advance(s,130,'prepare',{allowed:false});
  assert.equal(s.phase,'park');
  assert.ok(scoutWarning(s,true));
  const w=ready(3);
  for(const patch of [{allowed:false},{windKt:41},{bearing:320},{wave:2}]){
    advance(w,3,'launch',patch);
    assert.equal(w.phase,'ready');
    assert.ok(scoutWarning(w));
  }
  assert.equal(scoutBlock({...c,bearing:330},false),'');
  assert.equal(scoutBlock({...c,windKt:24},false),'speed');
  assert.equal(scoutBlock({...c,windKt:0,bearing:180},true),'');
});
test('Manual command changes turn and height, accelerated stall has a recovery',()=>{
  const s=airborne(0);
  const before=s.y;
  advance(s,5,'',{manual:true,bank:30,climb:6,throttle:170});
  assert.ok(s.bank>0&&s.yaw>0&&s.y>before&&s.radius>0);
  advance(s,18,'',{manual:true,bank:60,climb:10,throttle:50});
  assert.equal(s.warning,'stall');
  assert.ok(s.vs<0&&s.y>=1);
  advance(s,25);
  assert.equal(s.warning,'');
  assert.ok(s.vs>0);
});
test('All seven types complete their separate deck or water recovery paths',()=>{
  assert.equal(scouts.length,7);
  for(const [i,f] of scouts.entries()){
    const s=airborne(i),seen=new Set();
    advance(s,0,'return');
    for(let t=0;t<700;t++){
      advance(s,1);
      assert.ok([s.x,s.y,s.z,s.kt,s.bank,s.yaw,s.vs].every(Number.isFinite));
      seen.add(s.phase);
      if(['park','alongside'].includes(s.phase))break;
    }
    assert.ok(seen.has('approach'),f.name);
    assert.equal(seen.has('brake'),!f.float);
    assert.equal(seen.has('water'),f.float);
    if(f.float){
      assert.ok(seen.has('taxi'));
      advance(s,30);
      assert.equal(s.phase,'alongside');
      assert.equal(s.y,0);
      assert.equal(s.x,-c.width*.5-8.8);
      assert.equal(s.z,c.length*.28);
      advance(s,12,'hook');
      assert.equal(s.phase,'hoist');
      assert.equal(s.y,c.deck+2);
      advance(s,10);
    }
    assert.equal(s.phase,'park',f.name);
  }
});
test('Manual water taxi can hand off to automatic recovery',()=>{
  const s=airborne(2);
  advance(s,0,'return');
  for(let t=0;t<500&&s.phase!=='taxi';t++)advance(s,1);
  assert.equal(s.phase,'taxi');
  const x=s.x;
  advance(s,3,'',{manual:true,bank:22,throttle:120});
  assert.ok(s.x>x&&s.yaw>0);
  advance(s,120);
  assert.equal(s.phase,'alongside');
  advance(s,0,'reset');
  assert.equal(s.phase,'park');
});
test('Final approach breaks off in restricted area',()=>{
  const s=airborne(0);
  advance(s,0,'return');
  for(let t=0;t<500&&s.phase!=='approach';t++)advance(s,1);
  assert.equal(s.phase,'approach');
  advance(s,.1,'',{allowed:false});
  assert.equal(s.phase,'flight');
  assert.equal(s.warning,'area');
});
