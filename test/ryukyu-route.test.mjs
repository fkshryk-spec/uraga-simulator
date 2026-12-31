import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,westInfo} from '../src/western.js';
import {regions} from '../src/world.js';
import {atGoal,channelCourse} from '../src/passage.js';
import {integerPath,courseOf} from '../src/guide-path.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {routePacks} from '../src/area-loader.js';
import {unproject} from '../src/coordinates.js';
import {advanceFrame} from '../src/simulation.js';
import {setPilot} from '../src/passage-ocean.js';
import {edgeDistance,nearbyQuays} from '../src/quay-edges.js';
import {landingAt,updateLines,releaseLines} from '../src/coastal-berth.js';

const start=(part=0)=>startWest(ships,'ryukyu',undefined,'archive',part);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const parts=[0,1,2,140,141,142,143];
const names=['鹿児島新港','名瀬港','亀徳港','和泊港','与論港','本部港','那覇港'];

test('Amami route · seven working starts and detailed islands in one on-demand area',()=>{
  assert.deepEqual(routePacks('ryukyu'),['ryukyu']);
  assert.deepEqual(Object.keys(regions.ryukyu.starts).map(Number),[...parts,181,182,...Array.from({length:16},(_,i)=>210+i),226,227,228,229]);
  for(const [i,part] of parts.entries()){
    const s=start(part),v=s.west,c=v.route.chart;
    assert.equal(s.own.spec,ships.ferry145);
    assert.deepEqual(c.ports.map(p=>p.name),names);
    assert.deepEqual(c.harbours.map(p=>p.id),c.ports.map(p=>p.key));
    assert.ok(c.marks.length>=7);
    assert.equal(v.ryukyuLeg,Math.max(0,i-1));
    assert.equal(v.path.at(-1),v.main[c.stops[i||1]]);
    assert.ok(distance(s.own,v.main[c.starts[part]])<.01);
    assert.ok(c.elevation.grids.some(g=>g.h.some(y=>y>400)));
    assert.ok(c.buildings.length>1000);
    assert.ok(!s.coast.ground(s.own)&&!s.coast.outside(s.own));
    assert.ok(Number.isInteger(channelCourse(s).current));
    const {x,z}=s.own;
    advanceFrame(s,30);
    assert.ok(!s.ended&&!atGoal(s));
    assert.ok(distance({x,z},s.own)>40);
  }
});

test('Amami route · 20× ocean pilot hands the helm back before each harbour approach',()=>{
  for(const part of parts.slice(1)){
    const s=start(part);
    setPilot(s,true);
    assert.equal(s.ocean.pilot,true);
    for(let i=0;i<800&&s.ocean.pilot;i++)advanceFrame(s,.05,20);
    assert.equal(s.ocean.pilot,false);
    assert.ok(!s.ended&&!s.own.steady&&!s.coast.ground(s.own));
    assert.ok(Math.abs(distance(s.own,s.west.path.at(-1))-1800)<5);
    assert.match(s.ocean.note[0],/手動/);
  }
});

test('Amami route · the 145 m ferry clears all six raw legs and displayed integer guides',()=>{
  const s=start(),spec=s.own.spec,v=s.west,{stops}=v.route.chart;
  for(const [leg,from] of stops.slice(0,-1).entries()){
    const span=v.main.slice(from,stops[leg+1]+1);
    for(const path of [span,integerPath(span)])for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],heading=courseOf(a,b)*Math.PI/180,n=Math.ceil(distance(a,b)/10);
      if(path!==span)assert.ok(Math.abs(courseOf(a,b)-Math.round(courseOf(a,b)))<.00001);
      for(let j=0;j<=n;j++){
        const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,heading,spec};
        if(s.coast.outside(p)||s.coast.ground(p))assert.fail(JSON.stringify([leg,i,j,unproject(p)]));
      }
    }
  }
});

test('Amami route · automatic change of active leg, no jumps, no premature arrival, replay restores incoming leg',()=>{
  const s=start();
  for(let i=1;i<7;i++){
    const p=s.west.path.at(-1);
    setPilot(s,false);
    const before=snapshot(s);
    Object.assign(s.own,p);
    s.west.water(s.epoch,p.x,p.z);
    assert.equal(atGoal(s),i===6);
    assert.equal(s.west.ryukyuLeg,Math.min(i,5));
    if(i!==6){
      assert.equal(s.west.path[0],p);
      assert.equal(westInfo(s,t=>t).status,names[i]+' → '+names[i+1]);
      setPilot(s,true);
      assert.equal(s.ocean.pilot,false);
    }
    assert.equal(distance(s.own,p),0);
    assert.equal(s.time,0);
    restore(s,before);
    assert.equal(s.west.path.at(-1),p);
    assert.equal(atGoal(s),false);
    Object.assign(s.own,p);
    s.west.water(s.epoch,p.x,p.z);
  }
});

test('Amami route · the closest face at every port can secure a stopped ferry and release it',()=>{
  const s=start(),b=s.own;
  for(const [i,n] of s.west.route.chart.stops.entries()){
    const p=s.west.main[n];
    Object.assign(b,p);
    const e=nearbyQuays(s,400).sort((a,b)=>edgeDistance(p,a)-edgeDistance(p,b))[0];
    assert.ok(edgeDistance(p,e)<100&&Math.hypot(e.u-e.x,e.v-e.z)>b.spec.length,names[i]);
    const d=b.spec.beam/2+2;
    Object.assign(b,{x:(e.x+e.u)/2+d*e.nx,z:(e.z+e.v)/2+d*e.nz,
      heading:Math.atan2(e.u-e.x,e.z-e.v),speed:0,throttle:0});
    assert.ok(!s.coast.ground(b),names[i]);
    s.castOff=false;s.groundSpeed=0;s.berthFace=landingAt(s);
    updateLines(s);s.time+=2;updateLines(s);
    assert.equal(s.mooring?.edge.key,e.key,names[i]);
    releaseLines(s);
    assert.ok(!s.mooring);
  }
});
