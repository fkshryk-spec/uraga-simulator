import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {quayPoint,tatsumiStarts,tatsumiBed,inTatsumiYard,roadBridge,shibauraPoint,shibauraBed,shibauraCue} from '../src/tatsumi.js';
import {soundings,depthAt,missingHullDepth,depthEvidence} from '../src/depth.js';
import {setDocking,rudderPreset} from '../src/docking-drive.js';
import {unproject} from '../src/coordinates.js';
import {routeDepthSections} from '../src/depth-chart.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {demand} from '../src/coastal-berth.js';
import {commandSpeed,commandHelm} from '../src/orders.js';
import {shibauraPreset,shibauraFace} from '../src/tatsumi.js';
import {tokyoFairways} from '../src/tokyo-fairways.js';
import {globeAreas} from '../src/globe-areas.js';

function start(part,id='coastal499'){
  const s=startWest(ships,'bayTokyo',id,'archive',part);
  s.driftOff=true;s.traffic=[];
  return s;
}
test('Tatsumi · flag partial missing depth even when centre has a value',()=>{
  const b=start(150).own;
  const edge={...b,x:3712.062,z:-38907.451,heading:-5.696256};
  assert.ok(Number.isFinite(depthAt(unproject(edge))));
  assert.equal(missingHullDepth(edge),3);
  assert.equal(missingHullDepth({...b,x:3751.139,z:-38972.539,heading:-5.808305}),9);
  assert.equal(missingHullDepth(start(148).own),0);
});
test('Tatsumi · shore, shed and chart refer to the same local metre frame',()=>{
  const p=quayPoint(345,0),pos=unproject(p),s=start(148);
  assert.ok(Math.abs(pos.lon-139.811883)<.00001&&Math.abs(pos.lat-35.640812)<.00001);
  const shed=quayPoint(345,-55);
  assert.ok(s.coast.inland(shed.x,shed.z)&&inTatsumiYard(shed.x,shed.z));
  assert.ok(!inTatsumiYard(s.own.x,s.own.z));
  const bridge=roadBridge.slice(1).reduce((n,[x,y],i)=>n+Math.hypot(x-roadBridge[i][0],y-roadBridge[i][1]),0);
  assert.ok(Math.abs(bridge-195)<1);
  const marker=globeAreas.find(g=>g.portId==='tatsumi');
  assert.equal(marker.id,'bayTokyo');
  assert.equal(marker.part,148);
});
test('Tatsumi · local depth stays finite and independent of draught, without applying 5 m to the whole basin',()=>{
  const s=start(148),p=unproject(s.own);
  const light=soundings(p,s.epoch,3.2),deep=soundings(p,s.epoch,12);
  assert.ok(light.estimated&&light.depth===deep.depth&&light.ukc>0&&deep.ukc<0);
  assert.equal(depthAt(p),5+1.134);
  for(const [x,d] of [[345,-10],[345,180],[1,12],[1100,12]])
    assert.equal(tatsumiBed(unproject(quayPoint(x,d))),null);
  for(const {part} of tatsumiStarts){
    assert.throws(()=>start(part,'ferry199'),RangeError);
    for(const id of ['coastal499','box499','cement499','oil499','ropax','pleasure']){
      const sim=start(part,id);
      assert.ok(!sim.coast.ground(sim.own));
      advanceFrame(sim,1);
      assert.ok(!sim.ended&&!sim.crossing?.stop);
    }
  }
});
test('Tatsumi · offshore approach, mooring under joystick control and line work',()=>{
  const s=start(148);
  advanceFrame(s,1);assert.ok(s.berthFace.gap>17&&s.berthFace.gap<19);
  for(let i=0;i<145&&!s.mooring;i++){
    demand(s,s.berthFace.gap<1.15?0:-.8);
    advanceFrame(s,1);
    assert.ok(!s.ended&&!s.crossing?.stop);
  }
  assert.equal(s.mooring?.side,-1);
  for(let i=0;i<36;i++)advanceFrame(s,1);
  assert.ok(s.mooring.work.brake);
});
test('Tatsumi · turn parallel from the east, berth starboard side and secure lines',()=>{
  const s=start(149),b=s.own;
  const [,a,end]=s.west.path,aim=Math.atan2(end.x-a.x,a.z-end.z);
  const target=quayPoint(345,b.spec.beam/2);
  const clip=(v,max=1)=>Math.max(-max,Math.min(max,v));
  assert.ok(b.speed>0&&b.x>a.x&&a.x>end.x);
  for(let i=0;i<760&&!s.mooring;i++){
    if(i===205)commandSpeed(b,0);
    if(i===250){demand(s,0,.05);demand(s);}
    if(i>=255){
      const dx=target.x-b.x,dz=target.z-b.z;
      const fore=dx*Math.sin(aim)-dz*Math.cos(aim),side=dx*Math.cos(aim)+dz*Math.sin(aim);
      const turn=Math.atan2(Math.sin(aim-b.heading),Math.cos(aim-b.heading));
      if(s.berthFace?.gap<1.15)demand(s);
      else demand(s,Math.abs(fore)>65?0:clip(side*.1,.8),clip((fore-5*b.speed)*.26,.85),
        clip(3*(turn-1.55*(s.berthing?.turn||0))));
    }
    advanceFrame(s,1);
    assert.ok(!s.ended&&!s.crossing?.stop);
  }
  assert.equal(s.mooring?.side,1);
  for(let i=0;i<36;i++)advanceFrame(s,1);
  assert.ok(s.mooring.work.brake&&s.berthFace.gap<1.2);
});
test('S2/S3 is separate from the east quay, parallel to the west landing, and keeps the Aomi approach',()=>{
  for(const id of ['coastal499','ropax']){
    const a=start(130,id),b=start(150,id);
    assert.ok(Math.hypot(a.own.x-b.own.x,a.own.z-b.own.z)>700);
    assert.ok(Math.abs(a.own.heading*180/Math.PI-359.591)<.01);
    assert.ok(Math.abs(b.own.heading*180/Math.PI-202.732)<.01);
    assert.equal(depthEvidence(unproject(b.own)),null);
    assert.match(shibauraCue(b.own.spec,(_,en)=>en),/18 m off/);
    advanceFrame(b,1);
    assert.ok(b.berthFace.parallel&&b.berthFace.side===1&&Math.abs(b.berthFace.gap-18)<.01);
    assert.ok(b.west.path.some(p=>p.z> -39000));
    const {gaps,known,shoals}=routeDepthSections(b.west.path,b.own.spec);
    assert.ok(gaps.length&&known.length&&shoals.length);
    const end=b.west.path.at(-1),goal=quayPoint(345,0);
    assert.ok(Math.hypot(end.x-goal.x,end.z-goal.z)<40);
    assert.ok(Math.hypot(end.x-5635,end.z+43349)<.01);
    const turn=b.west.path.at(-2);
    const heading=Math.atan2(end.x-turn.x,turn.z-end.z);
    assert.ok(!b.coast.ground({...end,heading,spec:b.own.spec}));
    assert.ok(Math.abs(heading*180/Math.PI-83.35)<5);
  }
});
test('S2/S3 shallow apron does not deepen with draft or spread to the basin',()=>{
  const sim=start(150,'jetfoil30'),p=unproject(sim.own);
  assert.equal(depthEvidence(p).depth,2.7);
  assert.equal(depthAt(p),2.7+1.134);
  assert.equal(soundings(p,sim.epoch,2.2).depth,soundings(p,sim.epoch,6).depth);
  assert.equal(depthEvidence(unproject(quayPoint(345,10))).depth,5);
  for(const [t,d] of [[-1,6],[162,6],[100,-1],[109,16]])
    assert.equal(shibauraBed(unproject(shibauraPoint(t,d))),null);
  advanceFrame(sim,1);
  assert.ok(Math.abs(sim.berthFace.gap-6)<.01&&!sim.ended);
  const ferry=start(150,'ropax');
  assert.ok(setDocking(ferry,true)&&rudderPreset(ferry,'open'));
  const o=ferry.own.docking.order;
  assert.ok(o.portRudder<0&&o.portRudder===-o.starboardRudder);
});
test('S2/S3 departure moves to port and clears the south spur under the joystick',()=>{
  const s=start(150),b=s.own,p=s.west.path[1];
  const dist=()=>Math.hypot(p.x-b.x,p.z-b.z);
  for(let t=0;t<225&&dist()>1;t++){
    demand(s,-.9);
    advanceFrame(s,1);
    assert.ok(!s.ended&&!s.crossing?.stop&&!s.mooring);
  }
  assert.ok(dist()<1.1,dist());
});
test('Easy departure uses a shallow boat at the landing and can turn off under power',()=>{
  const {id,part,key}=shibauraPreset,s=start(part,key),b=s.own;
  assert.equal(id,s.mode);assert.equal(part,150);
  assert.ok(b.spec.draft<shibauraFace.depth);
  assert.equal(depthEvidence(unproject(b)).depth,2.7);
  commandSpeed(b,3);commandHelm(b,-20);
  for(let t=0;t<81;t++){
    if(b.heading*180/Math.PI<112)commandHelm(b,0);
    advanceFrame(s,1);
    assert.ok(!s.ended&&!s.mooring&&!s.crossing?.stop);
  }
  assert.ok(b.x>400);
  assert.deepEqual(tokyoFairways.map(r=>[r.width,r.bed]),[[[600,700],[-15,-16]],[[300],[-12]],[[300,550],[-12]]]);
});
test('Easy trip · the final leg lets the outboard stop and tie up without sideways thrust',()=>{
  const {part,key}=shibauraPreset,s=start(part,key),b=s.own;
  const [a,end]=s.west.path.slice(-2);
  const heading=Math.atan2(end.x-a.x,a.z-end.z);
  // Isolate the last straight leg here. The full voyage uses engine and helm inputs.
  Object.assign(b,{x:a.x,z:a.z,heading});
  commandSpeed(b,3);
  let stopping=false;
  for(let t=0;t<120&&!s.mooring;t++){
    if(Math.hypot(end.x-b.x,end.z-b.z)<6)stopping=true;
    if(stopping)commandSpeed(b,b.speed>.2?-3:0);
    advanceFrame(s,1);
    assert.ok(!s.ended&&!s.crossing?.stop);
  }
  assert.ok(stopping);
  assert.equal(s.mooring?.side,-1);
  for(let i=0;i<55;i++)advanceFrame(s,1);
  assert.ok(s.mooring?.work.brake&&s.berthFace.gap<1.2);
  assert.equal(b.speed,0);
});
