import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {fixedEpoch} from '../src/coordinates.js';
import {startWest} from '../src/western.js';
import {fallbackTraffic,applyCapture} from '../src/feeds.js';
import {aisRecords} from '../src/ais-panel.js';
import {setoFairways} from '../src/seto-fairways.js';
import {inside} from '../src/bisan-geometry.js';
import {safeWater} from '../src/traffic-water.js';
import {planTraffic,signalTraffic} from '../src/giveway.js';
import {updateSchedule} from '../src/scheduled.js';
import {vesselLighting} from '../src/vessel-signals.js';
import {tick} from '../src/simulation.js';

function exercise(mode,part=0){
  const s=startWest(ships,mode,'container','archive',part);
  fallbackTraffic(s,s.traffic);
  return s;
}
const fishing=s=>s.traffic.filter(t=>t.fishingRun);
const ring=t=>setoFairways().routes.find(r=>r.id===t.fishingRun.fairway).rings[0];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('Akashi and all six Bisan lanes have sparse departure exercises with room to pass',()=>{
  const s=exercise('akashiKure'),boats=fishing(s);
  const expected=['akashi','bisanEast','bisanNorth','bisanSouth','ukoEast','ukoWest','mizushima'];
  assert.deepEqual(new Set(boats.map(t=>t.fishingRun.fairway)),new Set(expected));
  for(const t of boats){
    assert.ok(t.active&&inside(t,ring(t)),t.id);
    assert.ok(dist(t,s.own)>=1000,t.id);
    assert.ok(boats.every(o=>t===o||dist(t,o)>1500),t.id);
    assert.ok(s.traffic.every(o=>t===o||!o.active||dist(t,o)>=280),t.id);
    assert.equal(t.spec.model,'fishing');
    assert.ok(t.spec.length<20);
    const l=vesselLighting(t);
    assert.equal(l.shapes,'H');
    assert.equal(l.special,t.speed?'GW':'RW');
    assert.equal(l.running,!!t.speed);
    assert.ok(t.speed<1.6);
    const [a,b]=t.line;
    for(let i=0;i<=100;i++){
      assert.ok(safeWater(s,t,{x:a.x+(b.x-a.x)*i/100,z:a.z+(b.z-a.z)*i/100},2),t.id);
    }
  }
  assert.equal(fishing(exercise('kurushima')).length,0);
});

test('the tow crosses both lane edges, stops to haul and turns back without jumping',()=>{
  for(const mode of ['akashi','bisan']){
    const s=exercise(mode),boats=fishing(s);
    const moored=boats.find(t=>!t.speed),fixed={...moored};
    const t=boats.find(t=>t.line.every(p=>!inside(p,ring(t))));
    assert.ok(t);
    let reversed=false,stopped=false,insideAgain=false;
    for(let i=0;i<2400;i++){
      const prev={...t};
      updateSchedule(t,1);
      updateSchedule(moored,1);
      assert.ok(dist(prev,t)<1.6&&dist(moored,fixed)===0);
      if(!t.speed){
        stopped=true;
        assert.equal(vesselLighting(t).running,false);
        assert.equal(vesselLighting(t).special,'GW');
      }
      if(t.dir<0)reversed=true;
      if(reversed&&inside(t,ring(t)))insideAgain=true;
    }
    assert.ok(stopped&&reversed&&insideAgain);
  }
});

test('an AIS fix takes precedence, and mock fishing is never counted as a report or a ferry',()=>{
  const s=exercise('akashi',1);
  const feature={type:'Feature',id:1,geometry:{type:'Point',coordinates:[135.04008,34.60945]},
    properties:{kind:'vessel',source:'AISHub',seen:new Date(fixedEpoch).toISOString()}};
  applyCapture(s,{fetched:fixedEpoch,snapshot:{type:'FeatureCollection',features:[feature]}});
  assert.equal(s.feed.received,1);
  assert.equal(s.feed.placed,1);
  assert.equal(fishing(s).length,2);
  assert.ok(!s.traffic.some(t=>t.id==='sim-fish-A1'));
  const simRows=aisRecords(s).filter(r=>r.ship?.fishingRun);
  assert.equal(simRows.length,2);
  assert.ok(simRows.every(r=>r.label==='模擬操業'&&r.type==='漁船'&&!r.feature));
  const occupied=fishing(s)[0];
  Object.assign(s.own,{x:occupied.x,z:occupied.z});
  fallbackTraffic(s,s.traffic);
  assert.ok(fishing(s).every(t=>t.id!==occupied.id&&dist(t,s.own)>=1000));
});

test('approach warning and delayed whistle reach the fishing boat, without new contacts underway',()=>{
  for(const mode of ['akashi','bisan']){
    const s=exercise(mode,mode==='akashi'?1:0);
    const ids=fishing(s).map(t=>t.id);
    for(let i=0;i<60*105;i++)tick(s);
    const target=fishing(s)[0];
    assert.equal(s.contactAlert?.id,target.id);
    assert.deepEqual(fishing(s).map(t=>t.id),ids);
    const {fishing:heard}=signalTraffic(s,0);
    assert.ok(heard>=1&&target.hornArrivalMs>0);
    planTraffic(s,1,0);
    assert.equal(target.watchOwnUntil,undefined);
    planTraffic(s,1,target.hornArrivalMs+1);
    assert.ok(target.watchOwnUntil>s.time);
    assert.equal(target.speed,0);
  }
});
