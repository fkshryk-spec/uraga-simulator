import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {applyPilotBoarding,pilotBoarding} from '../src/pilot-boarding.js';
import {startSim,makeCoast,advanceFrame,dist} from '../src/simulation.js';
import {channelCourse} from '../src/passage.js';
import {startWest,itineraries} from '../src/western.js';
import {project,unproject} from '../src/coordinates.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {foreignAudit} from '../src/foreign-audit.js';

const tokyo=makeCoast(coast);
const uraga=id=>startSim(ships,{features:[]},tokyo,id);
test('商船の浦賀水道北航は公表位置から南口へ進入し、再開時に座標を書き戻さない',()=>{
  const sim=uraga('cargo');
  const before={...sim.own};
  const s=applyPilotBoarding(sim);
  assert.equal(s.lat,35+10.5/60);
  assert.equal(s.lon,139+46.7/60);
  assert.deepEqual(sim.trail,[project(s.lon,s.lat)]);
  assert.ok(sim.trip.pilotApproach);
  assert.ok(sim.trip.position.east);
  assert.ok(Math.abs(channelCourse(sim).current-3)<.2);
  for(const p of ['speed','throttle','shaft','thrust','helm','rudder'])assert.equal(sim.own[p],before[p]);
  advanceFrame(sim,760,1);
  assert.equal(sim.ended,null);
  assert.equal(sim.trip.pilotApproach,false);
  assert.equal(sim.zone.id,'uraga');
  assert.ok(sim.zone.north);
  const save=snapshot(sim),p=unproject(sim.own);
  advanceFrame(sim,3,1);
  restore(sim,save);
  assert.equal(applyPilotBoarding(sim),null);
  assert.deepEqual(unproject(sim.own),p);
  assert.deepEqual(sim.pilotStation,s);
});

test('国内19コースの乗船地点から既存経路の合流まで、商船の船体が陸地・防波堤を避け、共通地図を変えない',()=>{
  const modes=['bayTokyo','bayYokosuka','bayFunabashi','bayKisarazu','bayKurihama','chiba','kawasaki','yokohama',
    'irago','kiiOsaka','akashi','akashiKure','kanmon','kanmonEast','niigata','maizuru','maizuruEast','sendai','hakodate'];
  for(const id of modes){
    const key=id.startsWith('kanmon')?'tanker':'container';
    const sim=startWest(ships,id,key);
    const original=structuredClone(itineraries[id].points),s=applyPilotBoarding(sim);
    assert.ok(s,id);
    assert.match(s.url,/^https:\/\/www(?:1)?\.(?:ispa|tokyobay-pilot|pilot|kaiho\.mlit|pref\.osaka)\./);
    assert.equal(!!s.estimated,id==='sendai');
    const {west:{path},own:{heading,spec}}=sim;
    const [a,b]=path;
    assert.deepEqual(a,project(s.lon,s.lat));
    assert.deepEqual(sim.trail,[a]);
    assert.ok(sim.west.nav.i===1,id);
    for(let j=0,n=Math.ceil(dist(a,b)/10);j<=n;j++){
      const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,heading,spec};
      assert.ok(!sim.coast.outside(p)&&!sim.coast.ground(p),id);
    }
    advanceFrame(sim,1,1);
    assert.equal(sim.ended,null,id);
    assert.deepEqual(itineraries[id].points,original);
  }
});
test('未確認、出港、途中開始、専用モード、非商船は乗船地点の移動・H旗を行わない',()=>{
  for(const sim of [startWest(ships,'aomori','container'),startWest(ships,'oarai','container'),
    startWest(ships,'kurushima','container'),startWest(ships,'hakodate','escort'),
    uraga('inbound'),uraga('cargo-inbound'),uraga('cargo-south'),uraga('north'),uraga('kurofune'),uraga('tugPractice')]){
    const p=unproject(sim.own);
    assert.equal(applyPilotBoarding(sim,0,pilotBoarding('cargo')),null);
    assert.deepEqual(unproject(sim.own),p);
    assert.equal(sim.pilotStation,undefined);
  }
  for(const part of [1,2,16]){
    const sim=startWest(ships,'hakodate','ferry144','archive',part);
    const p=unproject(sim.own);
    assert.equal(applyPilotBoarding(sim,part),null);
    assert.deepEqual(unproject(sim.own),p);
  }
});
test('伊良湖は喫水ごとに乗船区域を選択し、関門は東西の入口を区別する',()=>{
  const east=applyPilotBoarding(startWest(ships,'irago','container'));
  const deep=applyPilotBoarding(startWest(ships,'irago','container364'));
  assert.ok(east.lon>137&&deep.lon<137);
  assert.equal(applyPilotBoarding(startWest(ships,'kanmon','tanker')).lat,33+56.6/60);
  assert.equal(applyPilotBoarding(startWest(ships,'kanmonEast','tanker'),0,pilotBoarding('kanmon')).lat,34+.3/60);
});
test('海外の船型別乗船地点は該当する範囲内の位置のみを採用し、範囲外の座標は丸めない',()=>{
  const pos=foreignAudit.cairns.boarding;
  const normal=startWest(ships,'cairns','ropax'),large=startWest(ships,'cairns','container');
  assert.equal(applyPilotBoarding(normal,0,pos).label,'Bravo');
  const before=unproject(large.own);
  assert.equal(applyPilotBoarding(large,0,pos),null);
  assert.deepEqual(unproject(large.own),before);
  assert.equal(large.pilotStation,undefined);
  for(const [id,key,label] of [['sydney','container','Port Botany'],['darwin','ferry144','IPBG'],['fremantle','ropax','IPBG']]){
    const sim=startWest(ships,id,key);
    const station=applyPilotBoarding(sim,0,foreignAudit[id].boarding);
    assert.equal(station?.label,label);
    advanceFrame(sim,1,1);
    assert.equal(sim.ended,null);
  }
  for(const id of ['darwin','fremantle','melbourne','incheon','klang','ulsan']){
    const sim=startWest(ships,id,'container');
    assert.equal(applyPilotBoarding(sim,0,foreignAudit[id].boarding),null,id);
    assert.equal(sim.pilotStation,undefined);
  }
  assert.equal(applyPilotBoarding(startWest(ships,'cairns','ropax'),0,{...pos,verified:false}),null);
});
