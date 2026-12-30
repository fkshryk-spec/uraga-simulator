import test from 'node:test';
import assert from 'node:assert/strict';
import {quayClearance,berthingRange,berthInstruments} from '../src/quay-readout.js';
import {makeCoast} from '../src/simulation.js';
import {landingAt} from '../src/coastal-berth.js';
import {dockingGear,setDocking,dockingOrder,dockingStep} from '../src/docking-drive.js';
import {KNOT} from '../src/units.js';
import ships from '../data/ships.json' with {type:'json'};
import geometry from '../data/coast.json' with {type:'json'};
const close=(actual,want)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-want)<1e-6,actual+' ≠ '+want);
const boat={spec:{length:100,beam:20},x:0,z:0,heading:0};
const pier={x:-25,u:-25,z:-200,v:200,nx:1,nz:0};

test('Water gaps from outboard corners for both sides and oblique approach',()=>{
  const both=[pier,{...pier,x:45,u:45,nx:-1}];
  assert.deepEqual(quayClearance(boat,-1,both),{side:-1,bow:15,stern:15});
  assert.deepEqual(quayClearance(boat,1,both),{side:1,bow:35,stern:35});
  const heading=8*Math.PI/180;
  const oblique=quayClearance({...boat,heading},-1,both);
  close(oblique.bow,25/Math.cos(heading)-10+50*Math.tan(heading));
  close(oblique.stern,25/Math.cos(heading)-10-50*Math.tan(heading));
});

test('A quay end is not extrapolated and a crossing wall is not counted as alongside',()=>{
  const short={...pier,v:0},cross={x:-30,z:30,u:30,v:30};
  assert.deepEqual(quayClearance(boat,-1,[cross,short]),{side:-1,bow:15,stern:null});
  const step={...pier,x:-24,u:-24,z:0};
  assert.deepEqual(quayClearance(boat,-1,[short,step]),{side:-1,bow:15,stern:14});
  assert.deepEqual(quayClearance(boat,1,[cross,pier]),{side:1,bow:null,stern:null});
});

test('Harumi port side run separates hull sections from rectangular contact bounds',()=>{
  const x=2070.3,z=-43960.1,u=1773.4,v=-44317.9;
  const len=Math.hypot(u-x,v-z),nx=(v-z)/len,nz=(x-u)/len;
  const coast=makeCoast(geometry),spec=ships.ferry144;
  const pose=gap=>{
    const r=spec.beam/2+gap;
    const sim={coast,own:{spec,x:(x+u)/2+nx*r,z:(z+v)/2+nz*r,heading:Math.atan2(nz,nx),speed:0}};
    sim.berthFace=landingAt(sim);return sim;
  };
  for(const gap of [10,3.25,.94,.01]){
    const sim=pose(gap),reading=berthingRange(sim);
    assert.equal(reading.side,-1);
    const limits=quayClearance(sim.own,-1,[sim.berthFace.edge]);
    close(limits.bow,gap);close(limits.stern,gap);
    close(reading.mid,gap);
    assert.ok(reading.bow>=gap-1e-6&&reading.stern>=gap-1e-6);
    assert.equal(coast.ground(sim.own),false);
  }
  assert.equal(coast.ground(pose(-.01).own),true);
  const fast=pose(10);fast.own.speed=6.01*KNOT;
  assert.equal(berthingRange(fast),null);
  assert.equal(berthingRange(pose(152)),null);
});

test('All hulls get clearance and valid instruments. Rudders, shafts, jets use lagged values',()=>{
  const ja=j=>j;
  for(const spec of Object.values(ships)){
    const own={...boat,spec,speed:0,actualRudder:0,throttle:0};
    close(quayClearance(own,-1,[{...pier,x:-60,u:-60}]).bow,60-spec.beam/2);
    const gear=dockingGear(spec);
    if(gear)own.docking={...gear,actual:{main:0,port:.5,starboard:-.2,bow:-.4,stern:.3,pod:.1,podAngle:32,starboardPodAngle:-96,portPodAngle:54,portRudder:27,starboardRudder:-11}};
    const fields=berthInstruments({own},ja);
    assert.equal(fields.length,6);assert.doesNotMatch(fields.join(),/NaN|undefined/);
    if(gear?.kind==='twin'){
      assert.equal(fields[1],'右27° / 左11°');
      assert.equal(fields[3],'+50% / -20%');
      assert.equal(fields[5],gear.stern?'左40% / 右30%':gear.bow?'左40%':'—');
    }else if(gear?.kind==='pod')assert.equal(fields[1],'右32°');
    else if(gear?.kind==='electric')assert.equal(fields[1],'右54° / 左96°');
  }
});

test('Crab command closes both gaps while the display reports effective jet response',()=>{
  const own={...boat,spec:ships.ferry144,speed:0,yawRate:0,actualRudder:0};
  const sim={own,berthFace:{edge:pier,side:-1,gap:13.5,across:0}};
  assert.ok(setDocking(sim,true));
  const start=berthingRange(sim);
  assert.ok(dockingOrder(sim,{bow:-.65,stern:-.65}));
  const display=()=>berthInstruments(sim,j=>j)[5];
  assert.equal(display(),'0% / 0%');
  dockingStep(own,.25,0,0,sim);
  assert.equal(display(),'左12% / 左12%');
  for(let i=0;i<120;i++)dockingStep(own,.1,0,0,sim);
  const now=berthingRange(sim);
  assert.equal(display(),'左65% / 左65%');
  assert.ok(now.bow<start.bow-1);
  close(now.mid,start.mid+own.x);
  close(now.stern,start.stern+own.x);
  close(now.bow,start.bow+own.x);
});
