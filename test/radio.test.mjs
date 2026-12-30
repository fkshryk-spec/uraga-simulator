import test from 'node:test';
import assert from 'node:assert/strict';
import {radioState,radioTick,setRadioEnabled,copyRadio,restoreRadio,stillRelevant} from '../src/radio.js';

const voyage=()=>({time:0,own:{x:0,z:0},zone:{},traffic:[
  {id:1,x:600,z:0,active:true,name:'One',dx:0,dz:6},
  {id:2,x:600,z:-1300,active:true,name:'Two',dx:0,dz:5}
]});
function read(s,t){
  s.time=t;radioTick(s);return radioState(s).messages;
}

test('VHF ignores all exchanges between unrelated ships, even nearby ones',()=>{
  const s=voyage();
  for(const t of [0,15,20,100,200,1100])assert.deepEqual(read(s,t),[]);
});

test('VHF reports a restriction once on entry and separates STW from SOG',()=>{
  const s=voyage();
  s.zone={limit:true,id:'uraga'};
  const [msg]=read(s,0);
  assert.match(msg.text,/浦賀水道航路.*対水12 kt/);
  assert.match(msg.textEn,/Uraga Channel.*12 kt STW/);
  assert.equal(stillRelevant(s,msg),false,'routine zone entry stays in the log only');
  assert.equal(read(s,3600).length,1);
  s.west={speedLimit:6,limitSOG:true};s.zone={limit:true};
  assert.match(read(s,3610).at(-1).text,/対地6 kt/);
  s.over=true;
  assert.match(read(s,3620).at(-1).text,/制限を超え/);
  assert.equal(read(s,3680).length,3);
  s.west={speedLimit:null};
  assert.equal(read(s,3980).length,3,'unconfirmed speed must not fall back to 12 knots');
});

test('VHF warns only on the player’s valid approaching contact and never changes its alert',()=>{
  const s=voyage();
  s.contactAlert={id:3,seconds:40};
  assert.equal(read(s,0).length,0);
  s.contactAlert={id:1,seconds:0};
  assert.equal(read(s,1).length,0);
  s.contactAlert={id:1,seconds:58};
  const before=structuredClone(s);
  const [m]=read(s,2);
  assert.match(m.text,/他船が接近中.*090°/);
  assert.match(m.textEn,/Vessel closing.*090°/);
  assert.deepEqual(s,{...before,time:2});
  assert.ok(stillRelevant(s,m));
  s.contactAlert=null;
  assert.equal(stillRelevant(s,m),false);
  s.contactAlert=before.contactAlert;
  assert.equal(read(s,301).length,1);
  assert.equal(stillRelevant(s,m),false,'discard stale positions at high rates');
  s.traffic[0].fishingRun={};
  assert.match(read(s,302).at(-1).text,/漁船/);
});

test('Muting simulated VHF leaves own-ship warnings untouched and replay restores history',()=>{
  const s=voyage();
  s.zone={id:'nakanose',wrong:true};
  setRadioEnabled(s,false);
  assert.equal(read(s,10).length,0);
  assert.ok(s.zone.wrong);
  setRadioEnabled(s,true);
  const [msg]=read(s,20);
  assert.match(msg.text,/中ノ瀬航路.*逆航/);
  const saved=copyRadio(s);
  s.zone.wrong=false;
  assert.equal(stillRelevant(s,msg),false);
  s.zone.limit=true;
  assert.equal(read(s,30).length,2);
  s.time=20;
  restoreRadio(s,saved);
  assert.deepEqual(radioState(s).messages,[msg]);
  s.zone.limit=false;
  assert.deepEqual(read(s,10),[]);
});

function passing(x,z,dx,dz){
  const spec={length:80,beam:16};
  return {time:0,own:{x:0,z:0,dx:0,dz:-6,spec},zone:{id:'uraga',north:true,limit:false},
    traffic:[{id:9,x,z,dx,dz,spec,active:true}]};
}

