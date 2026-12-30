import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workFrames,workType,workSpec,workLabel} from '../src/work-models.js';
import {prepareHull,watchModel} from '../src/watch-vessels.js';
import {trafficAppearance} from '../src/vessel-kind.js';
import {startWest,westInfo} from '../src/western.js';
import ships from '../data/ships.json' with {type:'json'};
import {validTrafficScene,installScene,sceneTrafficLabel} from '../src/departure-traffic.js';
import {constructionTraffic,hopperCloses,moveHopper,worksSites} from '../src/harbour-works.js';
import {planTraffic} from '../src/giveway.js';
import {safeWater} from '../src/traffic-water.js';
import {aisRecords} from '../src/ais-panel.js';
import {shipReport} from '../src/observer-ais.js';
import {readTraffic,tick,touch} from '../src/simulation.js';
import {KNOT} from '../src/dynamics.js';
const ja=a=>a,en=(_,a)=>a;
function fixture(){
  const s=startWest(ships,'chiba','coastal499','archive',127);
  installScene(s,'works');
  return s;
}
test('All ten identified workboat types in the world viewer and the local traffic renderer',()=>{
  const keys=Object.keys(workFrames).filter(k=>k!=='worksGuard');
  assert.equal(keys.length,10);
  for(const key of keys){
    for(const tr of [ja,en]){
      const p={type:99,subtype:workLabel(key,tr),length:62,beam:14};
      const spec=workSpec(p,'utility');
      assert.equal(spec?.workKey,key,p.subtype);
      assert.equal(spec.length,62);
      assert.equal(spec.beam,14);
      assert.equal(trafficAppearance({spec},100),key);
      const kind=prepareHull(p).kind;
      assert.equal(watchModel(kind,62),key);
      assert.equal(watchModel(kind,62,false),'traffic-generic');
    }
    assert.equal(ships[key],undefined);
  }
});
test('Generic AIS code 33 neither claims a machine nor creates a safety perimeter',()=>{
  assert.equal(workType({type:33}),'underwaterWork');
  assert.equal(prepareHull({type:33,observed:true}).kindEstimated,true);
  assert.equal(workType({type:35,subtype:'Dipper dredger'}),undefined);
  assert.equal(workType({type:70,name:'GRAB DREDGER'}),undefined);
  const s=fixture();
  const p={kind:'vessel',type:33,length:98,beam:20,cog:45,sog:4.5,heading:44};
  const [v]=readTraffic({features:[{id:'sample',properties:p,geometry:{type:'Point',coordinates:[140.085,35.592]}}]},ships,s.own);
  assert.equal(v.spec.workKey,'underwaterWork');
  assert.equal(v.spec.appearanceEstimate,true);
  assert.equal(v.spec.length,98);
  assert.equal(v.heading,Math.PI/4);
  assert.equal(v.speed,4.5*KNOT);
  assert.equal(v.workSite,undefined);
  assert.equal(v.workDistance,undefined);
  assert.equal(v.restricted,false);
});
test('World AIS ingestion accepts a dated sample but does not bypass service filters',()=>{
  const now=Date.UTC(2026,11,30);
  const p={kind:'vessel',type:33,source:'udp',seen:new Date(now).toISOString()};
  const f={type:'Feature',geometry:{type:'Point',coordinates:[140.085,35.594]},id:123456,properties:p};
  const report=()=>shipReport(f,[[34,139,36,141]],now);
  assert.equal(prepareHull(report()).kind,'underwaterWork');
  p.ship_type_name='TSHD';
  assert.equal(prepareHull(report()).kind,'trailingDredger');
  p.isMilitary=true;
  assert.equal(report(),undefined);
});
test('Only the optional Chiba training basin starts marked zones, three guards and the works traffic',()=>{
  assert.equal(validTrafficScene('chiba','works'),true);
  assert.equal(validTrafficScene('cargo','works'),false);
  assert.equal(constructionTraffic(startWest(ships,'chiba','coastal499')).length,0);
  const s=fixture();
  assert.equal(s.traffic.length,14);
  assert.equal(s.traffic.filter(x=>x.spec.workKey==='worksGuard').length,3);
  assert.equal(s.feed.real,false);
  assert.equal(new Set(s.traffic.map(t=>t.spec.workKey)).size,11);
  for(const t of s.traffic){
    assert.ok(safeWater(s,t,t,2));
    assert.ok(!s.traffic.some(o=>t!==o&&touch(t,o)));
    assert.match(sceneTrafficLabel(t,en),/ [1234]$/);
  }
  assert.ok(aisRecords(s,true).every(a=>!/[ぁ-ヿ一-鿿]/.test(a.name)));
  assert.match(westInfo(s,ja).status,/模擬/);
  assert.equal(westInfo(s,ja).warn,false);
  Object.assign(s.own,worksSites[0]);
  assert.match(westInfo(s,en).cue,/Inside/);
  assert.equal(westInfo(s,ja).warn,true);
});
test('Hopper goes around the full run without crossing a fixed worksite or tripping on a return tangent',()=>{
  const s=fixture(),t=s.traffic.at(-1);
  assert.equal(t.speed,2.5*KNOT);
  const ahead={...t,spec:s.own.spec,x:t.x+120};
  assert.equal(hopperCloses(t,ahead),true);
  let loops=0;
  for(let i=0;i<2110;i++){
    planTraffic(s,1,0);
    assert.equal(t.giveWayFactor,1);
    const prev=t.workDistance;moveHopper(t,1);
    if(t.workDistance<prev)loops++;
    assert.ok(safeWater(s,t,t,2));
    assert.ok(!s.traffic.some(o=>t!==o&&touch(t,o)));
  }
  assert.equal(loops,1);
});
test('Game ticks move the dredger at 2.5 kt while the guard boat stays on station',()=>{
  const s=fixture(),t=s.traffic.at(-1),guard=s.traffic[3];
  const x=t.x,z=guard.z;
  s.driftOff=true;
  for(let i=0;i<3000;i++)tick(s);
  assert.ok(!s.ended);
  assert.ok(Math.abs(t.x-x-s.time*2.5*KNOT)<1e-5);
  assert.equal(guard.z,z);
});
