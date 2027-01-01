import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {bowColoursAtRest,coloursTime,drawBowColours} from '../src/bow-colours.js';
import {startSim,tick,makeCoast} from '../src/simulation.js';
import {castSequence} from '../src/mooring-work.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

const eight=Date.parse('2026-12-30T08:00:00+09:00');

test('bow colours use simulation JST and geometric sunset, independent of speed and time zone',()=>{
  const horizon=Math.sin(-.833*Math.PI/180);
  assert(!coloursTime(eight-1,.5));
  assert(coloursTime(eight,.5));
  assert(coloursTime(eight+9*3600000,horizon+.00001));
  assert(!coloursTime(eight+9*3600000,horizon));
  assert(!coloursTime(eight+9*3600000,horizon-.00001));
  assert(!coloursTime(eight+16*3600000,.5));
  assert(!coloursTime(NaN,.5));
});

test('exercise hosts, own ship first line, all fast, tending and departure',()=>{
  const sim=startSim(ships,{features:[]},makeCoast(coast),'taura-escort150'),b=sim.own;
  const hosts=sim.traffic.filter(v=>v.moored);
  assert.deepEqual(hosts.filter(v=>bowColoursAtRest(sim,v)).map(v=>v.spec.appearance).sort(),['ase','msc','mst']);
  assert(!bowColoursAtRest(sim,b));
  const h=hosts.find(v=>v.spec.appearance==='ase');
  const offset=h.seaSide*((b.spec.beam+h.spec.beam)/2+1.2);
  Object.assign(b,{x:h.x+offset*Math.cos(h.heading),z:h.z+offset*Math.sin(h.heading),heading:h.heading});
  for(let i=0;i<2050;i++)tick(sim);
  assert(sim.mooring.work.brake);
  assert(bowColoursAtRest(sim,b));
  sim.mooring.work.brake=false;
  assert(bowColoursAtRest(sim,b));
  assert(castSequence(sim));
  assert(!bowColoursAtRest(sim,b));
  assert(!bowColoursAtRest({...sim,mooring:{work:{start:sim.time}}},b));
});

test('only designated domestic ships qualify, definite Japanese flag required on AIS',()=>{
  const spec=ships.escort;
  for(const flag of ['JP','JAPAN','jpn','日本'])assert(bowColoursAtRest({},{spec,flag,navStatus:5}));
  for(const flag of ['US',null,''])assert(!bowColoursAtRest({},{spec,flag,navStatus:5}));
  assert(!bowColoursAtRest({},{spec,flag:'JP',speed:0}));
  assert(!bowColoursAtRest({},{spec,flag:'JP',moored:true,reference:true}));
  assert(!bowColoursAtRest({},{spec:{...spec,supportKey:'unknown'},flag:'JP',moored:true}));
  for(const key of ['usCarrier','usCruiser','destroyer118a','ferry145','escort190']){
    const own={spec:ships[key],navStatus:1};
    assert(!bowColoursAtRest({own},own),key);
  }
});

test('five escorts show a single two-sided jack forward, hide on sailing, foreign routes, cover and after dusk',()=>{
  for(const key of ['escort','escort133','escort150','escort161','escort197','escort248']){
    const own={spec:ships[key],navStatus:1},sim={own,epoch:eight,time:0};
    const body=new T.Group().add(new T.Mesh()),groups=new Map([['own-escort',body]]);
    const draw=(japan=true,y=.35)=>drawBowColours(T,sim,groups,[],japan,y,315);
    draw();
    const rig=body.getObjectByName('bowColours');
    assert(rig?.visible);
    const flag=rig.children[0];
    assert(flag.position.z<-own.spec.length*.47);
    assert.equal(flag.material.side,T.DoubleSide);
    assert.equal(flag.geometry.attributes.color.count,flag.geometry.attributes.position.count);
    draw(false);assert(!rig.visible);
    draw();assert(rig.visible);
    draw(true,-.1);assert(!rig.visible);
    draw();assert(rig.visible);
    own.navStatus=0;draw();assert(!rig.visible);
    own.navStatus=5;draw();assert(rig.visible);
    sim.cover=true;draw();assert(!rig.visible);
    assert.equal(body.children.length,2);
  }
});
