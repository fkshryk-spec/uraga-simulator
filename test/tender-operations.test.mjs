import {fits} from '../src/atlas-index.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {makeCoast,startSim} from '../src/simulation.js';
import {KNOT} from '../src/units.js';
import {coasting,davitLabel,davitPose,launchBoat,recall,seats,tenderBlock,tenders,tenderStep,weatherLimit} from '../src/tender.js';

const land=makeCoast(coast),dt=.1;
function scenario(suffix=''){
  const s=startSim(ships,{features:[]},land,'yoshikura'+suffix);
  s.feed={weather:{wind:1}};s.traffic=[];s.driftOff=true;
  return s;
}
function steps(s,n){
  for(let i=0;i<n;i++)tenderStep(s,dt);
}
test('A deliberate low-speed launch moves the parent, tracks its pickup point and recovers',()=>{
  const s=scenario(),b=s.own;
  b.speed=1*KNOT;
  assert.ok(coasting(s));assert.ok(tenderBlock(s));assert.equal(tenderBlock(s,true),null);
  const start={x:b.x,z:b.z};
  assert.ok(launchBoat(s,'rapid',true));
  const q=s.tender;
  steps(s,160);
  assert.equal(q.phase,'ride');assert.ok(s.time>15);
  assert.ok(Math.hypot(b.x-start.x,b.z-start.z)>1);
  q.throttle=.65;q.helm=.4;steps(s,55);assert.ok(q.turn>0&&q.speed>0);
  recall(s);
  let alongside=false,peak=0;
  for(let i=0;i<800&&s.tender;i++){
    const x=q.x,z=q.z;
    if(q.phase==='lift'&&davitLabel(q)[0].includes('横付け'))alongside=true;
    const coming=q.phase==='back';tenderStep(s,dt);
    if(coming)peak=Math.max(peak,Math.hypot(q.x-x,q.z-z)/(dt*KNOT));
  }
  assert.ok(peak>0&&peak<=6.00001);
  assert.ok(alongside);assert.ok(!s.tender&&!s.ended);
});
test('Anchored or made fast is distinct from coasting, dragging and weather blocks launch',()=>{
  const s=scenario(),b=s.own;
  b.speed=2.1*KNOT;assert.ok(tenderBlock(s,true));
  b.speed=1*KNOT;b.throttle=.2;assert.ok(tenderBlock(s,true));
  b.throttle=0;b.speed=.1*KNOT;
  s.anchor={phase:'pay',vx:.01,vz:0};
  assert.ok(tenderBlock(s));s.anchor.phase='ride';s.anchor.drag=true;assert.ok(tenderBlock(s));
  s.anchor.drag=false;assert.ok(launchBoat(s,'rapid'));steps(s,160);
  assert.equal(s.time,0);assert.equal(s.anchor.phase,'ride');
  s.feed.weather.wind=8;assert.ok(weatherLimit(s));recall(s);steps(s,200);
  assert.ok(!s.tender);assert.match(tenderBlock(s)[1],/Strong wind/);
  s.feed.weather.wind=1;s.feed.weather.wave=1.5;assert.ok(weatherLimit(s));
  s.feed.weather={wind:1};delete s.anchor;
  b.speed=0;s.mooring={side:1};
  assert.ok(launchBoat(s,'rescue'));assert.equal(s.tender.dir,-1);
  steps(s,120);recall(s);steps(s,120);assert.ok(!s.tender);assert.equal(s.mooring.side,1);
});
test('Every selectable rig makes a driven excursion followed by hook-up, hoist and stowage',()=>{
  const checked=new Set();
  for(const suffix of ['','-cruise230','-escort','-escort150','-escort133','-escort161']){
    const s=scenario(suffix);
    for(const key of tenders(s.own.spec)){
      if(checked.has(key))continue;
      assert.ok(seats[key]&&launchBoat(s,key));
      const q=s.tender;
      assert.equal(davitPose(q).single,key==='rapid');
      if(key==='work')assert.deepEqual(q.spec,{length:11,beam:3.2});
      if(key==='launch')assert.deepEqual(q.spec,{length:7.9,beam:2.2});
      steps(s,170);assert.equal(q.phase,'ride');
      q.throttle=.45;steps(s,40);assert.ok(q.speed>0);
      recall(s);
      const phases=new Set();
      for(let n=0;n<400&&s.tender;n++){
        phases.add(davitLabel(q)?.[0]);tenderStep(s,dt);
      }
      assert.ok(!s.tender,key);
      for(const stage of ['横付け・引き寄せ','フック取付','揚収中','格納'])assert.ok(phases.has(stage),key+' '+stage);
      checked.add(key);
    }
  }
  assert.equal(checked.size,7);
});

test('Work boat crane stays connected to both falls until waterborne and clears the wheelhouse',()=>{
  const s=scenario('-escort161');
  assert.ok(launchBoat(s,'work'));
  const q=s.tender;
  for(let i=0;i<400&&s.tender;i++){
    const p=davitPose(q);
    assert.ok(p.pedestal>0&&p.spread>0);
    assert.ok(p.hookY+p.spread-q.y>3.381);
    assert.ok(p.tipY>p.hookY+p.spread+.4);
    if(p.detach>0)assert.equal(q.y,0);
    if(q.phase==='ride')recall(s);
    tenderStep(s,dt);
  }
  assert.ok(!s.tender);
});



test('Yoshikura allows the extra work boat, large RIB and shuttle parent hulls only there',()=>{
  for(const key of ['cruise230','escort133','escort161']){
    assert.equal(fits({id:'yoshikura',alongside:true},key),'');
    assert.ok(fits({id:'taura',alongside:true},key));
  }
});
