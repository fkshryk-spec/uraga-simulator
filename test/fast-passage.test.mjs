import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startWest,passage} from '../src/western.js';
import {courseOf} from '../src/guide-path.js';
import {advanceFrame,setWater} from '../src/simulation.js';
import {engageFast,offshoreInfo,nearestShore} from '../src/passage-ocean.js';
import {unproject} from '../src/coordinates.js';
import ships from '../data/ships.json' with {type:'json'};

const start=(id,part=0)=>startWest(ships,id,'container','archive',part);
const ja=text=>text;
function offshoreCuba(part){
  const s=start('cubaLoop',part),{west:v,own:b}=s;
  assert.equal(engageFast(s,2000),false);
  assert.match(offshoreInfo(s,ja),/沿岸.*2000倍/);
  // Find an actual mid-leg station with ample sea room in this direction.
  for(let i=1;i<v.path.length;i++){
    const a=v.path[i-1],q=v.path[i];
    const p={x:(a.x+q.x)/2,z:(a.z+q.z)/2};
    if(nearestShore(v.geography,p)<22000||Math.hypot(q.x-p.x,q.z-p.z)<3000)continue;
    Object.assign(b,p,{heading:courseOf(p,q)*Math.PI/180});
    v.nav=passage(b,v.path);
    setWater(s,s.epoch,v.water);
    return s;
  }
  assert.fail('Cuba circuit has no offshore section');
}

for(const part of [0,2]){
  test('Cuba '+(part?'counterclockwise':'clockwise')+' · 1000× and 2000× use the same true-bearing pilot and fixed ticks',()=>{
    const run=rate=>{
      const s=offshoreCuba(part),b=s.own;
      assert.ok(engageFast(s,rate));
      assert.ok(offshoreInfo(s,ja).endsWith(rate+'×'));
      assert.ok(Math.abs(b.steady.target-b.heading*180/Math.PI)<.12);
      assert.equal(advanceFrame(s,40/rate,rate),2400);
      assert.equal(s.ended,null);
      assert.ok(s.ocean.fast&&s.west.nav.off<20);
      return [b.x,b.z,b.heading,s.time];
    };
    assert.deepEqual(run(2000),run(1000));
  });
}

test('Cuba · shared first/last waypoint is a destination only on return',()=>{
  const s=offshoreCuba(0),v=s.west;
  v.path=[{x:s.own.x,z:s.own.z},v.path[v.nav.i],{x:s.own.x,z:s.own.z}];
  v.nav=passage(s.own,v.path);
  assert.ok(v.loop&&!v.started&&engageFast(s,2000));
  v.started=true;
  assert.equal(advanceFrame(s,.05,2000),1);
  assert.ok(!s.ocean.fast&&!s.ocean.pilot);
  assert.match(offshoreInfo(s,ja),/終点/);
});

test('Cuba · reef, shoal and port checks work on flat charts without an elevation grid',()=>{
  const s=offshoreCuba(0),v=s.west;
  const {lon,lat}=unproject(s.own);
  const chart={...v.route.chart};
  v.route={...v.route,chart};
  for(const type of ['reef','shoal']){
    chart.hazards=[{type,ring:[[lon+.01,lat],[lon+.02,lat],[lon+.01,lat+.01]]}];
    assert.equal(engageFast(s,2000),false);
    assert.match(offshoreInfo(s,ja),/浅瀬/);
  }
  chart.hazards=[];chart.ports=[{lon,lat}];
  assert.equal(engageFast(s,1000),false);
  assert.match(offshoreInfo(s,ja),/港/);
});

test('2000× requires ocean mode and cancels on traffic or helm override within the current frame',()=>{
  const inshore=start('havana');
  assert.ok(!engageFast(inshore,2000));
  assert.equal(advanceFrame(inshore,.05,2000),3);
  for(const contact of [false,true]){
    const s=start('minamitori',1);
    assert.ok(engageFast(s,2000));
    if(contact)s.traffic.push({...s.own,zone:{limit:false},dx:0,dz:0,speed:0,id:'exercise',active:true,x:s.own.x+4400});
    else s.own.steady=null;
    assert.equal(advanceFrame(s,.1,2000),1);
    assert.ok(!s.ocean.fast&&!s.ocean.pilot);
    assert.match(offshoreInfo(s,ja),contact?/他船/:/解除/);
  }
});
