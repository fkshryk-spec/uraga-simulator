import test from 'node:test';
import assert from 'node:assert/strict';
import {createAsd,stepAsd,asdOrder,asdLine,asdLevels} from '../src/asd-physics.js';
import {KNOT} from '../src/units.js';

const near=(actual,want,eps=1e-6)=>assert.ok(Math.abs(actual-want)<eps,`${actual} ≠ ${want}`);
const clear=()=>createAsd({target:{x:500,z:500},tug:{x:0,z:0,heading:0}});
test('ASD · bow-on approach starts at the selected side at any target heading',()=>{
  for(const side of [-1,1])for(const station of ['bow','stern']){
    const s=createAsd({target:{heading:2.23,x:15202,z:-43011},station,side});
    near(s.gap,8);
    near(s.line.distance,9.44);
    assert.equal(s.contact.end,'bow');
    assert.equal(s.contact.station,station);
    assert.equal(s.contact.side,side);
    assert.equal(asdLine(s,true),true);
    const length=s.line.length;
    // Reconnecting may not reset line length or switch to another bit.
    s.station=station==='bow'?'stern':'bow';
    asdLine(s,true);stepAsd(s,.1);
    assert.equal(s.line.station,station);
    near(s.line.length,length);
  }
});
test('ASD · split orders, stepped thrust, independent azimuth and reversal',()=>{
  let previous=0;
  for(const power of asdLevels.slice(1)){
    const s=clear();asdOrder(s,'ahead',power);stepAsd(s,5);
    assert.ok(s.tug.speed>previous&&s.tug.z<0);previous=s.tug.speed;
    near(s.tug.heading,0);
  }
  const s=clear();s.port.power=100;s.starboard.angle=-70;
  stepAsd(s,.1);near(s.port.actualPower,4.2);near(s.starboard.actualAngle,-4.5);
  near(s.starboard.actualPower,0);near(s.port.actualAngle,0);
  stepAsd(s,2);assert.ok(s.tug.yawRate>0);
  const back=clear();asdOrder(back,'astern',50);stepAsd(back,5);
  assert.ok(back.tug.z>0&&back.tug.speed<0);
});
test('ASD · sidestep balances torque and opposing engines turn in place',()=>{
  for(const d of ['port','starboard','cw','ccw']){
    const s=clear();asdOrder(s,d,79);stepAsd(s,14);
    if(['port','starboard'].includes(d)){
      assert.ok(s.tug.x*(d==='starboard'?1:-1)>5);
      near(s.tug.z,0);near(s.tug.yawRate,0);
    }else{
      near(s.tug.x,0);near(s.tug.z,0);
      assert.ok(s.tug.yawRate*(d==='cw'?1:-1)>.01);
    }
  }
});
test('ASD · fender push at opposite stations produces opposite target yaw',()=>{
  for(const side of [-1,1])for(const station of ['bow','stern']){
    const s=createAsd({side,station});
    asdOrder(s,'ahead',13);stepAsd(s,20);
    assert.equal(s.stopped,false);assert.ok(s.contact.force>50);
    near(s.gap,0);assert.equal(s.contact.station,station);
    const light=s.contact.force;
    asdOrder(s,'ahead',79);stepAsd(s,30);
    assert.ok(s.contact.force>light*4&&s.contact.compression<.35);
    assert.ok(s.target.x*side< -5);
    assert.ok(s.target.yawRate*side*(station==='bow'?1:-1)<0);
    near(s.contact.bearing,side===1?270:90,10);
    assert.equal(s.line.tension,0);
  }
  const s=createAsd({tug:{heading:Math.PI/2}});
  asdOrder(s,'astern',13);stepAsd(s,26);
  assert.ok(s.contact.force>0);assert.equal(s.contact.end,'stern');
});
test('ASD · slack line, live tension at both stations, target pulled, clean release',()=>{
  for(const side of [-1,1])for(const station of ['bow','stern']){
    const s=createAsd({side,station});
    assert.equal(asdLine(s,true),true);stepAsd(s,1);
    assert.equal(s.line.tension,0);assert.equal(s.contact.force,0);
    asdOrder(s,'astern',50);stepAsd(s,30);
    assert.equal(s.stopped,false);
    assert.ok(s.line.tension>200&&s.line.tension<320);
    assert.ok(s.target.x*side>1&&s.target.yawRate*side*(station==='bow'?1:-1)>0);
    near(s.line.bearing,side===1?90:270,6);
    assert.equal(s.contact.force,0);
    asdLine(s,false);const span=s.line.distance;
    stepAsd(s,5);assert.equal(s.connected,false);
    assert.equal(s.line.tension,0);assert.ok(s.line.distance>span+3);
  }
});
test('ASD · guard the attachment and stop on a crossed or overloaded line or unsafe approach',()=>{
  const far=clear();assert.equal(asdLine(far,true),false);assert.equal(far.warning,'range');
  const fast=createAsd({target:{speed:6.2*KNOT}});
  assert.equal(asdLine(fast,true),false);assert.equal(fast.warning,'speed');
  const crossed=createAsd();asdLine(crossed,true);asdOrder(crossed,'cw',100);stepAsd(crossed,30);
  assert.equal(crossed.warning,'angle');assert.equal(crossed.stopped,true);
  const overload=createAsd({tug:{speed:-5.5*KNOT}});asdLine(overload,true);stepAsd(overload,2);
  assert.equal(overload.warning,'overload');assert.equal(overload.stopped,true);
  const s=createAsd();asdOrder(s,'ahead',100);stepAsd(s,20);
  assert.equal(s.warning,'impact');assert.equal(s.stopped,true);
  assert.ok(s.gap>0);near(s.tug.kt,0);near(s.target.x,0);
  const eventTime=s.time;stepAsd(s,20);near(s.time,eventTime);
});
test('ASD · connected exercise enforces 6 kt on each body and moves the target',()=>{
  // Initial common velocity keeps the line slack at the limiter.
  const motion={vx:-6*KNOT,vz:0};
  const s=createAsd({tug:motion,target:motion});
  assert.ok(asdLine(s,true));s.port.actualPower=s.starboard.actualPower=100;
  asdOrder(s,'ahead',100);stepAsd(s,.1);
  assert.equal(s.warning,'limit');
  assert.ok(s.tug.kt<=6&&s.target.kt<=6&&s.target.x<0);
  asdLine(s,false);stepAsd(s,1);assert.ok(s.tug.kt>6);
});
test('ASD · frame subdivision gives comparable results at 10 Hz and 60 Hz',()=>{
  const run=hz=>{
    const s=createAsd();asdLine(s,true);asdOrder(s,'astern',79);
    for(let k=0;k<25*hz;k++)stepAsd(s,1/hz);
    return s;
  };
  const a=run(10),b=run(60);
  near(a.target.x,b.target.x,.01);near(a.line.tension,b.line.tension,.5);
});
