import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {nagoyaBridges,nagoyaClearance,nagoyaAdvice,nagoyaRestriction} from '../src/nagoya-bridge.js';
import {japanSpans,nearbySpans} from '../src/bridge-spans.js';
import {crossings} from '../src/nagoya-decks.js';
import {bridgeStep,crossingText} from '../src/bridge-passage.js';
import {startWest} from '../src/western.js';
import {createBoat,setCruise} from '../src/dynamics.js';
import {tick} from '../src/simulation.js';
import {project} from '../src/coordinates.js';

const decks=japanSpans.filter(b=>b.nagoya);
const middle=decks.find(b=>b.nagoya==='central');
const ja=(a,b)=>a,en=(a,b)=>b;
test('Nagoya · visual axes, physical gates and exported Blender girder heights agree',()=>{
  const s=startWest(ships,'irago','ferry199','archive',2);
  const file=readFileSync(new URL('../assets/nagoya/harbor.glb',import.meta.url));
  const offset=20+file.readUInt32LE(12);
  const glb=JSON.parse(file.subarray(20,offset));
  assert.equal(decks.length,4);
  for(const [i,[model,lon,lat,yaw,length]] of crossings.entries()){
    const b=decks[i],p=project(lon,lat);
    assert.equal(b.x,p.x);
    assert.equal(b.z,p.z);
    assert.equal(b.half*2,length);
    assert.equal(b.data,nagoyaBridges[model.toLowerCase()]);
    assert.ok(Math.abs(b.u-Math.cos(yaw*Math.PI/180))<1e-8);
    assert.ok(Math.abs(b.v+Math.sin(yaw*Math.PI/180))<1e-8);
    assert.ok(nearbySpans(s,b).includes(b));
    const m=glb.nodes.find(a=>a.name===model).mesh;
    const a=glb.accessors[glb.meshes[m].primitives[0].attributes.POSITION];
    const v=glb.bufferViews[a.bufferView];
    const start=file.byteOffset+offset+8+(v.byteOffset??0)+(a.byteOffset??0);
    const points=new Float32Array(file.buffer,start,a.count*3);
    // Check the underside corners of the full-length, four metre deep deck.
    let vertices=0;
    for(let j=0;j<points.length;j+=3)if(
      Math.abs(Math.abs(points[j])-length/2)<.01&&
      Math.abs(Math.abs(points[j+2])-b.edge)<.01&&
      Math.abs(points[j+1]-b.data.height)<.01)vertices++;
    assert.ok(vertices>=4,model);
  }
});
test('Nagoya · central inclusive air-draft limit and the outer physical heights differ',()=>{
  assert.equal(nagoyaRestriction(52.5,'central'),null);
  assert.equal(nagoyaRestriction(52.501,'central'),'height');
  assert.equal(nagoyaRestriction(55,'central'),'height');
  assert.equal(nagoyaRestriction(39,'west'),'height');
  assert.equal(nagoyaRestriction(38.9,'west'),null);
  assert.equal(nagoyaRestriction(41,'east'),'height');
  assert.equal(nagoyaRestriction(40.99,'east'),null);
  assert.equal(nagoyaClearance({length:170,model:'unknown'}).reason,'unknownShip');
  assert.match(nagoyaAdvice(ships.container364,'central',ja),/金城80・81/);
  assert.match(nagoyaAdvice(ships.container364,'central',en),/Kinjo 80 . 81/);
  assert.equal(nagoyaClearance(ships.cruise230).margin,1.951);
  assert.equal(nagoyaClearance(ships.pctc).blocked,false);
  assert.equal(nagoyaClearance(ships.ferry199,'west').blocked,true);
});
test('Nagoya · game guard agrees with the pre-entry decision for each playable ship and deck',()=>{
  for(const b of decks)for(const [id,spec] of Object.entries(ships)){
    const heading=Math.atan2(b.v,b.u),point=d=>({x:b.x-b.v*d,z:b.z+b.u*d});
    const start=point(spec.length/2+b.edge+36);
    const sim={own:setCruise(createBoat(spec,start.x,start.z,heading),8)};
    Object.assign(sim.own,point(spec.length/2+b.edge+18));
    bridgeStep(sim,start.x,start.z,heading);
    const decision=nagoyaClearance(spec,b.nagoya);
    assert.ok(decision.estimated&&decision.air>0);
    assert.equal(!!sim.crossing?.stop,decision.blocked,id+' '+b.name);
    if(decision.blocked){
      assert.equal(sim.own.speed,0);
      const text=crossingText(sim.crossing,en);
      assert.equal(text.label,'Stopped');
      assert.ok(text.detail.includes(b.en));
      assert.ok(!/[ぁ-㋿一-鿿]/.test(text.detail));
    }
  }
});
test('Nagoya · model opening includes projected beam and permits backing out of a blocked approach',()=>{
  const b=middle,spec=ships.cruise230;
  const heading=Math.atan2(b.v,b.u),x=b.data.gate/2-spec.beam/2+1;
  const point=d=>({x:b.x-b.v*d+b.u*x,z:b.z+b.u*d+b.v*x});
  const start=point(spec.length/2+b.edge+26);
  const sim={own:setCruise(createBoat(spec,start.x,start.z,heading),4)};
  Object.assign(sim.own,point(spec.length/2+b.edge+20));
  bridgeStep(sim,start.x,start.z,heading);
  assert.equal(sim.crossing.reason,'outside');
  assert.match(crossingText(sim.crossing,ja).detail,/模擬通航幅/);
  const end=point(spec.length/2+b.edge+32);
  setCruise(sim.own,-2);
  Object.assign(sim.own,end);
  bridgeStep(sim,start.x,start.z,heading);
  assert.equal(!!sim.crossing?.stop,false);
  assert.ok(sim.own.speed<0);
});
test('Nagoya · oblique approach at 8 kt along the North Channel warns and stops only overheight ships',()=>{
  for(const id of ['cruise230','container364','pctc']){
    const sim=startWest(ships,'irago',id,'archive',2);
    const h=.275,b=middle;
    sim.own=setCruise(createBoat(ships[id],b.x-950*Math.sin(h),b.z+950*Math.cos(h),h),8);
    sim.traffic=[];sim.driftOff=true;
    let first=null;
    for(let j=0;j<330*60&&!sim.ended&&!sim.crossing?.stop;j++){
      tick(sim);
      if(!first&&sim.crossing?.reason)first=sim.crossing;
    }
    assert.ok(!sim.ended);
    if(id==='container364'){
      assert.equal(first?.reason,'height');
      assert.ok(first.gap>449&&first.gap<451);
      assert.ok(sim.crossing?.stop&&sim.crossing.gap>=24);
      assert.equal(sim.own.speed,0);
    }else{
      assert.equal(first,null);
      assert.ok(sim.own.z<b.z-350);
    }
  }
});
