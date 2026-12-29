import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {castSequence,leads,workTime,workLabel,tendLines,ropeSpec,approachGuide} from '../src/mooring-work.js';
import {registerHooks} from 'node:module';
const hook=registerHooks({resolve(id,c,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,c);
}});
const {leadPlan,lineEnds}=await import('../src/quay-fittings.js');
hook.deregister();
import {checkPortBow} from '../src/tug.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {dockingOrder,setDocking} from '../src/docking-drive.js';
const edge={x:0,z:300,u:0,v:-300,height:3,key:'pier',nx:1,nz:0};
const berth=()=>({time:0,own:{spec:ships.coastal499,x:8,z:0,heading:0},level:{offset:0},
  mooring:{edge,side:-1,work:{start:0,drop:1.05,offset:0}}});
const ja=x=>x;
test('Line sizes and stretch are vessel estimates, not a fixed screen-space radius',()=>{
  assert.equal(ropeSpec(ships.coastal499).mm,44);
  assert.equal(ropeSpec(ships.ferry145).mm,60);
  assert.equal(ropeSpec(ships.ferry224).mm,75);
  assert.equal(ropeSpec(ships.cape290).mm,88);
  assert.equal(ropeSpec(ships.vlcc).mm,96);
  assert.ok(ropeSpec(ships.escort).elastic<ropeSpec(ships.coastal499).elastic);
});
test('Six ordered leads cross the correct way, terminate at posts, and use bights on the breasts',()=>{
  const s=berth(),b=s.own;
  for(const side of [-1,1]){
    b.heading=side===1?Math.PI:0;s.mooring.side=side;
    const ends=lineEnds(b,s.mooring,0);
    const plan=leadPlan(b,s.mooring,ends,0);
    assert.equal(plan.length,6);
    for(const [i,{post,shore,ship,bight}] of plan.entries()){
      assert.equal(bight,i>=4);
      assert.ok(Math.abs(shore.z-(300-(post+.5)*600/35))<1e-6);
      assert.equal(shore.x,-1);
      if(i<4)assert.equal(Math.sign(shore.z-ship.z)*side,[-1,1,-1,1][i]);
      else assert.ok(Math.abs(shore.z-ship.z)<9);
      s.time=i*5+.5;assert.ok(workLabel(s,ja).includes(leads[i][0]));
    }
  }
});
test('Hold, tend in both directions, keep one spring, swing stern out, and let go',()=>{
  const s=berth(),w=s.mooring.work;
  s.time=33;tendLines(s,.1);assert.ok(w.brake);
  for(const offset of [.75,0]){
    s.level.offset=offset;tendLines(s,.1);
    assert.equal(w.motion,offset?1:-1);assert.ok(w.tending&&!w.brake);
    for(let i=0;i<130;i++)tendLines(s,.1);
    assert.ok(!w.tending&&w.brake&&Math.abs(w.error)<.002);
  }
  castSequence(s);assert.equal(w.keep,10);
  for(let i=1;i<=144;i++){
    s.time=33+i/10;
    assert.equal(tendLines(s,.1),false);
    if(i===112){assert.equal(workTime(s),5);assert.ok(s.own.heading<0&&s.own.x>8&&w.ahead>0)}
  }
  s.time=47.5;assert.ok(tendLines(s,.1));
});
test('An early release does not wait for a missing spring or swing on it',()=>{
  const s=berth();s.time=1;castSequence(s);s.time=1.5;
  assert.ok(tendLines(s,.1));assert.equal(s.own.heading,0);
});
function entry(tug,id='ferry145'){
  const s=startWest(ships,'bayTokyo',id,'archive',132);
  s.driftOff=true;s.traffic=[];
  assert.ok(setDocking(s,true));
  if(tug)assert.ok(checkPortBow(s));
  const h=s.own.heading;
  for(let t=0;t<49;t++){
    if(t===32)dockingOrder(s,{main:-.85});
    advanceFrame(s,1);
    if(t===2&&id==='ferry145')assert.match(approachGuide(s,ja),/15–20/);
  }
  return {s,yaw:s.own.heading-h,h};
}
test('Astern on a right-handed FPP and a delayed head tug act in opposite directions',()=>{
  const a=entry(false,'container'),b=entry(true,'container');
  assert.ok(a.yaw>b.yaw&&b.yaw>0);
  assert.ok(b.s.tugs.boats[0].force>0);
});
test('Astern with a right-handed CPP swings the stern right and the starboard bow check waits',()=>{
  const a=entry(false),b=entry(true);
  assert.ok(a.yaw<0&&b.yaw===a.yaw);
  assert.equal(b.s.tugs.boats[0].force,0);
});
test('Shibaura · angled approach, braking, both jets, six lines, cast off and leave',()=>{
  const {s,h}=entry(true),b=s.own;
  dockingOrder(s,{main:0});
  let cut=false;
  for(let t=49;t<245&&!s.mooring;t++){
    if(t>=52&&t<118){
      const err=(h-b.heading)*180/Math.PI+17.5;
      const x=Math.round(20*Math.max(-1,Math.min(1,.12*err-1.96*b.yawRate*180/Math.PI)))/20;
      dockingOrder(s,{bow:x,stern:-x});
    }
    if(t===118){
      assert.ok(Math.abs(b.speed)<.07&&s.berthFace.across<.04);
      assert.ok(s.berthFace.gap/b.spec.beam>=1&&s.berthFace.gap/b.spec.beam<=1.5);
      dockingOrder(s,{bow:-.9,stern:-.9});
    }
    if(t>118&&!cut&&s.berthFace.gap<2+Math.abs(b.docking.sway)*14){
      dockingOrder(s,{bow:0,stern:0});cut=true;
    }
    advanceFrame(s,1);assert.ok(!s.ended&&!s.coast.ground(b));
  }
  assert.equal(s.mooring.side,-1);
  const gap=s.berthFace.gap;
  for(let i=0;i<34;i++)advanceFrame(s,1);
  assert.ok(s.berthFace.gap<gap&&s.mooring.work.brake);
  assert.ok(castSequence(s));
  for(let i=0;i<16;i++)advanceFrame(s,1);
  assert.ok(!s.mooring&&!s.ended);
  dockingOrder(s,{bow:.70,stern:.70});
  for(let i=0;i<22;i++)advanceFrame(s,1);
  assert.ok(!s.ended&&!s.mooring&&s.berthFace.gap>3);
});
