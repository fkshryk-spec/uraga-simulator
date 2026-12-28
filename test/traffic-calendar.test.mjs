import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {startSim,makeCoast,readTraffic} from '../src/simulation.js';
import {startWest} from '../src/western.js';
import simulated,{westernFleet} from '../src/training-traffic.js';
import {addFishing} from '../src/seto-fishing.js';
import {prepareVoyages} from '../src/voyage.js';
import {applyTraining} from '../src/feeds.js';
import {hasCalendarTraffic,scheduleTraffic} from '../src/traffic-calendar.js';

const jst=(day,time)=>Date.parse('2026-'+day+'T'+time+':00+09:00');
const merchant=t=>['cargo','tanker'].includes(t.spec.model);
const large=t=>merchant(t)&&t.spec.length>=150;
const small=t=>!t.fishingRun&&['fishing','pleasure'].includes(t.spec.model);
const count=(ships,fn)=>ships.filter(fn).length;
const friday='07-03',saturday='07-04';
const coastIndex=makeCoast(coast);

function sailing(mode,day,time){
  const epoch=jst(day,time);
  const s=mode==='cargo'?startSim(ships,simulated,coastIndex,mode):
    startWest(ships,mode,'container','archive',0,epoch);
  s.epoch=epoch;
  if(s.west){
    s.traffic=s.traffic.filter(t=>!t.fishingRun);
    const slots=westernFleet(s,s.traffic);
    s.traffic.push(...readTraffic({features:[],exerciseFleet:()=>slots},{},s.own));
    addFishing(s);
  }
  const before=new Map(s.traffic.map(t=>[t.id,t]));
  scheduleTraffic(s,epoch);
  assert.ok(s.traffic.length<=before.size);
  assert.equal(new Set(s.traffic.map(t=>t.id)).size,s.traffic.length);
  for(const t of before.values())if(t.fishingRun||t.line||!t.exercise)assert.ok(s.traffic.includes(t));
  prepareVoyages(s);
  for(const t of s.traffic){
    const origin=before.get(t.id);
    assert.deepEqual([t.x,t.z,t.heading],[origin.x,origin.z,origin.heading]);
    if(small(t)){
      assert.ok(t.speed>0&&t.voyage?.path.length>0);
      assert.ok(!t.observed&&!t.track&&!t.throughCandidate&&t.navStatus!==7);
      for(const b of s.traffic)if(b.fishingRun){
        const dz=Math.max(0,Math.abs(t.z-b.z)-(b.gear?.length??0)/2);
        assert.ok(Math.hypot(t.x-b.x,dz)>=650);
      }
    }
  }
  return s.traffic;
}

test('JST weekday peaks retain more large northbound and southbound Uraga contacts in turn',()=>{
  const am=sailing('cargo',friday,'05:30'),pm=sailing('cargo',friday,'17:30');
  const north=t=>large(t)&&t.dz<0,south=t=>large(t)&&t.dz>0;
  assert.ok(count(am,north)>count(am,south)&&count(pm,south)>count(pm,north));
  assert.ok(count(am,north)>count(sailing('cargo',saturday,'05:30'),north));
  assert.ok(count(pm,south)>count(sailing('cargo',saturday,'17:30'),south));
});

test('Akashi intensity follows existing directed lanes east in the morning and west later',()=>{
  const am=sailing('akashi',friday,'05:30'),pm=sailing('akashi',friday,'15:30');
  const east=t=>t.voyage?.edges[0].id==='harimae-akashie';
  const west=t=>t.voyage?.edges[0].id==='akashiw-harimaw';
  assert.ok(count(am,east)>count(pm,east));
  assert.ok(count(pm,west)>count(am,west));
});

test('Bisan weekday morning and evening favour merchants, summer weekends favour leisure and angling boats',()=>{
  for(const time of ['05:30','17:30']){
    const work=sailing('bisan',friday,time),rest=sailing('bisan',saturday,time);
    assert.ok(count(work,merchant)>count(rest,merchant));
    assert.ok(count(work,large)>count(rest,large));
  }
  const weekend=sailing('bisan',saturday,'13:00');
  assert.ok(weekend.some(t=>t.spec.model==='pleasure'));
  assert.ok(weekend.some(t=>small(t)&&t.spec.model==='fishing'&&t.name.startsWith('遊漁船')));
  assert.ok(!sailing('bisan',friday,'13:00').some(small));
  assert.ok(!sailing('bisan',saturday,'16:00').some(small));
  assert.deepEqual(weekend.map(t=>t.name),sailing('bisan',saturday,'13:00').map(t=>t.name));
});

test('morning fishing follows twilight, winter and deep night thin the fallback roster',()=>{
  const beforeDawn=sailing('bisan','12-25','05:30'),late=sailing('bisan','12-25','08:00');
  assert.ok(!beforeDawn.some(small)&&late.some(t=>small(t)&&t.spec.model==='fishing'));
  assert.ok(sailing('bisan',friday,'05:30').some(small));
  const winter=sailing('bisan','12-25','13:00');
  assert.ok(sailing('bisan',friday,'13:00').length>winter.length);
  assert.ok(sailing('bisan','12-25','00:30').length<winter.length);
});

test('a selected Bisan date is applied at departure with no AIS fixes or extra contacts',()=>{
  const s=startWest(ships,'bisan','container'),epoch=jst(saturday,'12:00');
  const reserve=s.traffic;
  applyTraining(s,{epoch},reserve);
  assert.equal(s.epoch,epoch);
  assert.ok(s.feed.simulated&&!s.feed.real);
  assert.equal(s.feed.received,0);
  assert.deepEqual(s.traffic.map(t=>t.name),sailing('bisan',saturday,'12:00').map(t=>t.name));
  assert.ok(s.traffic.some(t=>t.spec.model==='pleasure'));
  assert.ok(s.traffic.every(t=>Math.hypot(t.x-s.own.x,t.z-s.own.z)>914.4));
});

test('only generated exercise slots change, never AIS, alerts, overseas or scripted exercises',()=>{
  for(const mode of ['cargo','cape290','ferry144-south','bisan','akashi','takamatsu'])assert.ok(hasCalendarTraffic(mode));
  for(const mode of ['havana','encounter','anchorPractice','suez','vhfFerry'])assert.ok(!hasCalendarTraffic(mode));
  const s=startSim(ships,simulated,coastIndex,'cargo');
  const reserve=s.traffic;
  const [target,fix]=reserve;
  s.contactAlert={id:target.id};
  fix.observed=true;
  const expected=[target.name,fix.name];
  for(const time of ['00:00','05:30','13:00','17:00']){
    s.traffic=reserve;
    scheduleTraffic(s,jst(saturday,time));
    assert.ok(s.traffic.includes(target)&&s.traffic.includes(fix));
    assert.deepEqual([target.name,fix.name],expected);
  }
  s.mode='encounter';s.traffic=reserve;
  scheduleTraffic(s,jst(saturday,'00:00'));
  assert.equal(s.traffic,reserve);
});
