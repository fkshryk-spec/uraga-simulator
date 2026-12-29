import test from 'node:test';
import assert from 'node:assert/strict';
import {tugOrder,tugForce,tugStep,tugPoint,checkPortBow,turnWithTugs} from '../src/tug.js';
import {KNOT} from '../src/dynamics.js';

function port(){
  return {west:{tide:{inRoute:false}},own:{x:0,z:0,speed:0,heading:0,yawRate:0,
    spec:{model:'cargo',beam:21,length:145,draft:6.3,displacementTons:14000}}};
}
function tick(s,seconds){for(let j=0;j<Math.round(seconds*20);j++)tugStep(s,.05);}
function made(slot,method,cmd){
  const s=port();
  assert.ok(tugOrder(s,slot,'call',2,method));
  assert.ok(tugOrder(s,slot,cmd));
  tick(s,37);
  return s;
}
test('Hook towing has tug stern facing the ship and pulls only',()=>{
  for(const slot of ['fore','aft']){
    const s=made(slot,'hook','pull'),t=s.tugs.boats[0],p=tugPoint(s.own.spec,t);
    const sign=slot==='fore'?1:-1;
    assert.ok(-p.z*sign>100&&Math.cos(p.yaw)*sign>.99&&s.own.speed*sign>0);
    assert.ok(t.tension>0);assert.equal(s.tugs.moment,0);
    assert.equal(tugOrder(s,slot,'push'),false);
  }
});
test('Bow-on tug has travel, rig, command lag and gradual thrust and STOP. Reverse after decay.',()=>{
  const s=port();
  assert.ok(tugOrder(s,'sb','call'));tick(s,19);
  const t=s.tugs.boats[0];assert.equal(t.phase,'ready');
  assert.ok(tugOrder(s,'sb','push'));const gap=t.gap;
  tick(s,.85);assert.equal(t.gap,gap);assert.equal(t.force,0);
  tick(s,6);assert.equal(t.gap,0);assert.ok(t.force>0&&t.force<20);
  const previous=t.force;tick(s,3);assert.ok(t.force>previous);
  assert.ok(s.tugs.moment<0&&s.tugs.sideForce<0);
  assert.equal(tugOrder(s,'sb','pull'),false);
  tugOrder(s,'sb','stop');tick(s,.1);assert.equal(tugOrder(s,'sb','pull'),false);
  tick(s,6);assert.ok(tugOrder(s,'sb','pull'));tick(s,17);
  assert.ok(t.tension>0&&s.tugs.moment>0);
});
test('Alongside port tug is nearly parallel, points inward and develops an offset moment',()=>{
  const s=made('pm','along','push'),t=s.tugs.boats[0],p=tugPoint(s.own.spec,t);
  assert.ok(p.x<0&&p.yaw<0&&Math.abs(p.yaw)<.15);
  assert.ok(s.tugs.axial>0&&s.tugs.sideForce>0&&s.tugs.moment>0);
  assert.ok(made('sm','along','pull').tugs.axial<0);
});
test('Steering tug slews astern and exerts drag, or brakes along centreline',()=>{
  for(const [cmd,sign] of [['push',-1],['brake',0],['pull',1]]){
    const s=made('aft','rudder',cmd),t=s.tugs.boats[0];
    const p=tugPoint(s.own.spec,t),f=tugForce(t);
    assert.equal(Math.sign(s.tugs.moment),sign);
    assert.ok(p.z>72.5&&f.axial<0&&t.tension>0);
    assert.equal(Math.sign(p.x),Math.sign(f.lateral));
  }
});
test('Opt-in check assists right swing only with reverse engine at port-side berth',()=>{
  const s=port(),b=s.own;
  s.berthFace={side:1};assert.equal(checkPortBow(s),false);
  s.berthFace.side=-1;assert.ok(checkPortBow(s));tick(s,30);
  assert.equal(s.tugs.boats[0].slot,'sb');assert.equal(s.tugs.moment,0);
  b.docking={kind:'single',actual:{main:.2}};b.yawRate=.002;
  tick(s,2);assert.equal(b.yawRate,.002);
  b.docking.actual.main=-.3;tick(s,5);
  assert.ok(b.yawRate>0&&b.yawRate<.001);
  tugOrder(s,'sb','stop');assert.equal(s.tugs.boats[0].checkBow,false);
});
test('Incompatible stations, shore checks, pair turning and overspeed protection',()=>{
  const s=port();assert.equal(tugOrder(s,'sm','call',2,'hook'),false);
  s.coast={ground:p=>p.x>0};
  assert.equal(tugOrder(s,'sb','call'),false);
  s.coast=null;
  for(const slot of ['fore','sb','sa'])assert.ok(tugOrder(s,slot,'call'));
  assert.ok(turnWithTugs(s,1,2));tick(s,35);
  assert.ok(s.tugs.moment>0);assert.equal(s.tugs.boats[0].mode,'stop');
  s.own.speed=5*KNOT;tick(s,4.2);
  assert.equal(s.tugs.boats.length,0);
});
