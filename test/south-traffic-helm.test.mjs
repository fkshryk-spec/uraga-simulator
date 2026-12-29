import {planTraffic} from '../src/giveway.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import shore from '../data/coast.json' with {type:'json'};
import {advanceFrame,startSim,makeCoast} from '../src/simulation.js';
import fleet from '../src/training-traffic.js';
import {handling,forwardAim} from '../src/contact-helm.js';
import {advanceCourse} from '../src/traffic-route.js';
import {passengerTraffic,updateSchedule} from '../src/scheduled.js';
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
test('Uraga southbound · 5x, 10x and 20x reproduce the same 420 seconds of through traffic',()=>{
  let reference;
  for(const rate of [5,10,20]){
    const s=startSim(ships,fleet,makeCoast(shore),'cargo-south');
    const subject=s.traffic.find(t=>t.id==='sim-N05');
    const tracks=[];
    let range=Infinity;
    for(let i=0;i<420;i++){
      const before=s.traffic.map(t=>[t.heading,t.x,t.z]);
      for(let j=0;j<20/rate;j++)advanceFrame(s,.05,rate);
      assert.equal(s.ended,null);
      assert.equal(subject.active,true);
      range=Math.min(range,Math.hypot(subject.x-s.own.x,subject.z-s.own.z));
      for(const [n,t] of s.traffic.entries()){
        if(!t.active||t.line)continue;
        const [h,x,z]=before[n],m=Math.hypot(t.x-x,t.z-z);
        const change=Math.abs(delta(t.heading-h));
        assert.ok(change<=m*1.003/handling(t.spec).radius+1e-8,t.id+' at '+i);
        if(t.track?.route==='uraga')assert.equal(t.zone.wrong,false,t.id+' at '+i);
      }
      if(i%5===4)tracks.push(s.traffic.map(t=>[t.active,t.x,t.z,t.heading]));
    }
    assert.ok(range>900&&range<1300);
    assert.ok(Math.abs(delta(subject.heading-28*Math.PI/180))<.06);
    if(reference)assert.deepEqual(tracks,reference);
    else reference=tracks;
  }
});
test('Steering · an untracked report eases into and out of an avoidance order, including 000°',()=>{
  for(const [model,length] of [['tanker',300],['cargo',168],['passenger',92],['pleasure',14]]){
    const h=359*Math.PI/180;
    const b={spec:{model,length},x:0,z:0,speed:6,heading:h,baseHeading:h,giveWayHeading:15*Math.PI/180};
    const {radius}=handling(b.spec);
    advanceCourse(b,0);assert.equal(b.heading,h);
    advanceCourse(b,.1);assert.ok(b.heading>h&&b.heading-h<.1/radius);
    for(let i=0;i<1800;i++){
      const before=b.heading;
      if(i===600)b.giveWayHeading=null;
      advanceCourse(b,.5);
      assert.ok(Math.abs(b.heading-before)<=.5/radius+1e-10);
    }
    assert.ok(Math.abs(delta(b.heading-h))<.012);
  }
});
test('Steering · a merge point left behind during a give-way manoeuvre cannot command a U turn',()=>{
  const p=forwardAim({x:0,z:0,heading:Math.PI},{x:-20,z:-40},{ux:0,uz:1},400);
  assert.ok(p.z>0&&Math.abs(p.x)<1);
});
test('Uraga crossing · no step across a bend or between offset ferry lanes during the return trip',()=>{
  const shipsOnLine=passengerTraffic(ships,'south');
  for(const t of shipsOnLine){
    for(let i=0;i<22000&&t.active;i++){
      const {x,z,heading}=t;
      updateSchedule(t,.25);
      const d=Math.hypot(x-t.x,z-t.z);
      assert.ok(d<=t.speed*.25*1.03+.01,t.id+' '+d);
      assert.ok(Math.abs(delta(t.heading-heading))<.02,t.id);
    }
  }
})

test('Head-on encounter · actual helm response opens room and recovers the initial course',()=>{
  const spec={model:'tanker',length:168,beam:23};
  const own={spec,x:0,z:30200,heading:0,speed:6};
  const t={spec,x:0,z:28400,heading:Math.PI,baseHeading:Math.PI,speed:6,active:true,dx:0,dz:6};
  const sim={own,traffic:[t],time:0,coast:{}};
  let range=Infinity,angle=0;
  for(let i=0;i<4800;i++){
    planTraffic(sim,.1);
    const dt=.1*(t.giveWayFactor??1),before=t.heading;
    advanceCourse(t,t.speed*dt);
    t.x+=dt*t.dx;t.z+=dt*t.dz;own.z-=.6;sim.time+=.1;
    assert.ok(Math.abs(t.heading-before)<=t.speed*dt/handling(spec).radius+1e-10);
    range=Math.min(range,Math.hypot(t.x-own.x,t.z-own.z));
    angle=Math.max(angle,Math.abs(t.heading-Math.PI));
  }
  assert.ok(range>170&&angle<.48);
  assert.ok(Math.abs(t.heading-Math.PI)<.005);
});
