import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import chart from '../data/irago.json' with {type:'json'};
import {inBoundary} from '../src/passage-rules.js';
import {startWest,westInfo} from '../src/western.js';
import {laneStarts,nagoyaPosition,mustYield,controlGroup,permission,courseFlag,nagoyaTags} from '../src/nagoya-navigation.js';

test('Nagoya · channel and control waterway differ, West bend within ±500m',()=>{
  const at=(lon,lat)=>nagoyaPosition({lon,lat},chart.channels);
  assert.equal(at(136.8223,34.995).waterway,'E');
  assert.equal(at(136.797,35.006).waterway,'W');
  assert.equal(at(136.8448,35.02245).waterway,'');
  assert.equal(at(136.8542251,35.0340325).waterway,'N');
  assert.equal(at(136.8093,35.01915).bend,true);
  assert.equal(at(136.82,35.0202).bend,false);
});
test('Nagoya · the junction requires a meeting risk, West yields to North in East',()=>{
  for(const lane of ['W','N']){
    assert.ok(mustYield(lane,'E',true,true));
    assert.ok(!mustYield('E',lane,true,true));
    assert.ok(!mustYield(lane,'E',false,true));
  }
  assert.ok(mustYield('W','N',true,true));assert.ok(!mustYield('W','N',true,false));
});
test('Nagoya · GT and LOA thresholds, missing GT is not a licence',()=>{
  assert.equal(controlGroup({length:175,gt:2000},'W'),'controlled');
  assert.equal(controlGroup({length:269,gt:500},'E'),'subject');
  assert.equal(controlGroup({length:270,gt:8000},'E'),'controlled');
  assert.equal(controlGroup({length:175,gt:4999},'W',true),'subject');
  assert.equal(controlGroup({length:90,gt:5000},'E',true),'controlled');
  assert.equal(controlGroup({length:180},'E',true),'unknown');
  assert.equal(controlGroup({length:108,gt:499},'E'),'small');
});
test('Nagoya · F, T, X and Kinjo special signals differ across groups and exit routes',()=>{
  assert.equal(permission('E','F','controlled',false),'stop');
  assert.equal(permission('E','F','subject',true),'pass');
  assert.equal(permission('W','T','controlled',false),'limited');
  assert.equal(permission('N','X','small',false),'stop');
  assert.equal(permission('N','W','subject',true,'E'),'stop');
  assert.equal(permission('K','OE','controlled',true,'E'),'pass');
  assert.equal(permission('K','OW','controlled',true,'E'),'stop');
  assert.equal(permission('K','W','controlled',true,'W'),'stop');
  assert.equal(permission('K','W','subject',true,'W'),'pass');
});
test('Nagoya · course flags by berth and route, no guessed destination',()=>{
  for(const [codes,flag] of [['V1 V2','W・1'],['80 81','K・3'],['R1 R2 R3','W・2'],['TS1 TS2','W・3'],['2 3','N・2']]){
    for(const key of codes.split(' '))assert.equal(courseFlag(false,'',key),'2代・'+flag);
  }
  assert.equal(courseFlag(false,'','other'),'');
  for(const x of ['E','W'])assert.equal(courseFlag(true,x,''),'1代・'+x);
});
test('Nagoya · exercise starts on water, fairway trace and corresponding HUD',()=>{
  for(const {part,points} of laneStarts){
    const sim=startWest(ships,'irago','pctc','archive',part);
    assert.equal(sim.west.nagoyaChannel,part===241?0:2);
    if(part===242)assert.match(westInfo(sim,a=>a).cue,/追越し禁止/);
    for(let i=1;i<points.length;i++)for(let j=0;j<=32;j++){
      const a=points[i-1],b=points[i];
      const [lon,lat]=a.map((v,k)=>v+(b[k]-v)*j/32);
      assert.ok(nagoyaPosition({lon,lat},chart.channels).fairway);
      assert.ok(!chart.polygons.some(p=>inBoundary({lon,lat},p)));
    }
  }
});
test('Nagoya · sparse station labels survive leaving the view',()=>{
  const sim=startWest(ships,'irago','pctc','archive',241);
  const old=globalThis.document;
  try{
    globalThis.document={getElementById:()=>({append(){}}),createElement:()=>({style:{}})};
    const T={Vector3:class{project(){return {x:0,y:0,z:0}}}};
    const proj=(lon)=>({x:lon>136.84?0:80000,z:0});
    const camera={position:{x:0,z:0}};
    nagoyaTags(sim,T,proj,camera,{clientWidth:400,clientHeight:600},false,false);
    nagoyaTags({mode:'uraga'});
  }finally{if(old)globalThis.document=old;else delete globalThis.document;}
});