test('VHF · normal reciprocal passages stay silent even when the proximity alert is active',()=>{
  for(const offset of [-200,-90,-55]){
    const s=passing(offset,-380,0,5);
    s.contactAlert={id:9,rule:'head-on',distance:-offset,seconds:34};
    assert.deepEqual(read(s,0),[]);
  }
  const s=passing(-15,-380,0,5);
  const [m]=read(s,0);
  assert.equal(m.reason,'meeting');assert.match(m.text,/CPA.*通過舷/);
  assert.ok(stillRelevant(s,m));
  s.traffic[0].x=-160;
  assert.equal(stillRelevant(s,m),false);
});

test('VHF · one-way lanes, current-selected channels, TSS and port approaches are distinct',()=>{
  const s=passing(-85,-350,0,5);
  s.zone={id:'nakanose'};
  s.traffic[0].zone={id:'nakanose',wrong:true,along:-1};
  assert.equal(read(s,0)[0].reason,'wrong-way');
  for(const w of [
    {channelRule:{id:'akashi',wrong:false}},
    {channelRule:{id:'irago',wrong:false}},
    {inKuru:true,tide:{inRoute:true,continuing:true,warning:false}},
    {wrongLane:false,route:{chart:{tss:{}}}},
    {geography:{mode:'port'}}
  ]){
    const t=passing(95,-350,0,5);
    t.zone={};t.west=w;
    assert.deepEqual(read(t,0),[]);
  }
  const wrong=passing(-85,-350,0,5);
  wrong.zone={};wrong.west={channelRule:{id:'irago',wrong:true}};
  assert.equal(read(wrong,0)[0].reason,'lane');
});

test('VHF · both overtaking roles, sides relative to the overtaken vessel and uncertain side',()=>{
  for(const us of [true,false])for(const sign of [-1,0,1]){
    const s=passing((us?-1:1)*65*sign,us?-250:250,0,us?-3:-9);
    const [m]=read(s,0);
    assert.equal(m.role,us?'overtaking':'overtaken');
    assert.equal(m.side,sign<0?'port':sign>0?'starboard':'unknown');
    assert.match(m.text,us?/自船が相手船/:/相手船が自船/);
    assert.match(m.text,sign<0?/左舷/:sign>0?/右舷/:/通過舷不明/);
    assert.doesNotMatch(m.text+m.textEn,/了解|合意|承認|agreed|approved|permission/i);
    assert.equal(read(s,2).length,1);
  }
  const t=passing(-60,-250,0,-3);
  t.west={inKuru:true,tide:{inRoute:true,noPassing:true}};t.zone={};
  assert.match(read(t,0)[0].text,/追越し禁止区間/);
});

test('VHF · ground track determines projected side and stale captions disappear on reversal',()=>{
  const s=passing(-30,-240,1,-3);
  const [msg]=read(s,0);
  assert.equal(msg.side,'port','other crosses to starboard before we draw abeam');
  assert.equal(stillRelevant(s,msg),true);
  s.traffic[0].dx=0;
  assert.equal(stillRelevant(s,msg),false);
});

test('VHF · detect crossing even with a closer harmless alert, distinguish fairway crossings',()=>{
  const s=passing(-90,-250,0,5);
  s.contactAlert={id:9,seconds:22};
  s.traffic.push({id:10,x:300,z:-300,dx:-6,dz:0,active:true});
  const before=structuredClone(s);
  const [m]=read(s,0);
  assert.equal(m.target,10);assert.equal(m.reason,'crossing');assert.match(m.text,/右舷から/);
  assert.deepEqual(s,before);
  const t=passing(-300,-300,6,0);
  t.traffic[0].crossingPlan={route:'uraga'};
  assert.match(read(t,0)[0].text,/相手船が航路横断/);
});

test('VHF · ignore parallel, departing, distant, waiting, inactive and reference contacts',()=>{
  for(const s of [passing(0,200,0,4),passing(0,-230,0,-6),passing(0,-1800,0,5),
    passing(0,-450,0,-5),passing(200,-180,-1,1)])assert.deepEqual(read(s,0),[]);
  for(const change of [{routeHeld:true},{active:false},{reference:true},{wait:30},{voyage:{arrived:true}}]){
    const s=passing(-50,-250,0,-3);Object.assign(s.traffic[0],change);
    assert.deepEqual(read(s,0),[]);
  }
  const s=passing(-50,-250,0,-3);s.mooring={};
  assert.deepEqual(read(s,0),[]);
});
