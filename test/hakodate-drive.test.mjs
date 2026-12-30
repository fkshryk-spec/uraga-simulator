import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {createBoat,setCruise,stepBoat,KNOT} from '../src/dynamics.js';
import {commandSpeed,commandHelm} from '../src/orders.js';
import {advanceFrame} from '../src/simulation.js';
import {landingAt} from '../src/coastal-berth.js';
import {dockingOrder,setDocking,dockingStep} from '../src/docking-drive.js';
import {hullGap} from '../src/hull-gap.js';
import {berthingRange} from '../src/quay-readout.js';

// Parallel test poses in front of the estimated Minatocho face.
function approach(key='ferry145',gap=1.15,dir=1){
 const s=startWest(ships,'hakodate',key,'archive',16),b=s.own,e=landingAt(s).edge;
 const d=b.spec.beam/2+gap;
 Object.assign(b,{x:(e.x+e.u)/2+(e.u-e.x)*.08+e.nx*d,z:(e.z+e.v)/2+(e.v-e.z)*.08+e.nz*d,
   heading:Math.atan2(dir*(e.u-e.x),dir*(e.z-e.v))});
 setCruise(b,0);
 s.current=null;s.driftOff=true;s.traffic=[];
 advanceFrame(s,.15);
 return s;
}

test('Hakodate · both tunnel motors retain orders against either side and reverse without auto-lines',()=>{
  for(const id of ['ferry145','ferry144'])for(const dir of [1,-1]){
    const s=approach(id,1.15,dir),b=s.own,{edge,side}=s.berthFace;
    assert.equal(side,dir);
    const face=berthingRange(s);
    if(id==='ferry145'){
      assert.equal(dir===1?face.bow:face.stern,null);
      assert.ok(face.mid<3);
    }
    assert.ok(!s.coast.ground(b)&&setDocking(s,true));
    const d=b.docking;
    assert.ok(dockingOrder(s,{bow:side,stern:side}));
    advanceFrame(s,6);
    assert.ok(s.berthing.contactUntil>s.time&&!s.ended&&!s.mooring);
    const gap=hullGap(b,side,[edge],true).fender;
    assert.ok(gap>=0&&gap<.002);
    for(const key of ['bow','stern']){
      assert.equal(d.order[key],side);
      assert.ok(d.actual[key]*side>.98);
    }
    assert.ok(dockingOrder(s,{bow:-side,stern:-side}));
    advanceFrame(s,6);
    assert.ok(!s.mooring&&!s.ended&&d.actual.bow*side<-.97&&d.actual.stern*side<-.97);
    assert.ok(hullGap(b,side,[edge],true).fender>.2);
  }
});
test('Hakodate · a single tunnel command remains independent and does not trigger the steady push timer',()=>{
  for(const key of ['bow','stern'])for(const sign of [1,-1]){
    const s=approach('ferry145',1.15,sign),b=s.own;
    assert.ok(setDocking(s,true)&&dockingOrder(s,{[key]:sign}));
    advanceFrame(s,6);
    assert.ok(!s.ended&&!s.mooring);
    assert.equal(b.docking.order[key],sign);
    assert.ok(b.docking.actual[key]*sign>.98);
    assert.equal(b.docking.order[key==='bow'?'stern':'bow'],0);
    assert.equal(s.berthing?.pushStart,undefined);
  }
});
test('Hakodate · neutralising jets after a soft touch still hands off to lines',()=>{
  const s=approach();
  assert.ok(setDocking(s,true)&&dockingOrder(s,{bow:1,stern:1}));
  advanceFrame(s,6);
  assert.ok(!s.mooring);
  assert.ok(dockingOrder(s,{bow:0,stern:0}));
  advanceFrame(s,5);
  assert.ok(s.mooring&&!s.ended);
});
test('Ferry CPP · pitch zero weakens the rudder with way on, ahead pitch restores it',()=>{
  for(const id of ['ferry145','ferry144']){
    const idle=setCruise(createBoat(ships[id]),12),powered={...idle};
    commandSpeed(idle,0);
    for(const b of [idle,powered]){
      commandHelm(b,35);
      for(let i=0;i<1800;i++)stepBoat(b,1/60);
      assert.equal(b.actualRudder,35);
    }
    assert.ok(idle.speed>8*KNOT&&idle.heading>0&&idle.heading<Math.PI/180);
    assert.ok(powered.heading>.4);
    const yaw=idle.heading;
    commandSpeed(idle,15);
    for(let i=0;i<1200;i++)stepBoat(idle,1/60);
    assert.ok(idle.heading>yaw+.2);
  }
});
test('Ferry CPP · an ahead pitch feeds just the driven rudder at rest',()=>{
  for(const key of ['port','starboard']){
    const b=createBoat(ships.ferry144),s={own:b},other=key==='port'?'starboard':'port';
    assert.ok(setDocking(s,true)&&dockingOrder(s,{[key]:.7,rudder:30}));
    for(let i=0;i<900;i++)dockingStep(b,1/60);
    assert.ok(b[key+'Flow']>4&&b[other+'Flow']<.1);
    assert.ok(b[key+'Blade']>.005&&b[other+'Blade']<.0001);
    assert.ok(b[key+'RPM']>b[other+'RPM']&&b[other+'RPM']>0);
  }
});
