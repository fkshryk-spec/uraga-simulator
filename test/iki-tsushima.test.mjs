import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,departGonoura} from '../src/western.js';
import {ikiEpoch} from '../src/offshore.js';
import {ikiPorts,ikiAids} from '../src/iki-ports.js';
import {nearestShore,setPilot,engageFast,offshoreInfo} from '../src/passage-ocean.js';
import {advanceFrame} from '../src/simulation.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {atGoal,channelCourse} from '../src/passage.js';
import {integerPath} from '../src/guide-path.js';
import {chartArea} from '../src/navigation-chart.js';
import {routePacks} from '../src/area-loader.js';
import {unproject} from '../src/coordinates.js';

const mode='ikiTsushima';
const start=(part=0,epoch)=>startWest(ships,mode,undefined,'archive',part,epoch);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
test('Iki night freight · release the offshore pilot before the port turns on both approaches',()=>{
  for(const part of [1,2]){
    const s=start(part);
    setPilot(s,true);
    assert.equal(s.ocean.pilot,true);
    for(let i=0;i<750&&s.ocean.pilot;i++)advanceFrame(s,.05,20);
    assert.equal(s.ocean.pilot,false);
    assert.ok(!s.ended&&!s.own.steady&&!s.coast.ground(s.own));
    assert.ok(Math.abs(distance(s.own,s.west.path.at(-1))-550)<4);
    assert.match(offshoreInfo(s,ja=>ja),/手動/);
    assert.equal(engageFast(s),false);
    setPilot(s,true);
    assert.equal(s.ocean.pilot,false);
  }
});
test('Iki night freight · three editable JST presets, dedicated coast and Izuhara approach',()=>{
  assert.deepEqual(routePacks(mode),[mode]);
  const stamps=['2027-01-02T23:30','2027-01-03T02:00','2027-01-03T05:00'];
  for(const part of [0,1,2]){
    const s=start(part),chart=s.west.route.chart;
    assert.equal(s.own.spec,ships.cargoFerry121);
    assert.equal(s.epoch,Date.parse(stamps[part]+':00+09:00'));
    assert.equal(s.epoch,ikiEpoch(part));
    assert.equal(chartArea(s),'tsushimarun');
    assert.equal(chart.marks,ikiAids);
    assert.ok(distance(s.own,s.west.main[chart.starts[part]])<.01);
    assert.equal(!!s.west.toIzuhara,part===2);
    assert.ok(!s.coast.ground(s.own)&&!s.coast.outside(s.own));
    assert.ok(Number.isInteger(channelCourse(s).current));
    const {x,z}=s.own;
    advanceFrame(s,60);
    assert.ok(!s.ended&&!atGoal(s));
    assert.ok(distance({x,z},s.own)>80);
  }
  const custom=Date.parse('2028-01-05T15:40:00+09:00');
  assert.equal(start(2,custom).epoch,custom);
});
test('Iki night freight · both legs and the displayed integer guide clear land over the whole 121 m footprint',()=>{
  const s=start(),spec=ships.cargoFerry121;
  const tracks=[s.west.main,integerPath(s.west.path),integerPath(start(2).west.path)];
  for(const path of tracks)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(distance(a,b)/10);
    const heading=Math.atan2(b.x-a.x,a.z-b.z);
    for(let j=0;j<=n;j++){
      const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,heading,spec};
      if(s.coast.outside(p)||s.coast.ground(p))assert.fail(JSON.stringify([i,j,unproject(p)]));
    }
  }
  for(const [index,key] of [[0,'hakata'],[s.west.route.chart.stopover,'gonoura'],[-1,'izuhara']]){
    const v=s.west,{a,b}=ikiPorts[key],point=v.main.at(index);
    const p=v.geography.toLocal(...a),q=v.geography.toLocal(...b);
    const heading=Math.atan2(q.x-p.x,p.z-q.z);
    const side=(p.x-point.x)*Math.cos(heading)+(p.z-point.z)*Math.sin(heading);
    assert.ok(side>=20&&side<=75,key);
    assert.ok(nearestShore(v.geography,point)>15);
    assert.ok(!s.coast.ground({...point,spec,heading}),key);
  }
});
test('Gonoura · a cast-off switches guides without teleporting, replay recovers the inbound leg',()=>{
  const s=start(1),v=s.west;
  const p=v.main[v.route.chart.stopover];
  Object.assign(s.own,p);
  v.water(s.epoch,p.x,p.z);
  const inbound=snapshot(s);
  assert.equal(v.path.at(-1),p);
  assert.equal(atGoal(s),false);
  assert.equal(departGonoura(s),true);
  assert.equal(v.path[0],p);
  assert.equal(v.path.at(-1),v.main.at(-1));
  assert.equal(distance(p,s.own),0);
  assert.equal(s.time,0);
  assert.equal(departGonoura(s),false);
  restore(s,inbound);
  assert.equal(s.west.path.at(-1),p);
  const outer=s.west.main[s.west.route.chart.stopover+3];
  Object.assign(s.own,outer);
  s.west.water(s.epoch,outer.x,outer.z);
  assert.equal(s.west.path.at(-1),s.west.main.at(-1));
  const old=startWest(ships,'tsushimaRun','container');
  assert.equal(departGonoura(old),false);
  assert.ok(old.west.route.chart.ports.some(p=>p.en==='Hitakatsu'));
});

test('Hakata · the widest selectable hull clears the quay without moving the cargo departure',()=>{
  const a=startWest(ships,'ikiTsushima','usCarrier'),b=startWest(ships,'ikiTsushima','cargoFerry121');
  assert.equal(a.coast.ground(a.own),false);
  assert.deepEqual(a.west.main[0],b.west.main[0]);
  assert.ok(distance(a.own,b.own)>13);
  assert.equal(distance(b.own,b.west.main[0]),0);
});
