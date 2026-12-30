import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {quayPoint,tatsumiStarts,tatsumiBed,inTatsumiYard,roadBridge} from '../src/tatsumi.js';
import {soundings,depthAt,missingHullDepth} from '../src/depth.js';
import {unproject} from '../src/coordinates.js';
import {routeDepthSections} from '../src/depth-chart.js';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {demand} from '../src/coastal-berth.js';
import {commandSpeed} from '../src/orders.js';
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
test('Shibaura start keeps the ship parallel, shows the Aomi detour, and marks missing soundings',()=>{
  for(const id of ['coastal499','ropax']){
    const a=start(130,id),b=start(150,id);
    assert.ok(Math.hypot(a.own.x-b.own.x,a.own.z-b.own.z)<.01);
    assert.ok(Math.abs(Math.sin(a.own.heading-b.own.heading))<1e-5);
    assert.ok(b.west.path.some(p=>p.z> -39000));
    const {gaps,known,shoals}=routeDepthSections(b.west.path,b.own.spec);
    assert.ok(gaps.length&&known.length&&shoals.length);
    const end=b.west.path.at(-1),goal=quayPoint(345,0);
    assert.ok(Math.hypot(end.x-goal.x,end.z-goal.z)<40);
  }
});
