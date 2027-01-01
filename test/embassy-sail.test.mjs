import test from 'node:test';
import assert from 'node:assert/strict';
import {embassyRig,stepEmbassy} from '../src/embassy-sail.js';
import {validRig} from '../src/wind-rig.js';
import {KNOT} from '../src/units.js';

const close=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,a+' vs '+b);
const angular=a=>Math.min(a,360-a);
function run(id,input,n=30,dt=60){
  const r=embassyRig(id),samples=[];
  let max=0;
  for(let i=0;i<n;i++){
    const o=stepEmbassy(r,dt,input);
    assert.ok(validRig(r));
    max=Math.max(max,Math.abs(r.x));samples.push(o);
  }
  return {r,samples,last:samples.at(-1),max};
}
const beam={target:0,ms:9,from:90,mode:'sail'};
const head={...beam,from:0};

test('Ten period ships, with rate-limited motion, distinct paddle, screw and oar handling',()=>{
  for(const [id,top] of Object.entries({paddle7732:11,corvette4880:6,frigate7280:10,frigate8040:8.8,frigate10023:14.5,
    paddle783336:8,paddle697992:8,benten:3,wasen:3,kobune:3})){
    const {r,last,samples}=run(id,{mode:'steam',engine:1,target:0});
    close(last.speed,top);assert.equal(last.oars,['benten','wasen','kobune'].includes(id));
    assert.ok(samples[0].speed>0&&samples[0].speed<top);
    assert.equal(last.vectors,null);assert.equal(last.canvas,0);
    const stopped=stepEmbassy(r,2,{mode:'steam',engine:0});
    assert.ok(stopped.speed<last.speed&&stopped.speed>0);
    for(let i=0;i<22;i++)stepEmbassy(r,60,{engine:0});
    assert.equal(r.speed,0);
  }
  assert.throws(()=>embassyRig('noSuchHull'));
});

test('Manual pointing into the wind stalls. Automatic tacks alternate and make real headway',()=>{
  const still=run('paddle7732',{...head,auto:false,engine:0}).last;
  assert.equal(still.vectors.stalled,true);assert.equal(still.sail,0);assert.equal(still.speed,0);
  const {samples,r,max}=run('paddle7732',{...head,engine:0});
  assert.ok(samples.every(x=>x.shaft===0&&x.mode==='sail'));
  assert.ok(samples.filter((s,i)=>i>0&&s.tack!==samples[i-1].tack).length>=4);
  assert.ok(-r.z>1000&&max>100&&max<250);
  close(samples.reduce((a,x)=>a+x.north,0),-r.z);
  close(samples.reduce((a,x)=>a+x.east,0),r.x);
});

test('Headwind auxiliary, absent power, and mixed drive keep their own energy contributions',()=>{
  const assist=run('paddle7732',{...head,upwind:'engine'}).last;
  assert.ok(assist.assist&&assist.mode==='steam'&&assist.tack===0);
  close(assist.speed,4);assert.equal(assist.vectors,null);
  const noSteam=run('paddle7732',{...head,upwind:'engine',engine:0}).last;
  assert.equal(noSteam.shaft,0);assert.ok(!noSteam.assist&&noSteam.tack!==0);
  const only=run('paddle7732',beam).last;
  const both=run('paddle7732',{...beam,mode:'mix',engine:.5}).last;
  assert.ok(both.sail>0&&both.shaft>0&&both.speed>only.speed);
  close(both.speed,Math.hypot(both.sail,both.shaft),.001);
  const calm=run('corvette4880',{...beam,ms:0,engine:0}).last;
  assert.equal(calm.speed,0);
});

test('Harbour override, reefing, delayed lifting screw and wind vectors survive JSON',()=>{
  const r=embassyRig('corvette4880');
  const a=stepEmbassy(r,60,beam);
  assert.equal(a.canvas,1);assert.equal(a.lift,1);
  const resumed=JSON.parse(JSON.stringify(r));
  for(const [ms,canvas] of [[12,.5],[20,.25],[8,1]]){
    const b=stepEmbassy(r,30,{ms});
    assert.equal(b.canvas,canvas);
    assert.deepEqual(b,stepEmbassy(resumed,30,{ms}));
  }
  const dock=stepEmbassy(r,.5,{port:true,engine:.3});
  assert.equal(dock.mode,'steam');assert.equal(dock.canvas,0);assert.equal(dock.vectors,null);
  assert.equal(dock.shaft,0);assert.ok(dock.lift<1&&dock.lift>0);
  const moor=stepEmbassy(r,30,{port:true});
  assert.equal(moor.lift,0);close(moor.shaft,1.8);
  assert.equal(stepEmbassy(r,30,{port:false,reef:'half'}).canvas,.5);
  assert.equal(run('paddle7732',beam).last.lift,0);
  const t=run('paddle7732',head).r,copy=JSON.parse(JSON.stringify(t));
  for(let i=0;i<12;i++)assert.deepEqual(stepEmbassy(t,60,head),stepEmbassy(copy,60,head));
});

test('Manual leeway, compensated ground track, relative wind, and lift/drag in SI units',()=>{
  const hand=run('paddle7732',{...beam,auto:false}),auto=run('paddle7732',beam);
  assert.ok(hand.r.x<-300&&hand.last.heel>0&&hand.last.yard>0);
  assert.ok(auto.max<10&&angular(auto.last.course)<.01&&auto.last.heading>2);
  const a=auto.last.vectors;
  close(a.force.x,a.lift.x+a.drag.x);close(a.force.z,a.lift.z+a.drag.z);
  assert.ok(a.force.mag>0&&a.leeway.mag>0&&a.estimatedArea);
  close(a.trueWind.mag,9);close(a.apparentWind.x,a.trueWind.x-a.ground.x);
  close(a.apparentWind.z,a.trueWind.z-a.ground.z);
  close(a.ground.mag,auto.last.sog*KNOT);
  assert.ok(run('paddle7732',{...beam,brace:-60,auto:false}).last.speed<hand.last.speed*.1);
});

test('East/north current drifts a stopped ship and a half-second harbour step respects heading wrap',()=>{
  const r=embassyRig('frigate7280',359);
  const o=stepEmbassy(r,.5,{target:1,port:true,engine:0,currentEast:.8,currentNorth:-.5});
  close(o.east,.4);close(o.north,-.25);close(o.speed,0);close(o.sog,Math.hypot(.8,.5)/KNOT);
  assert.ok(o.heading>359&&o.heading<360);
  const u=stepEmbassy(r,0,{target:1,mode:'sail',engine:0});
  close(u.north,0);close(u.east,0);
  close(u.heading,o.heading);
});
test('Narrow water uses temporary assistance, the open-water choice survives, and the skiff has no sail',()=>{
  const r=embassyRig('corvette4880');
  const x=stepEmbassy(r,60,{...head,confined:true,upwind:'tack'});
  assert.ok(x.assist&&x.shaft>0);
  assert.equal(r.upwind,'tack');
  const y=stepEmbassy(r,60,{...head,confined:false});
  assert.ok(!y.assist&&y.tack!==0&&y.shaft===0);
  const boat=stepEmbassy(embassyRig('kobune'),60,beam);
  assert.ok(boat.oars&&boat.canvas===0&&boat.speed>0&&boat.vectors===null);
});
