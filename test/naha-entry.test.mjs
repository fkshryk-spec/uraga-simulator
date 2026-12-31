import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {commandHelm,commandSpeed} from '../src/orders.js';
import {nahaStage,nahaSignals,nahaFlags,nahaPart,yamatoPart,yamatoReefs} from '../src/naha-approach.js';
import {rateGuard} from '../src/passage-rate.js';
import {signalAt} from '../src/mark-signals.js';
import {regions} from '../src/world.js';
import {gameEntry,restoreGame} from '../src/atlas-store.js';
const start=(part=nahaPart)=>startWest(ships,'ryukyu','ferry145','archive',part);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('Naha · the outside option does not mutate the standard northern leg',()=>{
  const north=start(143),s=start(),v=s.west,c=v.route.chart;
  assert.match(regions.ryukyu.starts[nahaPart][0],/唐口/);
  assert.ok(v.route.nahaEntry);
  assert.equal(v.path.length,13);
  assert.equal(c.ports[1].key,'naha');
  assert.ok(dist(s.own,v.path[2])>2400);
  assert.ok(north.west.main.length>200);
  assert.deepEqual(north.west.path,start(143).west.path);
  assert.equal(nahaStage(north),-1);
  assert.equal(nahaStage({}),-1);
  for(let i=1;i<v.path.length;i++){
    const a=v.path[i-1],b=v.path[i],heading=Math.atan2(b.x-a.x,a.z-b.z);
    for(let k=0;k<=100;k++)assert.ok(!s.coast.ground({...s.own,heading,x:a.x+(b.x-a.x)*k/100,z:a.z+(b.z-a.z)*k/100}));
  }
});
test('Naha · published buoy cycles, two simulated inbound stations and all six flag references',()=>{
  const aids=start().west.route.chart.marks;
  assert.equal(aids.filter(m=>m.name.includes('信号所')).length,2);
  assert.equal(aids.filter(m=>m.name.includes('仮想導灯')&&m.light.estimated).length,2);
  for(const [id,tint,cycle] of [[1,'green',6],[4,'red',3],[5,'green',3]]){
    const {light}=aids.find(m=>m.en==='Naha buoy '+id);
    assert.equal(light.period,cycle);
    assert.equal(signalAt(light,0),tint);
    assert.equal(signalAt(light,1),null);
  }
  assert.deepEqual(nahaFlags.map(a=>a[0]),['2N','2T','2S','2U','1Y','1T']);
  assert.deepEqual(nahaSignals.map(x=>x.period),[2,2,3,6]);
  assert.deepEqual(nahaSignals.map(x=>x.intervals.map(i=>i[2][0]).join('')),['w','r','rw','rrrwww']);
});
test('Naha · actual steering and propulsion through Tokuchi and into the wharf approach',()=>{
  const s=start(),b=s.own,path=s.west.path,rad=Math.PI/180,legs=new Set();
  let i=1,nearest=Infinity,restored=false;
  for(let t=0;t<2300&&!s.ended&&!s.west.arrived;t++){
    legs.add(nahaStage(s));
    nearest=Math.min(nearest,dist(b,path[2]));
    if(!restored&&nearest<30){
      const clone=start();
      restoreGame(clone,gameEntry(s,{id:'ryukyu',key:'ferry145',part:nahaPart,weather:'fair',drift:true}));
      assert.ok(dist(clone.own,b)<1&&nahaStage(clone)===1);
      restored=true;
    }
    if(i<path.length-1&&dist(b,path[i])<(i>=7?66:110))i++;
    const p=path[i],end=dist(b,path.at(-1));
    const e=(((Math.atan2(p.x-b.x,b.z-p.z)-b.heading)/rad+540)%360)-180-b.yawRate/rad*4;
    const a=Math.abs(e);
    commandHelm(b,Math.sign(e)*(a>8?35:a>4?20:a>2?10:a>.35?5:0));
    commandSpeed(b,end>1350?6:end>650?5:3);
    advanceFrame(s,1);
  }
  assert.ok(restored);
  assert.deepEqual([...legs],[0,1,2,3]);
  assert.ok(s.west.arrived&&!s.ended);
});


test('Naha · offshore origins do not cap playback, real port and traffic checks remain',()=>{
  for(const part of [nahaPart,yamatoPart]){
    const s=startWest(ships,'ryukyu','coastal499','archive',part);
    assert.equal(rateGuard(s,60).rate,60);
    const q=s.west.route.chart.ports[0];
    s.west.route.chart.ports.push({...q,offshoreStart:false});
    assert.equal(rateGuard(s,60).rate,2);
    s.west.route.chart.ports.pop();
    s.traffic.push({...s.own,active:true});
    assert.equal(rateGuard(s,60).rate,1);
    s.traffic.pop();
    Object.assign(s.own,s.west.path.at(-1));
    assert.ok(rateGuard(s,60).rate<=2);
  }
});

test('倭口 · separate exercise from seaward, north opening, no southern control display',()=>{
  assert.throws(()=>start(yamatoPart),/倭口/);
  for(const ship of ['coastal499','ferry73']){
    const s=startWest(ships,'ryukyu',ship,'archive',yamatoPart);
    const b=s.own,{route,path}=s.west,rad=Math.PI/180;
    assert.equal(route.chart.ports[1].name,'新港ふ頭沖');
    assert.equal(route.chart.marks.filter(m=>m.name.includes('信号所')||m.name.includes('仮想導灯')).length,0);
    assert.ok(dist(b,path[2])>1900&&b.x<path[2].x);
    let i=1,minGate=Infinity,minReef=Infinity;
    const stages=new Set(),reefs=yamatoReefs.map(r=>route.chart.toLocal(r.lon,r.lat));
    for(let t=0;t<2400&&!s.ended&&!s.west.arrived;t++){
      stages.add(nahaStage(s));
      minGate=Math.min(minGate,dist(b,path[2]));
      minReef=Math.min(minReef,...reefs.map(p=>dist(b,p)));
      if(i<path.length-1&&dist(b,path[i])<95)i++;
      const p=path[i],e=((Math.atan2(p.x-b.x,b.z-p.z)-b.heading)/rad+540)%360-180-b.yawRate/rad*4;
      const a=Math.abs(e);
      commandHelm(b,Math.sign(e)*(a>8?35:a>4?20:a>2?10:a>.35?5:0));
      commandSpeed(b,i<5?6:i<9?5:3);
      advanceFrame(s,1);
    }
    assert.ok(!s.ended&&s.west.arrived);
    assert.deepEqual([...stages],[0,1,2,3]);
    assert.ok(minGate<50&&minReef>250);
  }
});

test('倭口 · retain only the reef still listed in supplement 9, p.218',()=>{
  assert.deepEqual(yamatoReefs.map(r=>r.name),['オネベ瀬（概略）']);
  const [r]=yamatoReefs;
  assert.ok(Math.abs(r.lon-127.67166667)<1e-6&&Math.abs(r.lat-26.23166667)<1e-6);
  assert.match(r.source,/105-2021-09.pdf#page=23$/);
});
