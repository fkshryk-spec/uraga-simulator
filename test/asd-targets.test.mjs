import test from 'node:test';
import assert from 'node:assert/strict';
import {KNOT} from '../src/units.js';
import {createAsd,asdLine,stepAsd,towHeight} from '../src/asd-physics.js';
import {tugTargets,hullInput,tugPeer,applyCpuMotion,resumeCpu,checkWorkingArea} from '../src/asd-targets.js';

const spec={model:'cargo',length:80,beam:14,draft:5};
const ship=(o={})=>({active:true,spec,x:0,z:0,heading:0,speed:0,dx:0,dz:0,...o});
const player=(o={})=>({...ship(),...spec,solid:true,id:'alpha',rate:1,vx:0,vz:0,...o});
const nearby=(traffic,ghosts=[])=>tugTargets({traffic,ghosts,own:ship()},s=>s);
test('nearby list contains only solid crews and active simulated hulls',()=>{
  const a=ship({x:30}),b=player({x:300});
  const choices=nearby([ship({active:false}),ship({reference:true}),a,ship({observed:true}),
    ship({netBuoy:true}),ship({x:2001}),ship({heading:NaN})],[b,player({solid:false}),player({vx:Infinity})]);
  assert.deepEqual(choices.map(e=>e.ship),[b,a]);
  assert.equal(hullInput(choices[0]).vx,0);
  assert.equal(hullInput(choices[1]).spec,spec);
});
test('ordinary and working fishing boats stay physical hazards, never tow targets',()=>{
  const f=ship({spec:{...spec,model:'fishing'}}),v=ship(),s=createAsd({target:{spec}});
  const broken={...f,towReason:'breakdown'},rescue={...f,towReason:'rescue'};
  const cargo=ship(),ferry=ship({spec:{...spec,model:'ferry'}}),works=ship({spec:{...spec,model:'generic',workKey:'hopper'}});
  assert.deepEqual(nearby([f,{...f,speed:2},broken,rescue,{...rescue,gearDeployed:true},
    {...broken,fishingRun:{}},ship({aisType:30}),ship({sceneType:'fishing'}),
    ship({spec:{...spec,length:20}}),ship({spec:{...spec,model:'pleasure'}}),cargo,ferry,works],
    [player({model:'fishing'}),player({fisheryShare:{deployed:true}})]).map(e=>e.ship),
    [broken,rescue,cargo,ferry,works]);
  s.origin=v;
  assert.equal(checkWorkingArea(s,{ship:v,spec},{traffic:[v,{...f,x:s.tug.x,z:s.tug.z}]}),'impact');
  const [e]=nearby([rescue]);rescue.gearDeployed=true;s.contact.force=100;s.target.x=1;
  applyCpuMotion(s,e);assert.equal(rescue.x,0);
  const g=player(),[peer]=nearby([],[g]);asdLine(s,true);
  tugPeer(s,peer,{ghosts:[{...g,fisheryShare:{deployed:true}}]},.1);
  assert.equal(s.stopped,true);assert.equal(s.connected,false);
});
test('an active fishing report overrides a generic hull, including during rescue',()=>{
  const unknown=ship({spec:{model:'utility',length:50,beam:10},navStatus:7});
  const rescue={...unknown,towReason:'rescue'};
  assert.deepEqual(nearby([unknown,rescue],[player({navStatus:7})]),[]);
  rescue.navStatus=0;
  const [entry]=nearby([rescue]);
  assert.equal(entry.ship,rescue);
  const s=createAsd({target:hullInput(entry)});
  s.contact.force=100;s.target.x=3;
  rescue.navStatus=7;
  applyCpuMotion(s,entry);
  assert.equal(rescue.x,0);
});
test('selecting a vessel never overrides its engine order or speed gate',()=>{
  const v=ship({speed:6.01*KNOT,dz:-6.01*KNOT}),copy={...v};
  const [entry]=nearby([v]), s=createAsd({target:hullInput(entry)});
  s.carryWay=true;
  stepAsd(s,3);applyCpuMotion(s,entry);
  assert.equal(asdLine(s,true),false);assert.equal(s.warning,'speed');
  assert.deepEqual(v,copy);
});
test('loss of consent or solid status clears tug power and line',()=>{
  for(const change of [{towAccepted:false},{solid:false},{rate:2},{length:81},{id:'other'}]){
    const g=player({towAccepted:true}),[e]=nearby([],[g]);
    const s=createAsd({target:hullInput(e)});asdLine(s,true);
    tugPeer(s,e,{ghosts:[g]},.1);assert.equal(e.accepted,true);
    tugPeer(s,e,{ghosts:[{...g,...change}]},.1);
    assert.equal(s.stopped,true);assert.equal(s.connected,false);
    assert.equal(s.load.fx,0);assert.equal(s.load.moment,0);
  }
});
test('scheduled traffic resumes from the worked position without jumping',()=>{
  const v=ship({line:[]}),[e]=nearby([v]),s=createAsd({target:hullInput(e)});
  s.contact.force=12;s.target.x=10;s.target.heading=.1;
  applyCpuMotion(s,e);
  assert.equal(v.x,10);
  for(let i=0;i<120;i++){
    const x=v.x;resumeCpu(v,.1,()=>true);
    assert.ok(Math.abs(v.x-x)<.13);
  }
  assert.equal(v.x,0);assert.equal(v.heading,0);assert.equal(v.tugRecovery,undefined);
  assert.ok(!v.routeHeld);
});
test('an ordinary ship keeps the new location and restores its engine order, blocked recovery stops',()=>{
  for(const clear of [true,false]){
    const v=ship({speed:1,dz:-1}),[e]=nearby([v]),s=createAsd({target:hullInput(e)});
    s.line.tension=15;s.target.x=10;s.target.speed=0;applyCpuMotion(s,e);
    for(let i=0;i<120;i++)resumeCpu(v,.1,()=>clear);
    assert.equal(v.x,10);assert.equal(v.speed,clear?1:0);assert.equal(v.tugRecovery,undefined);
    if(!clear)assert.equal(v.routeHeld,true);
  }
});
test('nearby hazard stops work and small-boat lead stays below tall-ship height',()=>{
  const v=ship(),[e]=nearby([v]),s=createAsd({target:hullInput(e)});
  s.origin=v;
  assert.equal(checkWorkingArea(s,e,{traffic:[v]}),undefined);
  assert.equal(checkWorkingArea(s,e,{traffic:[v,ship({x:s.tug.x,z:s.tug.z})]}),'impact');
  assert.equal(checkWorkingArea(s,e,{traffic:[v],coast:{ground:()=>true}}),'shore');
  assert.equal(towHeight(10,3),1.05);assert.equal(towHeight(200,32),8.7);
});
