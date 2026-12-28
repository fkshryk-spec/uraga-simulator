import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {KNOT} from '../src/units.js';
import {bisanInfo,bisanLaunch,bisanOverlays,signalAdvice,inBisanLane,stepBisan} from '../src/bisan-rules.js';
import {bisanGeometry} from '../src/bisan-geometry.js';
import {anchoringPlan,canCheckAnchor} from '../src/anchor.js';
import {startWest} from '../src/western.js';
import {tick} from '../src/simulation.js';
import ships from '../data/ships.json' with {type:'json'};
const make=(lon,lat,hdg,length=144)=>({west:{},zone:{},traffic:[],time:0,epoch:0,
  own:{...project(lon,lat),spec:{length},heading:hdg*Math.PI/180,speed:12*KNOT}});
const info=(...args)=>bisanInfo(make(...args));
test('Bisan limits are through water, confined to the designated reaches, and exclude crossings',()=>{
  for(const [lon,lat,heading,limit] of [[134.12,34.432,270,null],[134.04,34.438,270,12],
    [133.795,34.407,340,12],[133.795,34.407,90,null],[133.731,34.355,270,null],
    [133.814,34.379,270,12],[133.74,34.328,65,null],[133.81,34.359,65,12]]){
    const s=make(lon,lat,heading);
    s.groundSpeed=19*KNOT;
    stepBisan(s);assert.equal(s.over,false);assert.equal(s.west.speedLimit,limit,String(lon));
    s.own.speed=12.01*KNOT;stepBisan(s);assert.equal(s.over,!!limit);
    Object.assign(s.own,project(135,34.51));stepBisan(s);assert.equal(s.over,false);assert.equal(s.zone.limit,false);
  }
});
test('All Bisan one-way legs use their actual orientation. A crossing Uko branch is not a 12 kt East leg',()=>{
  for(const k of ['ukoEast','ukoWest','bisanNorth','bisanSouth']){
    const lane=bisanGeometry().byId[k],a=lane.axis[0],b=lane.axis[1],s=make(134,34.43,0);
    Object.assign(s.own,{x:(a.x+b.x)/2,z:(a.z+b.z)/2,heading:Math.atan2(b.x-a.x,a.z-b.z)});
    assert.equal(bisanInfo(s).routeId,k);
    assert.doesNotMatch(bisanInfo(s).warning,/逆航/);
    if(k.startsWith('uko'))assert.equal(bisanInfo(s).limit,null);
    s.own.heading+=Math.PI;
    assert.match(bisanInfo(s).warning,/逆航/);
  }
  assert.match(info(134.12,34.44,90).warning,/中央線右側/);
  assert.match(info(133.995,34.42,0).warning,/横断禁止/);
  assert.match(info(134.012,34.424,0).warning,/直角/);
  assert.match(info(133.974,34.433,335,50).warning,/50m/);
  assert.doesNotMatch(info(133.974,34.433,335,49).warning,/50m/);
});
test('Mizushima outside versus in-port waits, exceptions and alternating displays',()=>{
  const wait=(code,length,inbound=true,inner=false,permission=false)=>signalAdvice(code,{length,inbound,inner,permission}).wait;
  assert.equal(wait('N',70,false),true);assert.equal(wait('N',200,false),false);
  assert.equal(wait('S',70),true);assert.equal(wait('S',69),false);
  assert.equal(wait('O',70),true);assert.equal(wait('O',70,true,false,true),false);
  assert.equal(wait('I',70,false),true);assert.equal(wait('I',70),false);
  assert.equal(wait('F',199),false);assert.equal(wait('F',200),true);
  for(const code of ['XI','XO','XF']){
    assert.equal(wait(code,70),true);assert.equal(wait(code,69),false);
    assert.equal(wait(code,70,true,true),false);
  }
  assert.equal(wait('Xf',20),true);assert.equal(wait('Xf',20,true,true),false);
  assert.equal(wait('X',20,true,true),true);assert.equal(wait('X',20,true,true,true),false);
  const sim=make(133.795,34.407,345,200);
  const signs=()=>bisanOverlays(sim).stations;
  assert.equal(signs().length,4);assert.equal(signs()[0].code,'N');assert.equal(signs()[3].display,'X');
  sim.time=1;assert.equal(signs()[3].display,'I');
  sim.time=16;assert.equal(signs()[3].code,'I');
  sim.west.bisanClosed=true;assert.equal(signs()[3].code,'Xf');
  sim.time=36;assert.equal(signs()[3].code,'X');
});
test('A meeting giant takes priority and weather and night are advisory',()=>{
  const s=make(133.795,34.407,345);
  s.traffic.push(make(133.791,34.41,155,200).own);
  assert.match(bisanInfo(s).warning,/巨大船/);
  const launch=(length,visibility,night=false,extra={})=>bisanLaunch('mizushima',{length,...extra},{visibility,night});
  assert.match(launch(200,2000),/待機/);assert.doesNotMatch(launch(200,2001),/待機/);
  assert.doesNotMatch(launch(199,1001),/待機/);assert.match(launch(160,1000),/待機/);
  assert.doesNotMatch(launch(159,1000),/待機/);assert.match(launch(132,1000,false,{dangerousCargo:true}),/待機/);
  assert.match(launch(200,3000,true),/昼間通航/);
  assert.equal(bisanLaunch('akashi',{length:220},{visibility:10}),'');
});
test('Position report is automatic, includes the first crossed line and never makes a second call',()=>{
  const sim=make(134.2,34.40,270);
  const p=project(134.24,34.40);
  stepBisan(sim,p.x,p.z);
  assert.match(bisanInfo(sim).report,/EE/);
  const first=sim.west.bisanReport;
  const a=project(133.99,34.35);
  Object.assign(sim.own,project(133.99,34.39));stepBisan(sim,a.x,a.z);
  assert.equal(sim.west.bisanReport,first);
  const layers=bisanOverlays(sim).lines;
  assert.equal(layers.filter(x=>x.kind==='report').length,12);
  assert.equal(layers.filter(x=>x.kind==='cross').length,4);
  assert.equal(layers.filter(x=>x.kind==='limit').length,4);
});
test('The real tick, anchor panel and swing-circle guard share the same lane geometry',()=>{
  const s=startWest(ships,'mizushima','container');
  assert.equal(canCheckAnchor(s),true);
  tick(s);
  assert.equal(s.west.speedLimit,12);assert.equal(anchoringPlan(s).block,'lane');
  assert.equal(inBisanLane(project(133.756,34.46)),true);
  assert.equal(inBisanLane(project(134.073,34.559)),false);
});
