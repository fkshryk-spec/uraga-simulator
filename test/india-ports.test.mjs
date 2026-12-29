import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import marks from '../data/light-survey.json' with {type:'json'};
import {portStart} from '../src/ports.js';
import {itineraries,startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {navigate} from '../audit-port-passages.mjs';

const ports=['mumbai','chennai','kolkata','mundra'];
test('Indian ports have localised starts, civil vessels only, and existing survey records',()=>{
  for(const id of ports){
    assert.match(portStart(id,0,false),/推定/);
    assert.throws(()=>startWest(ships,id,'escort'),RangeError);
    const sim=startWest(ships,id,'ropax','archive',1);
    assert.ok(sim.freeSailing);
    assert.ok(marks[id].some(m=>m.source&&Number.isFinite(m.lat+m.lon)));
    assert.ok(itineraries[id].chart.ports.length>0);
  }
});

test('Upriver guide keeps both College Sand red port marks to port',()=>{
  const {route,opposite}=itineraries.kolkata.chart;
  assert.deepEqual(opposite,route.toReversed());
  const [a,b]=route.slice(-2).map(p=>project(...p));
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const name of ['L C S','U C S']){
    const m=marks.kolkata.find(m=>m.name===name);
    const p=project(m.lon,m.lat);
    assert.ok(p.x>a.x&&p.x<b.x&&m.color==='red');
    const left=((p.x-a.x)*dz-(p.z-a.z)*dx)/Math.hypot(dx,dz);
    assert.ok(left>50,name+' '+left);
  }
});

for(const port of ports)test(port+' inbound and outbound using a 79 m ferry under helm with simulated traffic',()=>{
  for(const part of [0,2]){
    const result=navigate(port,part,undefined,'ropax');
    assert.ok(result.distance<=160);
  }
});
