import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rateCeiling,chooseRate,rateGuard,runAtRate} from '../src/passage-rate.js';
import {startWest} from '../src/western.js';
import {advanceFrame,makeCoast} from '../src/simulation.js';
import {regions} from '../src/world.js';
import ships from '../data/ships.json' with {type:'json'};

const start=(id,part=0)=>startWest(ships,id,id==='syowa'?'icebreaker':'container','archive',part);
const ahead=(b,d)=>({x:b.x+Math.sin(b.heading)*d,z:b.z-Math.cos(b.heading)*d});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('全海外海域は上限2000倍、本編の国内狭水域は20倍以下',()=>{
  for(const [mode,p] of Object.entries(regions)){
    if(!p.domestic)assert.equal(rateCeiling({mode,west:{}}),2000,mode);
  }
  assert.equal(rateCeiling({mode:'south'}),20);
  for(const id of ['irago','tsugaru','yokohama'])assert.ok(chooseRate(start(id),2000).rate<=20);
  assert.equal(rateCeiling(start('minamitori',1)),2000);
});

test('海外の通常・自由航行と南極沖で1000倍と2000倍の時計・船位を照合',()=>{
  for(const [id,part] of [['havana',1],['malacca',1],['blackFree',1],['syowa',2],['minamitori',1]]){
    const a=start(id,part),b=start(id,part),normal=start(id,part);
    const origin={...a.own};
    for(const [s,rate] of [[a,1000],[b,2000]]){
      assert.equal(chooseRate(s,rate).rate,rate,id);
      assert.equal(runAtRate(s,80/rate,rate).rate,rate,id);
      assert.ok(Math.abs(s.time-80)<1e-6,id);
      assert.ok(gap(origin,s.own)>180,id);
      assert.ok(!s.ended,id);
      if(id==='blackFree')assert.equal(s.ocean.pilot,false);
    }
    assert.ok(gap(a.own,b.own)<1e-5,id);
    if(!a.ocean||a.freeSailing){advanceFrame(normal,80);assert.ok(gap(normal.own,b.own)<1,id);}
  }
});

test('港内、浅水、他船、舵操作、操船を伴う閘門待機は高速不可',()=>{
  for(const id of ['havana','suez','fremantle'])assert.ok(chooseRate(start(id,id==='havana'?0:1),2000).rate<=5);
  const s=start('havana',1);
  assert.equal(rateGuard(s,2000,()=>3).rate,1);
  s.own.helm=10;assert.equal(chooseRate(s,2000).rate,20);
  s.own.helm=0;s.west.lock=true;assert.equal(chooseRate(s,2000).rate,1);
  delete s.west.lock;
  s.traffic=[{...s.own,...ahead(s.own,700),active:true}];
  assert.ok(chooseRate(s,2000).rate<=5);
  s.traffic[0].active=false;
  assert.equal(chooseRate(s,2000).rate,2000);
  s.west.route={...s.west.route,chart:{...s.west.route.chart,ports:[{lon:0,lat:0}]}};
  s.west.geography={...s.west.geography,toLocal:()=>ahead(s.own,650)};
  const reduced=chooseRate(s,2000);
  assert.equal(reduced.rate,20);assert.match(reduced.note[0],/港/);
});

test('ゴーストは実体化後だけ減速対象とし、フレーム内でも距離を更新',()=>{
  const s=start('havana',1),g={solid:false,length:210,d:360,...ahead(s.own,360)};
  s.ghosts=[g];
  assert.equal(chooseRate(s,2000).rate,2000);
  g.solid=true;
  assert.equal(chooseRate(s,2000).rate,1);
  Object.assign(g,ahead(s.own,6600),{d:6600});
  assert.equal(chooseRate(s,2000).rate,2000);
  assert.equal(runAtRate(s,.2,2000).rate,200);
  assert.ok(s.time<400);
});

test('1フレーム中でも陸岸と接近船を越えず、残りの高速時間を破棄する',()=>{
  for(const shore of [true,false]){
    const s=start('havana',1),b=s.own;
    if(shore){
      const p=ahead(b,4250);
      s.coast=makeCoast({bounds:s.coast.bounds,polygons:[[[p.x-20,p.z-20],[p.x-20,p.z+20],[p.x+20,p.z+20],[p.x+20,p.z-20]]]});
    }else{
      s.traffic.push({...b,id:'test-near',...ahead(b,6600),zone:{limit:false},speed:0,dx:0,dz:0,active:true,checkIn:0});
    }
    assert.equal(chooseRate(s,2000).rate,2000);
    const result=runAtRate(s,.2,2000);
    assert.ok(s.time>0&&s.time<400);
    assert.equal(result.rate,200);
    assert.match(result.note[0],shore?/陸岸/:/他船/);
    assert.equal(s.ended,null);
  }
});

test('南極の岸近くと手動ラミングでは抑速、停船中の寄港待ちは短縮可能',()=>{
  const s=start('syowa',1);
  assert.ok(chooseRate(s,2000).rate<=5);
  s.own.speed=0;s.syowa.portUntil=s.time+60;
  assert.equal(rateGuard(s,2000).rate,2000);
  delete s.syowa.portUntil;
  const ice=start('syowa',128);
  assert.ok(runAtRate(ice,.1,chooseRate(ice,2000).rate).rate<=20);
  assert.ok(ice.syowa.ramState);
  ice.syowa.manualRam={};assert.ok(chooseRate(ice,2000).rate<=5);
});
