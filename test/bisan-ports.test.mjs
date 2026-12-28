import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {bisanPorts,bisanStarts,bisanAnchorages,mizushimaBuoys,okayamaChannel} from '../src/bisan-ports.js';
import {project,unproject} from '../src/coordinates.js';
import {routePacks} from '../src/area-loader.js';
import {startWest,westCoast} from '../src/western.js';
import {soundings} from '../src/depth.js';
import {setCruise} from '../src/dynamics.js';
import {anchoringPlan,dropAnchor} from '../src/anchor.js';
import {westernMarks,prepareWesternMarks} from '../src/west-marks.js';
import {signalAt} from '../src/mark-signals.js';
import {westernLanes} from '../src/traffic-west.js';
import {network,suffix} from '../src/traffic-graph.js';
import {safeWater} from '../src/traffic-water.js';
import {destinationOf} from '../src/destinations.js';
import {nearDocks,nearUkoBerth} from '../src/port-zones.js';

test('five Bisan approaches share the Seto coast and clear an oriented 200 m hull every 10 m',()=>{
  const {index}=westCoast();
  for(const id in bisanPorts){
    assert.deepEqual(routePacks(id),['west']);
    assert.equal(bisanStarts[id].length,3);
    assert.ok(bisanStarts[id].every(pair=>pair.length===2&&pair.every(Boolean)));
    const s=startWest(ships,id,'container');
    const path=s.west.path,spec=s.own.spec;
    assert.equal(s.coast,index);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,heading=Math.atan2(dx,-dz);
      const steps=Math.ceil(Math.hypot(dx,dz)/10);
      assert.ok(steps>0);
      for(let j=0;j<=steps;j++){
        const p={x:a.x+dx*j/steps,z:a.z+dz*j/steps,heading,spec};
        const depth=soundings(unproject(p),s.epoch,spec.draft).depth;
        if(index.ground(p)||index.outside(p)||!(depth>spec.draft))assert.fail(id+' leg '+i+' at '+j+'/'+steps);
      }
    }
  }
  const sim=startWest(ships,'okayama','ropax','archive',1);
  assert.equal(sim.own.x,project(...okayamaChannel[0]).x);
  assert.deepEqual(bisanPorts.uno.points.at(-1),bisanPorts.takamatsu.points[0]);
  assert.deepEqual(bisanPorts.takamatsu.points.at(-1),bisanPorts.uno.points[0]);
});

test('both estimated anchoring circles work after sailing into Okayama from an existing Seto mode',()=>{
  for(const id of ['bisan','okayama'])for(const p of bisanAnchorages){
    const sim=startWest(ships,id,'ropax');
    Object.assign(sim.own,project(p.lon,p.lat));
    setCruise(sim.own,0);sim.groundSpeed=0;
    const plan=anchoringPlan(sim);
    assert.equal(plan.block,null,p.name);
    assert.ok(plan.radius<p.radius&&p.estimated);
    assert.ok(dropAnchor(sim));
  }
});

test('JCG positions stay offshore and unverified light patterns remain unlit on repeated loads',()=>{
  const {index}=westCoast();
  prepareWesternMarks();prepareWesternMarks();
  assert.deepEqual(mizushimaBuoys.map(m=>m.id),[1,2,3,4,5,7,8]);
  for(const m of mizushimaBuoys){
    const rows=westernMarks.filter(a=>a.name===m.name);
    assert.equal(rows.length,1);
    const [mark]=rows;
    assert.ok(!index.inland(mark.x,mark.z));
    assert.equal(signalAt(mark.light,0,0),m.id===1?'green':null);
    assert.equal(signalAt(mark.light,1.6,0),m.id===1?'green':null);
    assert.equal(signalAt(mark.light,3,0),null);
  }
});

test('directed Bisan traffic reaches its declared port and has clear water throughout',()=>{
  const s=startWest(ships,'bisan','container'),net=network(westernLanes());
  for(const [raw,id,first] of [['JP UNO','uno','ukoEast'],['TAKAMATSU','takamatsu','ukoWest'],
    ['JP MIZ TAMASHIMA','tamashima','mizuw-mizuin'],['JPMIZ','mizushima','mizue-mizuin'],
    ['JPOKP','okayama','ogiw-okayama']]){
    assert.equal(destinationOf(raw,true),id);
    const start=net.edges.find(e=>e.id===first);
    assert.equal(suffix(net,start,id).e.to,id);
  }
  for(const e of net.edges.filter(e=>[e.from,e.to].some(key=>Object.hasOwn(bisanPorts,key)||['mizuin','mizuout'].includes(key)))){
    for(const l of e.legs)for(let d=0;d<l.len;d+=30){
      const p={x:l.a.x+d*l.ux,z:l.a.z+d*l.uz,heading:Math.atan2(l.ux,-l.uz),spec:s.own.spec};
      assert.ok(safeWater(s,p,p),e.id);
    }
  }
});

test('Uko ferry aprons and commercial wharves are separate visual zones',()=>{
  for(const [lon,lat,ferry] of [[133.95,34.4905,true],[134.0518,34.3524,true],
    [133.9788,34.6001,false],[133.7512,34.4877,false],[133.6752,34.4875,false]]){
    assert.equal(nearDocks('west',lon,lat),true);
    assert.equal(nearUkoBerth(lon,lat),ferry);
  }
});
