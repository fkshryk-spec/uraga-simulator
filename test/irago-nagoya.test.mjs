import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,westInfo} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {unproject} from '../src/coordinates.js';
import {integerPath,courseOf} from '../src/guide-path.js';
import {regions} from '../src/world.js';
import {foreignFeatures} from '../src/overseas.js';
import {chartLight,isAid} from '../src/light-chart.js';
import {aidSources} from '../src/aid-sources.js';
import {harbours,harbourFacts} from '../src/harbour-directory.js';
import {inBoundary} from '../src/passage-rules.js';

const start=part=>startWest(ships,'irago','container','archive',part);
function closest(p,points){
  let best=Infinity,port;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],x=b.x-a.x,z=b.z-a.z;
    const k=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z)));
    const d=Math.hypot(p.x-a.x-k*x,p.z-a.z-k*z);
    if(d<best){
      port=z*(p.x-a.x)-x*(p.z-a.z)>0; // Local +z points south.
      best=d;
    }
  }
  return {distance:best,port};
}
test('Irago keeps its original approach and channel starts, with a third start off Nagoya',()=>{
  assert.match(regions.irago.route[0],/名古屋港/);
  assert.equal(regions.irago.starts.length,3);
  for(const [part,index] of [0,4,9].entries()){
    const sim=start(part),v=sim.west;
    assert.equal(sim.own.x,v.path[index].x);
    assert.equal(sim.own.z,v.path[index].z);
    assert.equal(v.speedLimit,part===1?12:null);
    assert.ok(!sim.coast.outside(sim.own)&&!sim.coast.ground(sim.own));
    assert.equal(v.nagoyaChannel,-1);
    if(part===2)assert.match(westInfo(sim,j=>j).cue,/名古屋港/);
  }
});
test('Ise guidance · pass Nos. 4–6 to port in both directions on raw and displayed tracks',()=>{
  const sim=start(0),v=sim.west,marks=foreignFeatures(v.route.chart).marks;
  const leading=marks.filter(m=>/^伊勢湾第[4-6]号/.test(m.name));
  assert.deepEqual(leading.map(m=>m.type),['beacon','buoy','buoy']);
  assert.equal(leading[1].lon,136.7610556);
  assert.equal(leading[2].lat,34.9183333);
  for(const path of [v.path,v.other])for(const track of [path,integerPath(path)]){
    for(const aid of leading)assert.ok(closest(aid,track).port,aid.name);
    for(const aid of marks)assert.ok(closest(aid,track).distance>50,aid.name);
    for(let i=1;i<track.length;i++){
      const a=track[i-1],b=track[i],dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/20);
      const hull={spec:ships.container364,heading:Math.atan2(dx,-dz)};
      for(let k=0;k<=n;k++){
        hull.x=a.x+dx*k/n;hull.z=a.z+dz*k/n;
        assert.ok(!sim.coast.outside(hull)&&!sim.coast.ground(hull),'segment '+i);
      }
    }
  }
});
test('Nagoya · public signal periods, channel boundaries and pier data stay separate from local soundings',()=>{
  const {west:v}=start(2),chart=v.route.chart;
  const features=foreignFeatures(chart);
  assert.equal(features.lines.filter(l=>l.channel).length,2);
  assert.equal(chart.marks.filter(isAid).length,23);
  assert.equal(features.marks.filter(isAid).length,23+chart.survey.filter(isAid).length);
  assert.equal(chart.elevation.lat.length*chart.elevation.lon.length,chart.elevation.h.length);
  assert.ok(chart.elevation.lat[0]>=chart.bounds[3]);
  assert.equal(chart.fairwayDepth,undefined);
  assert.ok(chart.ports.some(p=>p.name==='金城ふ頭'));
  assert.ok(chart.buildings.filter(row=>row[1]>34.98).length>=300);
  const light=name=>features.marks.find(m=>m.name===name);
  assert.equal(chartLight(light('伊勢湾第4号灯標')),'灯質未確認');
  assert.equal(chartLight(light('伊良湖岬灯台')),'Iso W 6s');
  assert.equal(chartLight(light('名古屋港東航路第2号灯標')),'Fl(2) R 6s');
  assert.equal(chartLight(light('名古屋港東航路第3号灯標')),'Fl G 3s');
  assert.equal(chartLight(light('名古屋港北航路第4号灯浮標')),'Fl R 3s');
  for(const m of chart.marks.filter(m=>m.light)){
    const source=aidSources(m);
    assert.ok(source.officialRecord&&source.range&&source.links.length,m.name);
  }
  const facts=harbourFacts(harbours.find(p=>p.id==='nagoya'));
  assert.match(facts.fields.berth[0],/80・81/);
  assert.match(facts.fields.depth[0],/10〜10.5/);
  assert.ok(!facts.fields.draft);
});
test('Irago → Nagoya · container ship reaches Kinjo via East and North channels under the regular helm',t=>{
  // Closed loop in the test only. No position resets, tow assistance or fixed turns.
  const sim=start(0),b=sim.own,v=sim.west,seen=new Set();
  let maxOff=0;
  for(let sec=0;sec<16000&&!sim.ended&&!v.arrived;sec++){
    const {i,off}=v.nav,a=v.path[i-1],q=v.path[i],dx=q.x-a.x,dz=q.z-a.z,len=Math.hypot(dx,dz);
    const f=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(len*len)+550/len));
    b.steady={target:courseOf(b,{x:a.x+dx*f,z:a.z+dz*f}),holding:false};
    if(i>=10)b.throttle=8/b.spec.maxKnots;
    if(v.nagoyaChannel>=0){
      assert.equal(v.speedLimit,null);
      seen.add(v.nagoyaChannel);
    }
    maxOff=Math.max(maxOff,off);
    advanceFrame(sim,.05,20);
  }
  assert.deepEqual([...seen],[0,1]);
  assert.equal(sim.ended,null);
  assert.ok(v.arrived&&maxOff<100);
  assert.ok(inBoundary(unproject(b),v.route.chart.channels[1]));
  assert.match(westInfo(sim,j=>j).status,/北航路/);
  t.diagnostic('Seconds '+Math.round(sim.time)+' / peak cross-track '+maxOff.toFixed(2)+' m');
});
