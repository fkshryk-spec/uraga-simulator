import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,rudderRange,stepBoat} from '../src/dynamics.js';
import {screwProfile,walkFactor} from '../src/harbour-force.js';
import {dockingGear,dockingOrder,dockingStep,setDocking} from '../src/docking-drive.js';
import {commandSpeed,orders} from '../src/orders.js';
import {demand,lowSpeedStep} from '../src/coastal-berth.js';
import {startWest} from '../src/western.js';

function testRun(p,astern,dock){
  const b=createBoat(p),s={own:b};
  const angle=astern?0:rudderRange(p);
  let set,step;
  if(dock){
    assert.ok(setDocking(s,true));
    const kind=b.docking.kind;
    set=x=>assert.ok(dockingOrder(s,kind==='twin'||kind==='jet'?{port:x,starboard:x,rudder:angle}:
      kind==='electric'?{port:x,starboard:x,portPodAngle:angle,starboardPodAngle:angle}:kind==='pod'?{main:x,pod:x,podAngle:angle}:{main:x,rudder:angle}));
    step=()=>dockingStep(b,1/60);
  }else{
    b.helm=b.rudder=angle;
    set=x=>commandSpeed(b,x);
    step=()=>stepBoat(b,1/60);
  }
  set(0);
  for(let i=0;i<60*24;i++)step();
  assert.equal(b.heading,0);
  set(dock?(astern?-.8:.8):orders(p)[astern?'astern':'ahead'][0].v);
  for(let i=0;i<60*(24+(p.steam?.orderDelay??0));i++){
    if(i===60*((p.model==='pleasure'?2:8)+(p.steam?.orderDelay??0))&&!astern)set(0);
    step();
  }
  return {stern:b.x-.5*p.length*Math.sin(b.heading),forward:-b.z,yaw:b.heading*180/Math.PI};
}

function jets(id,p,d,sign){
  if(!d?.bow&&!p.coastal499)return;
  const s=p.coastal499?startWest(ships,'aomori',id,'archive',15):{own:createBoat(p)};
  const b=s.own,{x,z,heading}=b;
  if(d){
    assert.ok(setDocking(s,true));
    assert.ok(dockingOrder(s,d.stern?{bow:sign,stern:sign}:{bow:sign}));
  }else demand(s,sign);
  for(let i=0;i<60*(24+(p.steam?.orderDelay??0));i++){
    if(d)dockingStep(b,1/60);
    else{stepBoat(b,1/60);lowSpeedStep(s,1/60);}
  }
  const side=(b.x-x)*Math.cos(heading)+(b.z-z)*Math.sin(heading);
  assert.ok(side*sign>0,id);
  if(d?.stern||p.joystick)assert.equal(b.heading,heading,id);
  else assert.ok((b.heading-heading)*sign>0,id);
  return side;
}

test('Harbour · astern kick, short ahead with pre-set starboard helm, port and starboard jets',()=>{
  for(const [id,p] of Object.entries(ships)){
    const g=screwProfile(p),d=dockingGear(p);
    if(p.cutter){assert.ok(!g,id);assert.equal(d,null,id);continue;}
    assert.ok(g,id);
    if(!p.reverseKnots)continue; // traffic only
    const reverse=testRun(p,true,false),kick=testRun(p,false,false);
    const r=d&&testRun(p,true,true),k=d&&testRun(p,false,true);
    for(const a of [reverse,r].filter(Boolean)){
      assert.ok(a.forward<0,id);
      if(g.pitch==='CPP'&&g.rotation==='right')assert.ok(a.stern>0&&a.yaw<0,id);
      else if(g.pitch==='FPP'&&g.rotation==='right')assert.ok(a.stern<0&&a.yaw>0,id);
      else assert.equal(a.stern,0,id);
    }
    for(const a of [kick,k].filter(Boolean)){
      assert.ok(a.forward>0&&a.stern<0&&a.yaw>0,JSON.stringify([id,a]));
      if(a===k&&d.kind==='single')assert.ok(-a.stern>a.forward,id);
    }
    const port=jets(id,p,d,-1),starboard=jets(id,p,d,1);
    if(port!=null)assert.ok(Math.abs(port+starboard)<1e-4);
    const n=x=>x==null?'—':x.toFixed(3);
    const fit=d?.stern?'首尾':d?.bow?'首':p.joystick?'連携':p.coastal499?'首':'—';
    if(process.env.HARUMI_TABLE)console.log('|'+[id,g.pitch+' '+(g.rotation??''),n(reverse.stern),n(kick.stern),n(kick.forward),n(r?.stern),n(k?.stern),n(k?.forward),fit,n(port)].join('|')+'|');
  }
});
test('Harbour · handedness reverses walk and changing modes preserves lateral momentum',()=>{
  for(const pitch of ['CPP','FPP'])for(const astern of [true,false]){
    assert.equal(walkFactor({pitch,rotation:'right'},astern),-walkFactor({pitch,rotation:'left'},astern));
  }
  const s={own:createBoat(ships.pctc)},b=s.own;
  setDocking(s,true);dockingOrder(s,{main:-.7});
  for(let i=0;i<720;i++)dockingStep(b,1/60);
  const v=b.docking.sway;
  assert.ok(v<0);
  setDocking(s,false);stepBoat(b,1/60);
  assert.ok(b.harbourSway<0&&b.harbourSway>v);
  setDocking(s,true);
  assert.equal(b.harbourSway,b.docking.sway);
});
