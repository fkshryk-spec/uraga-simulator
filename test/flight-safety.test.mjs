import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rotorDanger,scoutDanger} from '../src/flight-safety.js';
import {scouts,parkedScout,stepScout} from '../src/scout-flight.js';
import {parked,stepFlight,order} from '../src/rotor-flight.js';

const setup=()=>{
  const sim={own:{x:100,z:400,heading:Math.PI/2,spec:{length:240,beam:35,mastHeight:40}},traffic:[]};
  const c={deck:14,width:35,length:240,heading:0,shipKt:30,windKt:30,bearing:0,wave:.5,allowed:true,
    danger:(...args)=>scoutDanger(sim,...args)};
  const limits={block:'',range:5000,minRange:2400,ceiling:90,danger:q=>rotorDanger(sim,q,limits,[0,6,80])};
  return {sim,c,limits};
};
test('Manual descent stops above sea level even across a long frame for all planes',()=>{
  for(const [index,f] of scouts.entries()){
    const {sim,c}=setup();
    const s={...parkedScout(index),phase:'flight',x:800,y:100,kt:f.cruise};
    stepScout(s,300,{...c,manual:true,climb:-16});
    assert.equal(sim.ended,'air');
    assert.ok(s.y>10&&s.y<40);
    const at=s.y;stepScout(s,10,c);assert.equal(s.y,at);
  }
});
test('Stall, own mast, nearby traffic and low coast stop before display',()=>{
  for(const type of ['stall','mast','traffic','shore']){
    const {sim,c}=setup();
    const s={...parkedScout(2),phase:'flight',x:200,y:18,kt:120};
    if(type==='stall')s.kt=5;
    if(type==='mast')s.x=0;
    if(type==='traffic')sim.traffic.push({active:true,x:100,z:600,heading:0,spec:{length:100,beam:18}});
    if(type==='shore')sim.coast={ground:p=>p.z>590};
    stepScout(s,.2,c);
    assert.equal(sim.ended,'air',type);
  }
});
test('Approach blocked too low ends, a high go-around and preflight check do not',()=>{
  for(const y of [4,50]){
    const {sim,c}=setup();
    const s={...parkedScout(2),phase:'approach',x:-63,z:330,y,kt:80};
    stepScout(s,.1,{...c,wave:3});
    assert.equal(sim.ended,y===4?'air':undefined);
  }
  const {sim,c}=setup();
  stepScout(parkedScout(0),1,{...c,allowed:false},'prepare');
  assert.equal(sim.ended,undefined);
});
test('Normal scout launch, recovery, float taxi and hoist never trigger an incident',()=>{
  for(const [i,f] of scouts.entries()){
    const {sim,c}=setup(),s=parkedScout(i);
    stepScout(s,120,c,'prepare');stepScout(s,14,c,'launch');
    assert.equal(s.phase,'flight');
    stepScout(s,900,c,'return');
    if(f.float){assert.equal(s.phase,'alongside');stepScout(s,25,c,'hook');}
    assert.equal(sim.ended,undefined,f.en);assert.equal(s.phase,'park');
  }
});
test('Helicopter stops on dangerous low approach, departure or coastal incursion',()=>{
  for(const phase of ['rise','land','orbit']){
    const {sim,limits}=setup(),q={...parked(),phase,y:4};
    limits.block=phase==='orbit'?'coast':phase==='rise'?'wind':'motion';
    stepFlight(q,limits,20);
    assert.equal(sim.ended,'air');assert.equal(q.phase,phase);assert.equal(q.y,4);
  }
});
test('Safe helicopter holds, cancelled preparation, landing and existing ship outcomes are preserved',()=>{
  const {sim,limits}=setup(),q=parked();
  order(q,limits,'orbit','deck');
  stepFlight(q,{...limits,block:'wind'},1801);
  assert.equal(q.phase,'prepare');
  stepFlight(q,limits,45);
  assert.equal(q.phase,'orbit');
  order(q,limits,'orbit');stepFlight(q,limits,285);
  assert.equal(q.phase,'park');assert.equal(sim.ended,undefined);
  limits.block='motion';
  stepFlight({...parked(),phase:'hover',y:13},limits,5);assert.equal(sim.ended,undefined);
  sim.ended='ship';stepFlight({...parked(),phase:'land'},limits,1);assert.equal(sim.ended,'ship');
});
