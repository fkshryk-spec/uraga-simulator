import assert from 'node:assert/strict';
import test from 'node:test';
import {snapshot,restore} from '../src/voyage-log.js';
import {commandSpeed} from '../src/orders.js';
import {mayUnberth,checks} from '../src/unberth.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {demand} from '../src/coastal-berth.js';
import {hullGap} from '../src/hull-gap.js';
import {startDeparture,departureOrder,tugGuidance,tugProgress} from '../src/unberth.js';
function moored(){
 let s=startWest(ships,'chiba','coastal499','archive',127);
 s.driftOff=true;s.traffic=[];s.feed={weather:null};demand(s,1);advanceFrame(s,18);demand(s);advanceFrame(s,44);
 return s;
}

test('Civilian unberthing · checks do not steer the ship, tugs make fast then pull clear and let go',()=>{
  const s=moored(),b=s.own,order=key=>departureOrder(s,key);
  const initial=[b.x,b.z,b.heading];
  assert.ok(startDeparture(s));
  assert.equal(order('direct'),false);
  assert.equal(checks.length,9);
  for(let i=0;i<checks.length;i++){
    assert.equal(s.departure.task,i);
    if(i===6){
      assert.ok(order('call'));
      assert.equal(tugProgress(s).ready,0);
      advanceFrame(s,20);
      assert.equal(tugProgress(s).ready,2);
    }
    assert.ok(order('confirm'));
  }
  assert.deepEqual([b.x,b.z,b.heading],initial);
  assert.ok(order('direct'));
  advanceFrame(s,15);
  assert.equal(s.mooring,null);
  assert.equal(order('letgo'),false);
  assert.ok(order('pull'));
  advanceFrame(s,21);
  assert.ok(s.departure.clear);
  assert.ok(s.tugs.boats.every(t=>t.tension>0));
  assert.ok(order('stop'));
  advanceFrame(s,5);
  assert.ok(order('letgo'));
  assert.equal(s.tugs.boats.length,0);
  assert.ok(!s.ended&&!s.departure);
});
for(const mode of ['bow','stern'])test('Chiba · springing the '+mode+' off uses one fixed post and interlocks the propeller until recovered',()=>{
  const s=moored(),m=s.mooring,b=s.own,order=key=>departureOrder(s,key);
  const g=()=>hullGap(b,m.side,[m.edge]),before=g();
  assert.ok(startDeparture(s,true));
  assert.ok(order(mode));
  advanceFrame(s,7);
  assert.equal(m.work.single.clocks.filter(x=>x>0).length,3);
  advanceFrame(s,6);
  assert.equal(m.work.single.clocks.filter(x=>x>0).length,1);
  assert.equal(s.departure.idx,mode==='bow'?3:0);
  const posts=[...m.work.single.posts];
  advanceFrame(s,3);
  assert.equal(s.departure.theta,0);
  assert.ok(order('ease'));
  advanceFrame(s,65);
  assert.ok(s.departure.stretch>0&&s.departure.tension>0&&s.departure.open);
  assert.ok(g()[mode]-before[mode]>5);
  assert.deepEqual(m.work.single.posts,posts);
  assert.equal(order('slip'),false);
  assert.ok(order('stop'));
  advanceFrame(s,6);
  assert.ok(order('slip'));
  commandSpeed(b,3);
  advanceFrame(s,1);
  assert.equal(b.throttle,0);
  assert.equal(s.departure.phase,'recover');
  advanceFrame(s,4);
  assert.ok(!s.mooring&&!s.ended);
  assert.ok(order('way'));
  advanceFrame(s,24);
  assert.ok(!s.ended&&(mode==='bow'?b.speed>0:b.speed<0));
  advanceFrame(s,126);
  assert.ok(!s.departure&&!s.mooring&&!s.ended);
  assert.ok(g().bow>4&&g().stern>4);
});
test('Departure · environmental load may defeat an aft spring, undo restores lines and controls',()=>{
  const s=moored();
  assert.ok(startDeparture(s,true));assert.ok(departureOrder(s,'bow'));
  advanceFrame(s,14);
  const saved=snapshot(s);
  const b=s.own;
  s.feed.weather={wind:14,from:b.heading*180/Math.PI-90};
  assert.ok(departureOrder(s,'ease'));
  advanceFrame(s,56);
  assert.equal(s.departure.open,false);
  assert.equal(s.departure.windOn,true);
  restore(s,saved);
  assert.equal(s.departure.phase,'spring');
  assert.ok(s.mooring.work.single);
  assert.equal(s.departure.theta,0);
});
test('Departure · no universal tug requirement or naval spring prompts',()=>{
  const s=moored();
  assert.equal(tugGuidance(s).count,0);
  s.own.spec={...s.own.spec,model:'tanker'};
  assert.ok(tugGuidance(s).count>0);
  s.own.spec={...s.own.spec,length:256};
  assert.equal(tugGuidance(s).count,2);
  s.own.spec={...s.own.spec,model:'escort'};
  assert.equal(mayUnberth(s),false);
  assert.equal(startDeparture(s),false);
});


import {validTrafficScene,installScene} from '../src/departure-traffic.js';
import {unproject} from '../src/coordinates.js';
test('Chiba Dezu preset selects only the 499 GT tanker at the eastern quay, without AIS',()=>{
  assert.equal(validTrafficScene('chiba','dezu'),true);
  assert.equal(validTrafficScene('chiba','meeting'),false);
  assert.equal(validTrafficScene('cargo','dezu'),false);
  const s=startWest(ships,'chiba','oil499','archive',127,undefined,12,'dezu');
  const ordinary=startWest(ships,'chiba','oil499','archive',127);
  assert.equal(ordinary.west.route.dezu,false);
  assert.ok(unproject(s.own).lon>140.106&&unproject(ordinary.own).lon<140.10);
  installScene(s,'dezu');
  assert.equal(s.feed.real,false);assert.equal(s.traffic.length,0);
  assert.equal(s.west.arrived,false);
  s.driftOff=true;demand(s,1);advanceFrame(s,18);demand(s);advanceFrame(s,44);
  assert.equal(s.west.arrived,false);
  assert.ok(mayUnberth(s));
  assert.equal(s.mooring.side,1);
  assert.equal(tugGuidance(s).count,1);
});
