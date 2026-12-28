import test from 'node:test';
import assert from 'node:assert/strict';
import {audit,track,compare} from '../scripts/crossing-audit.mjs';
import {itineraries} from '../src/western.js';
import {projection} from '../src/traffic-graph.js';
import {tokyoLanes} from '../src/traffic-tokyo.js';
import {bayPassages,inBayLane} from '../src/bay-rules.js';
import {harumiPath} from '../src/passage.js';
import {project} from '../src/coordinates.js';
import {setoFairways} from '../src/seto-fairways.js';

const line=(...list)=>track('test','test',list.map(([x,z])=>({x,z})));
test('線分の内部・頂点の横断を数え、接続・反転・同一線の重複を区別',()=>{
  const a=line([0,0],[1,1],[2,2]),b=line([0,2],[1,1],[2,0]);
  assert.equal(compare(a,b).crossings.length,1);
  assert.equal(compare(a,line([0,2],[2,0])).crossings.length,1);
  assert.equal(compare(a,line([0,2],[1,1],[1,2])).crossings.length,0);
  assert.equal(compare(a,line([1,1],[2,0])).touch,1);
  const opposite=compare(a,line([2,2],[1,1],[0,0]));
  assert.equal(opposite.crossings.length,0);
  assert.ok(Math.abs(opposite.reverse-2*Math.SQRT2)<1e-9);
  assert.equal(compare(a,a).same,opposite.reverse);
});

test('東京西航路で晴海向けガイドおよび東京入航CPUは出航CPUと交差しない',()=>{
  const passage=bayPassages.find(r=>r.id==='tokyoPort');
  function lane(id){
    return track(id,id,tokyoLanes.find(l=>l.id===id).points.map(p=>project(...p)));
  }
  const inbound=lane('ty'),outbound=lane('tyOut'),harumi=track('harumiRun','晴海',harumiPath);
  for(const a of [inbound,harumi]){
    const result=compare(a,outbound);
    assert.equal(result.crossings.length,0);
    assert.equal(result.touch,0);
    assert.equal(result.reverse,0);
    const gap=Math.min(...a.points.flatMap(p=>outbound.legs.map(l=>projection(p,l).d)),
      ...outbound.points.flatMap(p=>a.legs.map(l=>projection(p,l).d)));
    // Regression tolerance for these two model lines, not a navigation limit.
    assert.ok(gap>250,a.id+' separation '+gap);
  }
  for(const [e,fraction] of [[inbound.legs.at(-1),.75],[outbound.legs[0],.25]]){
    const gate=e===outbound.legs[0]?e.b:e.a;
    const [a,b]=passage.ring.slice(2,4);
    assert.ok(Math.hypot(gate.x-a.x-fraction*(b.x-a.x),gate.z-a.z-fraction*(b.z-a.z))<.15);
    for(let i=1;i<100;i++){
      const p={x:e.a.x+e.len*e.ux*i/100,z:e.a.z+e.len*e.uz*i/100};
      assert.equal(inBayLane(p),passage);
    }
  }
});

test('収録経路・分岐の全ガイドに対して対象CPU線を一つずつ照合',()=>{
  const {groups,summary,pairs,mouth}=audit();
  for(const id of Object.keys(itineraries))assert.ok(summary.some(s=>s.id===id),id);
  assert.ok(summary.some(s=>s.id==='harumiRun'));
  for(const {key,cpu,guides} of groups){
    assert.ok(cpu.length,key);
    const n=cpu.length+guides.length;
    assert.equal(pairs.filter(p=>p.key===key).length,n*(n-1)/2,key);
  }
  assert.ok(pairs.every(r=>r.crossings.every(c=>Number.isFinite(c.lon+c.lat+c.angle))));
  assert.equal(mouth.length,16);
  for(const f of ['N','S']){
    const set=mouth.filter(v=>v.flow===f);
    assert.equal(set.filter(v=>v.hashihama).length,2);
    assert.equal(set.filter(v=>!v.hashihama).length,6);
    for(const a of set){
      assert.equal(a.channel,a.expected,a.id);
      assert.equal(a.a,a.hashihama?0:1,a.id);
      assert.equal(a.b,0,a.id);
      assert.equal(a.bTouch,false,a.id);
      assert.equal(a.applies,!a.hashihama,a.id);
      if(!a.hashihama)assert.equal(a.bSide,a.channel==='middle'?'北':'南',a.id);
    }
    const ids=new Set(set.map(a=>a.id));
    const local=pairs.filter(p=>p.key==='seto.'+f&&ids.has(p.a)&&ids.has(p.b));
    assert.equal(local.length,8*7/2);
    assert.equal(local.flatMap(v=>v.crossings).filter(c=>c.inKuru).length,0);
  }
  const b=setoFairways().divider;
  const mid={x:(b[0].x+b[1].x)/2,z:(b[0].z+b[1].z)/2};
  assert.equal(compare(track('b','b',b),line([mid.x,mid.z-1],[mid.x,mid.z+1])).crossings.length,1);
});
