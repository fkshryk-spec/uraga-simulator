import test from 'node:test';
import assert from 'node:assert/strict';
import {aisRecords} from '../src/ais-panel.js';
import {formatCPA} from '../src/cpa.js';
import {project} from '../src/coordinates.js';
import {setDistancePreference} from '../src/distance.js';
import {renderFeeds} from '../src/feeds.js';
import {westInfo} from '../src/western.js';

const en=(_,english)=>english;
const cases=[
  // unit, 1 NM, 100 m, 2 NM
  ['nm','1.00 NM','100 m','2.00 NM'],
  ['m','1,852 m','100 m','3,704 m'],
  ['yd','2,025 yd','109 yd','4,051 yd']
];
test.afterEach(()=>setDistancePreference('auto'));

test('changing units preserves contact order, raw geometry, CPA and TCPA',()=>{
  const sim={own:{x:0,z:0,dx:0,dz:0},feed:{},traffic:[
    {id:'inactive',active:false},
    {id:'far',active:true,x:1852,z:0,dx:0,dz:1,speed:1,giveWayRule:'crossing',giveWayTo:'near',
      closestApproach:{range:3704,distance:100,seconds:75}},
    {id:'near',active:true,x:0,z:100,dx:0,dz:-1,speed:1}
  ]};
  for(const [unit,nm,close,two] of cases){
    setDistancePreference(unit);
    const records=aisRecords(sim,true);
    assert.deepEqual(records.map(r=>[r.id,r.range,r.rangeText]),[
      ['near',100,close],['far',1852,nm],['inactive',Infinity,'—']
    ]);
    const {motion,prediction}=records[1];
    assert.deepEqual([motion.range,motion.cpa,motion.tcpa],[two,close,'1m 15s']);
    assert.equal(formatCPA(prediction).cpa,nm);
    assert.equal(records[0].prediction.seconds,100);
  }
});

test('berth range, next waypoint and off-track advice use the current units on redraw',()=>{
  const berth={lon:140.72,lat:40.83,name:'岸壁',en:'Quay'},own=project(berth.lon,berth.lat);
  const sim={own:{...own,x:own.x+100},mode:'aomori',west:{
    route:{chart:{berth}},nav:{bearing:90,distance:1852,i:1,off:3704},path:[{},{}]
  }};
  for(const [unit,nm,close,two] of cases){
    setDistancePreference(unit);
    const info=westInfo(sim,en);
    assert.ok(info.distance.endsWith(nm));
    assert.ok(info.cue.includes('Berth guide '+close));
    assert.ok(info.warn&&info.cue.endsWith('Off track '+two));
  }
});

test('visibility and its source change units while wave height stays in metres',t=>{
  const ui={aisStatus:{classList:{toggle(){}}},weatherStatus:{},currentStatus:{},seaState:{}};
  globalThis.document={getElementById:id=>ui[id]};
  t.after(()=>delete globalThis.document);
  const weather={time:0,lat:35,lon:139,wind:2,wave:1.2,code:0,visibility:1852};
  const sim={epoch:0,time:0,traffic:[],feed:{weather}};
  for(const [unit,nm] of cases){
    setDistancePreference(unit);
    renderFeeds(sim,()=>{},en,0,false);
    assert.ok(ui.seaState.textContent.startsWith('Vis '+nm));
    assert.ok(ui.seaState.textContent.endsWith('Wave 1.2 m'));
    assert.ok(ui.weatherStatus.title.endsWith('Visibility '+nm));
  }
});
