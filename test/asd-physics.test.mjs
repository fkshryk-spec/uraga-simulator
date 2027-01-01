import test from 'node:test';
import assert from 'node:assert/strict';
import {createAsd,stepAsd,asdOrder,asdLine,asdLevels,asdBody,syncAsdGeometry} from '../src/asd-physics.js';
import {KNOT} from '../src/units.js';
import ships from '../data/ships.json' with {type:'json'};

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
test('ASD · connected exercise enforces its low-speed limit on each body and moves the target',()=>{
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

const noDrag={surge:[0,0],sway:[0,0],yaw:[0,0]};
test('ASD · specifications, mass overrides and separate resistance and thrust parameters',()=>{
  const spec={length:96,beam:14,draft:4,displacementTons:3200,model:'passenger',gt:4100};
  const a=asdBody({spec});
  assert.equal(a.model,spec.model);
  near(a.mass,3200);near(a.displacementTons,3200);
  near(a.inertia,3200*(96*.275)**2);
  const light=asdBody({spec,mass:2100,inertia:654321,cgForward:2});
  near(light.mass,2100);near(light.inertia,654321);near(light.cgForward,2);
  const estimated=asdBody({spec:{...spec,displacementTons:undefined}});
  near(estimated.mass,96*14*4*.55*1.025);
  const s=createAsd({target:{x:700,z:700,spec,vx:1,vz:-1,yawRate:.03,drag:noDrag},
    tug:{x:0,z:0,heading:0,mass:500,thrustKN:100,reverseThrustKN:70,drag:noDrag}});
  for(const u of [s.port,s.starboard])u.power=u.actualPower=100;
  stepAsd(s,1);
  near(s.tug.speed,.2);near(s.target.vx,1);near(s.target.vz,-1);near(s.target.yawRate,.03);
  for(const u of [s.port,s.starboard])u.power=u.actualPower=-100;
  stepAsd(s,1);
  near(s.tug.speed,.06);
  s.target.drag={surge:[90,0],sway:[130,0],yaw:[.7,0]};
  stepAsd(s,1);
  assert.ok(s.target.kt<Math.SQRT2/KNOT&&s.target.yawRate<.03);
  assert.deepEqual(s.load,{fx:0,fz:0,moment:0});
});

test('ASD · all six nearest leads, pinned attachment and both velocity boundaries',()=>{
  for(const side of [-1,1])for(const station of ['bow','mid','stern']){
    const s=createAsd({target:{heading:.74},station,side,autoLead:true});
    s.station=station==='mid'?'bow':'mid';s.side=-side;
    syncAsdGeometry(s);
    assert.equal(s.station,station);assert.equal(s.line.station,station);assert.equal(s.side,side);
    for(const b of [s.target,s.tug]){
      b.vx=6*KNOT*Math.sin(.52);b.vz=-6*KNOT*Math.cos(.52);
    }
    assert.equal(asdLine(s,true),true);
    s.tug.z+=160;
    syncAsdGeometry(s);
    assert.equal(s.line.station,station);assert.equal(s.line.side,side);
  }
  for(const key of ['target','tug']){
    const s=createAsd({autoLead:true});
    s[key].vx=6.001*KNOT;
    assert.equal(asdLine(s,true),false);assert.equal(s.warning,'speed');
  }
});

test('ASD · fender forces account for slip, yaw about the mass centre and equal reaction',()=>{
  const push=(cgForward,inertia=600000)=>{
    const s=createAsd({station:'mid',target:{cgForward,inertia,drag:noDrag},
      tug:{x:33.98,z:0,vx:-.12,vz:-.025,drag:noDrag}});
    stepAsd(s,.01);
    assert.equal(s.contact.station,'mid');
    assert.ok(s.contact.force>0&&s.load.fx<0&&s.load.fz<0);
    near(s.tug.fx,-s.load.fx);near(s.tug.fz,-s.load.fz);
    near(s.target.speed,-s.target.vz,1e-4);
    // The initial contact point is halfway into the 2 cm fender overlap.
    near(s.load.moment,15.99*s.load.fz-cgForward*s.load.fx);
    near(s.target.yawRate,.01*s.load.moment/inertia);
    return s;
  };
  assert.ok(push(15).target.yawRate>0&&push(-15).target.yawRate<0);
  assert.ok(push(15).target.yawRate>push(15,1200000).target.yawRate);
  const s=createAsd({station:'mid'});
  asdOrder(s,'ahead',13);stepAsd(s,24);
  assert.ok(s.target.x<0);near(s.target.yawRate,0);near(s.load.moment,0);
});

test('ASD · a displaced centre rotates without translating and lateral thrust still balances',()=>{
  const s=createAsd({target:{x:600,z:400,cgForward:12,cgStarboard:-3,yawRate:.03,drag:noDrag},
    tug:{x:0,z:0,heading:0,cgForward:2}});
  asdOrder(s,'starboard',79);stepAsd(s,10);
  const b=s.target;
  near(b.x+12*Math.sin(b.heading)-3*Math.cos(b.heading),597);
  near(b.z-12*Math.cos(b.heading)-3*Math.sin(b.heading),388);
  near(s.tug.yawRate,0);assert.ok(s.tug.x>0);
});

test('ASD · tow load excludes drag and is discarded on release or replacement',()=>{
  const s=createAsd({autoLead:true,target:{vx:.25,cgForward:6,cgStarboard:1}});
  assert.ok(asdLine(s,true));s.tug.x+=1.2;s.tug.z-=.2;
  stepAsd(s,.01);
  assert.ok(s.line.tension>0&&s.load.fx>0&&s.load.fz<0);
  near(Math.hypot(s.load.fx,s.load.fz),s.line.tension);
  near(s.load.moment,15*s.load.fz+54*s.load.fx);
  assert.ok(s.target.fx<s.load.fx);
  asdLine(s,false);assert.deepEqual(s.load,{fx:0,fz:0,moment:0});
  assert.ok(asdLine(s,true));s.tug.x+=1.2;stepAsd(s,.01);assert.ok(s.load.fx>0);
  s.target=asdBody({x:0,z:400});syncAsdGeometry(s);
  assert.equal(s.connected,false);near(s.line.length,0);near(s.line.tension,0);
  assert.deepEqual(s.load,{fx:0,fz:0,moment:0});
});

test('ASD · deep overlap and unsafe tangential contact stop before a load can be transmitted',()=>{
  for(const tug of [{x:0,z:0},{x:34.1,z:0,vx:-.1,vz:2.4}]){
    const s=createAsd({station:'mid',tug});
    stepAsd(s,.05);
    assert.ok(s.stopped);assert.equal(s.warning,'impact');
    assert.deepEqual(s.load,{fx:0,fz:0,moment:0});
    near(s.target.kt,0);near(s.tug.kt,0);
  }
});

test('ASD · CPU hull size and station determine response on both sides under equivalent orders',()=>{
  for(const side of [-1,1])for(const station of ['bow','mid','stern'])for(const pull of [false,true]){
    const travel={};
    for(const key of ['container','coastal499','ferry73','tanker']){
      const s=createAsd({target:{spec:ships[key]},station,side,autoLead:true});
      if(pull)assert.ok(asdLine(s,true));
      asdOrder(s,pull?'astern':'ahead',pull?50:13);
      stepAsd(s,24);
      assert.equal(s.stopped,false);
      const sign=pull?side:-side;
      assert.ok(sign*s.target.x>0&&sign*s.load.fx>0);
      assert.ok(s.target.kt>0&&s.target.kt<(pull?3:1));
      if(station==='mid'){near(s.target.yawRate,0);near(s.load.moment,0);}
      else{
        const spin=station==='bow'?sign:-sign;
        assert.ok(spin*s.target.yawRate>0&&spin*s.load.moment>0);
      }
      travel[key]=Math.abs(s.target.x);
    }
    assert.ok(travel.coastal499>travel.container&&travel.ferry73>travel.tanker);
  }
});
