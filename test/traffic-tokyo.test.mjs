import test from 'node:test';
import assert from 'node:assert/strict';
import shape from '../data/coast.json' with {type:'json'};
import {makeCoast,readTraffic} from '../src/simulation.js';
import {zone,fromYokosukaLine} from '../src/zones.js';
import {tokyoLanes} from '../src/traffic-tokyo.js';
import {project,fixedEpoch} from '../src/coordinates.js';
import {safeWater} from '../src/traffic-water.js';
import {prepareVoyages,arrivalFactor} from '../src/voyage.js';
import {advanceCourse,updateTrack} from '../src/traffic-route.js';

const coast=makeCoast(shape),own={x:1e6,z:1e6},spec={model:'cargo',length:200,beam:32,draft:12};
const initial=t=>({coast,traffic:[t],time:0,epoch:fixedEpoch,own});
const ports=['tokyo','chiba','yokohama','kawasaki','yokosuka','negishi','kisarazu','goi','anesaki','funabashi','kurihama','tateyama'];
function cpu(from,goal){
  const edge=tokyoLanes.find(e=>e.from===from&&e.to===goal)??tokyoLanes.find(e=>e.from===from);
  const [a,b]=edge.points.slice(0,2).map(ll=>project(...ll));
  const course=Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI;
  const [t]=readTraffic({features:[],exerciseFleet:()=>[
    {id:'cpu',name:'CPU',spec,pos:a,course,knots:10,exercisePort:goal}
  ]},{},own);
  return t;
}

test('Tokyo Bay directed links connect the Pacific side with 12 port approaches and Nakanose anchorage',()=>{
  const cases=[...ports.map(p=>['ocean',p]),['ocean','nakaanchor'],...ports.map(p=>[p==='tokyo'?'tokyoS':p,'ocean'])];
  const used=new Set();
  for(const [from,goal] of cases){
    const t=cpu(from,goal),sim=initial(t),route=from+' → '+goal;
    prepareVoyages(sim);
    assert.equal(t.voyage?.id,goal,route);
    const v=t.voyage;
    for(const e of v.edges)used.add(e.id);
    for(;sim.time<23000&&!v.arrived;sim.time+=2){
      const dt=2*arrivalFactor(t);
      advanceCourse(t,t.speed*dt);
      t.x+=t.dx*dt;t.z+=t.dz*dt;
      const before=t.zone;
      t.zone=zone(t,before);
      if(t.throughCandidate&&(before.id!==t.zone.id||t.track?.route==='approach'))updateTrack(t,before);
      if(t.zone.wrong)assert.ok(goal==='yokosuka'&&fromYokosukaLine(t)>0,route);
      if(sim.time%6===0)assert.ok(safeWater(sim,t,t),route);
    }
    assert.ok(v.arrived,route);
  }
  assert.ok(used.has('nakanose')&&used.has('uragaN')&&used.has('uragaS'));
});
test('AIS destination selects connected lanes, unsupported fixes hold instead of coasting across land',()=>{
  const [t]=readTraffic({features:[{id:17,geometry:{type:'Point',coordinates:[139.781,35.229]},
    properties:{kind:'vessel',type:70,length:200,beam:32,cog:0,sog:10,destination:'JP YOK > JP CHB'}}]},{},own,true);
  prepareVoyages(initial(t));
  assert.equal(t.voyage.source,'ais');
  assert.deepEqual(t.voyage.edges.map(e=>e.id),['uragaN','northGate','nakanose','inner','chb']);
  const blocked=cpu('ocean','tokyo'),sim=initial(blocked);
  sim.coast={outside:p=>p.z<blocked.z-30,ground:()=>false};
  prepareVoyages(sim);
  assert.ok(blocked.routeHeld);
  assert.equal(blocked.speed,0);
  assert.equal(blocked.voyage,null);
});
