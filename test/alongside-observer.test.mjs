import assert from 'node:assert/strict';
import test from 'node:test';
import {startSim,tick,makeCoast} from '../src/simulation.js';
import {hostFaces,alongsideMotion} from '../src/alongside.js';
import {berthingRange} from '../src/quay-readout.js';
import {castSequence} from '../src/mooring-work.js';
import {prepareHull,watchModel,colors,labels} from '../src/watch-vessels.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

const fixture=mode=>startSim(ships,{features:[]},makeCoast(coast),mode);
const place=(b,t,gap)=>{
  const r=t.seaSide*((b.spec.beam+t.spec.beam)*.5+gap);
  Object.assign(b,{x:t.x+r*Math.cos(t.heading),z:t.z+r*Math.sin(t.heading),heading:t.heading});
};
test('Fictional berth exercises remain opt-in. Rafts can secure and cast off from either a ferry or a domestic support vessel',()=>{
  assert(!fixture('north').traffic.some(t=>t.seaSide));
  for(const [mode,kind] of [['yoshikura','ferry'],['taura-escort','ase'],['taura-escort150','ase'],['yoshikura-escort150','mst'],['taura-coastal499','mst']]){
    const sim=fixture(mode),b=sim.own;
    const hosts=sim.traffic.filter(t=>t.moored);
    assert.deepEqual(hosts.map(t=>t.spec.appearance).sort(),['ase','ferry','msc','mst']);
    assert(hosts.every(t=>t.exercise&&!t.observed&&!t.mmsi&&!t.speed&&t.active));
    const t=hosts.find(k=>k.spec.appearance===kind),{x,z}=t;
    place(b,t,8);tick(sim);
    assert.equal(sim.berthFace.edge.raftId,t.id);
    assert(!sim.mooring);
    assert(Math.abs(berthingRange(sim).mid-8)<.3);
    place(b,t,1.2);
    for(let i=0;i<2050;i++)tick(sim);
    assert.equal(sim.ended,null);
    assert.equal(sim.mooring.edge.raftId,t.id);
    assert(sim.mooring.work.brake);
    assert(Math.abs(berthingRange(sim).mid-1.2)<.3);
    assert.equal(t.x,x);assert.equal(t.z,z);
    assert(castSequence(sim));
    for(let i=0;i<1100;i++)tick(sim);
    assert(!sim.mooring);assert.equal(sim.ended,null);
  }
});
test('AIS hosts require a stationary contact, water side, observed or shore-derived heading and a finite face',()=>{
  const sim=fixture('yoshikura'),t=sim.traffic.find(t=>t.moored&&t.spec.appearance==='ferry');
  place(sim.own,t,8);
  sim.traffic=[t];
  const [e]=hostFaces(sim,[]),q={...e};
  delete t.seaSide;
  for(const k of ['x','u'])q[k]-=e.nx*(t.spec.beam+1);
  for(const k of ['z','v'])q[k]-=e.nz*(t.spec.beam+1);
  assert.equal(hostFaces(sim,[]).length,0);
  assert.equal(hostFaces(sim,[q]).length,1);
  for(const flag of [{speed:.2},{moored:false},{active:false},{reference:true},{headingMissing:true}]){
    assert.equal(hostFaces({...sim,traffic:[{...t,...flag}]},[q]).length,0);
  }
  sim.berthFace={edge:e};sim.groundVx=-e.nx*.15;sim.groundVz=-e.nz*.15;
  const measured=alongsideMotion(sim);
  assert(Math.abs(measured.closing-.15)<1e-8&&Math.abs(Math.abs(measured.sway)-.15)<1e-8);
});
test('Map viewer uses explicit AIS subtypes, distinguishing 13 civilian silhouettes and keeping unknowns anonymous',()=>{
  const variants=[
    [70,'Container ship','container','cargo'],[80,'Oil tanker','tanker','tanker'],
    [80,'LNG carrier','lng','lng'],[70,'Bulk Carrier','bulk','bulk190'],
    [70,'PCTC','pcc','vehicleCarrier'],[60,'Ro-Pax','ferry','ferry145'],
    [60,'Cruise ship','cruise','polarCruise'],[30,'','fishing','fishing'],[52,'','tug','tug'],
    [99,'Oceanographic survey vessel','research','survey'],[99,'Ice-breaker','icebreaker','icebreaker'],
    [36,'','sail','oceanYacht'],[37,'','pleasure','pleasure']
  ];
  for(const [type,subtype,kind,key] of variants){
    const r=prepareHull({type,subtype,length:142,beam:22,observed:true});
    assert.equal(r.kind,kind);assert.equal(r.color,colors[kind]);assert(labels[kind]);
    assert.equal(watchModel(r.kind,r.length),key);
    assert.equal(r.length,142);assert.equal(r.beam,22);assert.equal(r.kindEstimated,false);
  }
  assert.equal(prepareHull({name:'LNG ship',type:80}).kind,'tanker');
  assert.equal(prepareHull({type:0,name:'Research'}).kind,'generic');
  assert.equal(prepareHull({type:70,length:320,observed:true}).kindEstimated,true);
  assert.equal(watchModel('container',375),'container364');
  assert.equal(watchModel('container',400),'container400');
  assert.equal(watchModel('pcc',200),'pctc');
  assert.equal(watchModel('ferry',224),'ferry224');
  assert.equal(watchModel('bulk',300),'cape290');
  assert.equal(watchModel('cruise',240),'cruise230');
});