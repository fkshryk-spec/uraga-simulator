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
