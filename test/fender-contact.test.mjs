import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {tick} from '../src/simulation.js';
import {createBoat} from '../src/dynamics.js';
import {demand,fender,nearestFace} from '../src/coastal-berth.js';
import {dockingOrder,setDocking} from '../src/docking-drive.js';
import {hullGap} from '../src/hull-gap.js';
import {tendLines} from '../src/mooring-work.js';

const dt=1/60;
function quay(side,span=300){
  return {x:0,z:span/2,u:0,v:-span/2,nx:-side,nz:0};
}
test('Tatsumi · a soft touch checks inward motion and avoids pad overlap through all six lines',()=>{
  const s=startWest(ships,'bayTokyo','coastal499','archive',148),b=s.own;
  s.traffic=[];s.driftOff=true;
  tick(s);
  const {edge,side}=s.berthFace;
  let closest=Infinity,largestStep=0,rebounded=false;
  demand(s,-.8);
  for(let i=0;i<125*60&&!s.mooring?.work?.brake;i++){
    const {x,z}=b;
    tick(s);
    if(!s.mooring&&s.berthFace.gap<1.15)demand(s);
    assert.equal(s.ended,null);
    largestStep=Math.max(largestStep,Math.hypot(b.x-x,b.z-z));
    const clearance=hullGap(b,side,[edge],true).fender;
    assert.ok(Number.isFinite(clearance));
    closest=Math.min(closest,clearance);
    if(s.berthing.sway>0)rebounded=true;
  }
  assert.ok(rebounded&&s.mooring?.work?.brake);
  assert.equal(s.mooring?.side,-1);
  assert.ok(closest>=-1e-6&&closest<.001,closest);
  assert.ok(largestStep<.008,largestStep);
  assert.ok(hullGap(b,side,[edge]).fender>=0);
});
test('An inward fender contact preserves propeller and helm orders and retains motion along the berth',()=>{
  for(const side of [-1,1]){
    const b=createBoat(ships.ferry199,-side*(ships.ferry199.beam/2+.856));
    const edge=quay(side),face=nearestFace(b,[edge]);
    const s={own:b,time:2,coast:{ground:()=>false},berthFace:face};
    assert.ok(setDocking(s,true));
    const d=b.docking;
    dockingOrder(s,{port:.5,starboard:.45,portRudder:12,starboardRudder:9,bow:side*.75,stern:-side*.4});
    const {x,z}=b;
    b.speed=.3;d.sway=.2*side;
    b.z-=dt*b.speed;b.x+=dt*d.sway;
    assert.equal(fender(s,x,z,0,dt),false);
    assert.equal(b.z,z-dt*.3);
    assert.equal(b.speed,.3);
    assert.ok(d.sway*side<0&&d.powered);
    assert.deepEqual(d.order,{port:.5,starboard:.45,portRudder:12,starboardRudder:9,bow:0,stern:-side*.4});
    assert.ok(hullGap(b,side,[edge],true).fender>=0);
  }
});
test('Line take-up checks the intermediate angle at cylinder, V and cell berths on both sides',()=>{
  for(const side of [-1,1])for(const span of [85,140,300]){
    const edge=quay(side,span),b=createBoat(ships.coastal499,-side*(ships.coastal499.beam/2+3.5));
    const pose={x:b.x,z:0,h:0,speed:0,travel:2.56};
    const sim={own:b,time:0,mooring:{edge,side,work:{start:0,pose}}};
    let maxSpeed=0,maxYaw=0;
    for(let i=0;i<32*60;i++){
      sim.time+=dt;
      const {x,heading}=b;
      tendLines(sim,dt);
      const toward=side*(b.x-x);
      const bow=b.spec.length*.5*side*(Math.sin(b.heading)-Math.sin(heading));
      for(const step of [toward+bow,toward-bow]){
        assert.ok(step>=-1e-8,[side,span,sim.time,step]);
        maxSpeed=Math.max(maxSpeed,step/dt);
      }
      maxYaw=Math.max(maxYaw,b.heading*side);
      const gap=hullGap(b,side,[edge],true).fender;
      assert.ok(Number.isFinite(gap)&&gap>=-1e-6,[side,span,sim.time,gap]);
    }
    assert.ok(maxYaw>0&&Math.abs(b.heading)<1e-8);
    assert.ok(maxSpeed<=.16,maxSpeed);
    assert.ok(Math.abs(Math.abs(b.x)-ships.coastal499.beam/2-.94)<.001);
  }
});
