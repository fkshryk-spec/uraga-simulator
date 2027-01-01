import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coastline from '../data/coast.json' with {type:'json'};
import {createBoat,setCruise} from '../src/dynamics.js';
import {dockingOrder,dockingStep,resetDocking,rudderPreset,setDocking} from '../src/docking-drive.js';
import {startSim,makeCoast,setWater,tick} from '../src/simulation.js';

const dt=1/60;
function rig(id='ferry144'){
  const s={own:createBoat(ships[id])};
  assert.ok(setDocking(s,true),id);
  return s;
}
function seconds(s,t){
  for(let i=0;i<t*60;i++)dockingStep(s.own,dt);
}

test('Twin · preset slews each blade independently, preserves power and respects the helm limit',()=>{
  for(const id of ['ropax','ferry144','ferry199','roro','cable','escort','escort197','escort248','escort161','escort150','escort133','escort190','usCruiser','icebreaker']){
    const s=rig(id),d=s.own.docking;
    const angle=Math.min(35,ships[id].maxRudder);
    assert.equal(d.pitch,id==='icebreaker'?'FPP':'CPP');
    assert.equal(d.rotation,id==='icebreaker'?'outward':'inward');
    assert.ok(dockingOrder(s,{port:.4,starboard:-.6}));
    if(d.linked){
      for(const mode of ['v','open'])assert.equal(rudderPreset(s,mode),false);
      assert.equal(dockingOrder(s,{portRudder:10,starboardRudder:-10}),false);
      assert.ok(dockingOrder(s,{rudder:15}));assert.equal(d.order.portRudder,d.order.starboardRudder);
      assert.ok(rudderPreset(s,'parallel'));continue;
    }
    assert.ok(rudderPreset(s,'v'));
    assert.equal(d.order.portRudder,angle,id);
    assert.equal(d.order.starboardRudder,-angle,id);
    assert.equal(d.actual.portRudder,0);
    seconds(s,1);
    assert.ok(d.actual.portRudder>0&&d.actual.portRudder<angle);
    assert.equal(d.actual.starboardRudder,-d.actual.portRudder);
    seconds(s,15);
    assert.equal(d.actual.portRudder,angle);
    assert.ok(rudderPreset(s,'open'));
    assert.equal(d.order.portRudder,-angle);
    assert.equal(d.order.starboardRudder,angle);
    assert.equal(d.actual.portRudder,angle);
    assert.ok(rudderPreset(s,'parallel'));
    assert.equal(d.order.portRudder,0);
    assert.equal(d.order.starboardRudder,0);
    assert.equal(d.order.port,.4);
    assert.equal(d.order.starboard,-.6);
    if(!d.bow){
      assert.equal(dockingOrder(s,{port:.1,bow:1}),false);
      assert.equal(d.order.port,.4);
      assert.equal(dockingOrder(s,{stern:-1}),false);
      resetDocking(s);
      assert.ok(!('bow' in d.order)&&!('stern' in d.actual));
    }
    assert.ok(Number.isFinite(s.own.heading+s.own.x+s.own.z));
  }
});

test('Twin · invalid requests leave the helm alone on single, pod, unsupported and anchored vessels',()=>{
  for(const id of ['ferry224','ferry145','container'])assert.equal(rudderPreset(rig(id),'v'),false);
  for(const id of ['historic132','destroyer129','destroyer118a','destroyer118b']){
    const s=rig(id),d=s.own.docking;
    assert.equal(d.pitch,'FPP');
    assert.equal(d.linked,true);
    assert.equal(d.brakes,false);
    assert.equal(rudderPreset(s,'v'),false);
    assert.equal(dockingOrder(s,{port:.4,starboard:-.4}),true);
    assert.equal(dockingOrder(s,{stern:1}),false);
    seconds(s,10);
    assert.ok(s.own.heading>0);
  }
  for(const id of ['coastal499','liner1912','kurofune','usCarrier']){
    const s={own:createBoat(ships[id])};
    assert.equal(setDocking(s,true),false);
    assert.equal(rudderPreset(s,'open'),false);
  }
  const s=rig();
  assert.equal(rudderPreset(s,'bogus'),false);
  s.anchor={};
  assert.equal(rudderPreset(s,'v'),false);
  assert.equal(s.own.docking.order.portRudder,0);
});

function lateral(sign,setting=.5,options={}){
  const s=rig();
  Object.assign(s.own.docking,options);
  rudderPreset(s,'v');
  seconds(s,12);
  dockingOrder(s,{port:-sign*.8,starboard:sign*.8,bow:sign*setting});
  seconds(s,60);
  return s.own;
}
test('Twin · fixed V, reversing the shafts and bow jet mirrors a crab. A mismatched jet leaves yaw',()=>{
  const l=lateral(-1),r=lateral(1);
  assert.ok(l.x < -8.8&&Math.abs(l.z)<.1&&Math.abs(l.heading)<.002);
  assert.equal(r.x,-l.x);
  assert.equal(r.z,l.z);
  assert.equal(r.heading,-l.heading);
  assert.ok(lateral(-1,.25).heading>.10&&lateral(-1,.75).heading<-.10);
});

test('Twin · rotating the backing propeller the other way changes the stern contribution in a crab',()=>{
  for(const pitch of ['CPP','FPP']){
    const inward=lateral(-1,.5,{pitch,rotation:'inward'});
    const outward=lateral(-1,.5,{pitch,rotation:'outward'});
    const [assist,oppose]=pitch==='CPP'?[inward,outward]:[outward,inward];
    assert.ok(assist.x<oppose.x-.5);
    assert.ok(assist.heading>oppose.heading);
  }
});

const coast=makeCoast(coastline);
function passage(mode,{east=0,gradient=0,wind=0,from=270}={}){
  const s=startSim(ships,{features:[]},coast,'ferry144');
  s.traffic=[];s.freeSailing=true;
  const b=setCruise(s.own,0);b.heading=0;
  setWater(s,Date.UTC(2026,6,1),()=>({vx:east,vz:0,gradient}));
  assert.ok(setDocking(s,true)&&rudderPreset(s,mode));
  for(let i=0;i<720;i++)tick(s);
  const {x,z}=b;
  s.feed={weather:{wind,from}};
  assert.ok(dockingOrder(s,{port:.8,starboard:-.8,bow:-.50}));
  for(let i=0;i<3600;i++)tick(s);
  assert.equal(s.ended,null);
  return {x:b.x-x,z:b.z-z,deg:b.heading*180/Math.PI};
}
test('Twin · Uraga 60 s with the same split power, depth, heading and bow jet for all three settings',()=>{
  const v=passage('v'),parallel=passage('parallel'),open=passage('open');
  assert.ok(v.x < -8&&Math.abs(v.deg)<1);
  assert.ok(v.x<parallel.x&&parallel.x<open.x);
  assert.ok(open.deg<parallel.deg&&parallel.deg< -5);
});
test('Twin · wind, uniform current and sheared flow remain effective under V helm',()=>{
  const calm=passage('v');
  assert.ok(passage('v',{wind:6}).x>calm.x+2);
  assert.ok(passage('v',{wind:6,from:90}).x<calm.x-2);
  const current=passage('v',{east:.2});
  assert.ok(Math.abs(current.x-calm.x-12)<.02&&current.x>0);
  assert.ok(passage('v',{gradient:.001}).deg>calm.deg+3);
});
