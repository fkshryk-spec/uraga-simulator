import test from 'node:test';
import assert from 'node:assert/strict';
import {contactReadout} from '../src/auto-panel.js';

const ja=j=>j,en=(_,e)=>e;
const sim={traffic:[{id:14,sceneType:'roro',sceneNumber:1},{id:'north',name:'SIM NW 2'}]};
const crossing={target:'14',kind:'crossing',side:'starboard',role:'give-way',motion:'closing',
  cpa:0,tcpa:19.7,turn:30,reduction:3.6,reason:['右転と減速','Alter course and slow down']};

test('Autopilot shows the simulated contact, side, role, prediction and orders in both languages',()=>{
  assert.deepEqual(contactReadout(sim,crossing,ja),{
    encounter:'RORO船 1 · 右舷横切り · 自船避航',prediction:'CPA 0 m / TCPA 20 s',
    order:'指令　右転 30° · 減速 3.6 kt',reason:'右転と減速'
  });
  const stop=contactReadout(sim,{...crossing,target:'north',kind:'route-crossing',type:'giant',
    turn:0,reduction:13,reason:['巨大船の通過待ち','Wait for through traffic']},en);
  assert.match(stop.encounter,/SIM NW 2 · Large ship · Crossing fairway · Give way/);
  assert.equal(stop.order,'Order · Turn 0° · Speed cut 13.0 kt');
  assert.equal(stop.reason,'Wait for through traffic');
  assert.match(contactReadout(sim,{...crossing,role:'stand-on',side:'port'},en).encounter,/Port crossing · Stand on/);
});

test('Do not label missing or receding projections as zero seconds to CPA',()=>{
  for(const motion of ['missing','opening','parallel']){
    const d={...crossing,cpa:823,tcpa:0,motion};
    for(const tr of [ja,en])assert.match(contactReadout(sim,d,tr).prediction,/^CPA — \/ TCPA —/);
  }
  assert.equal(contactReadout(sim,{...crossing,cpa:421,tcpa:0,motion:'now'},en).prediction,'CPA 421 m / TCPA 0 s');
});
