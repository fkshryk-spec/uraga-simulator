import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {amendable,applyCalls,callSites} from '../src/amami-calls.js';
import {gameEntry,restoreGame} from '../src/atlas-store.js';
import {startWest} from '../src/western.js';
import {snapshot,restore} from '../src/voyage-log.js';
import {courseOf,integerPath} from '../src/guide-path.js';
import {landingAt,updateLines,releaseLines} from '../src/coastal-berth.js';
import {edgeDistance,nearbyQuays} from '../src/quay-edges.js';
const start=part=>startWest(ships,'ryukyu','ferry145','archive',part);

for(const [i,site] of callSites.entries())test(site.en+' · pilot line, landing face, securing, release and no late changes',()=>{
  const s=start(site.part),v=s.west,b=s.own;
  assert.equal(v.ryukyuLeg,site.stop-1);
  assert.equal(v.route.chart.ports[site.stop].key,site.key);
  assert.ok(Math.abs(b.heading*180/Math.PI-site.bearing)<.1);
  assert.ok(!s.coast.ground(b));assert.equal(amendable(s,i),false);
  const [a,end]=site.berth.map(q=>v.route.chart.toLocal(...q));
  const middle={x:(a.x+end.x)/2,z:(a.z+end.z)/2};
  Object.assign(b,v.path.at(-1));
  const e=nearbyQuays(s,400).find(e=>edgeDistance(middle,e)<1);
  assert.ok(e&&Math.hypot(e.u-e.x,e.v-e.z)>b.spec.length);
  Object.assign(b,{x:middle.x+14*e.nx,z:middle.z+14*e.nz,heading:Math.atan2(e.u-e.x,e.z-e.v),speed:0,throttle:0});
  assert.ok(!s.coast.ground(b));s.groundSpeed=0;s.berthFace=landingAt(s);
  updateLines(s);s.time+=2;updateLines(s);
  assert.equal(s.mooring?.edge.key,e.key);releaseLines(s);assert.ok(!s.mooring);
});

test('simulated weather diversion preserves ship, independent voyage, undo and named save',()=>{
  const s=start(2),before=snapshot(s),v=s.west,b={...s.own};
  assert.ok(amendable(s,0)&&amendable(s,1));
  assert.equal(applyCalls(v,3,v.ryukyuLeg),true);
  assert.deepEqual(s.own,b);assert.equal(start(2).west.route.chart.ports[3].key,'wadomari');
  const saved=gameEntry(s,{id:'ryukyu',key:'ferry145',part:2,weather:'rough',drift:true});
  restore(s,before);assert.equal(s.west.route.chart.ports[3].key,'wadomari');
  const resume=start(2);restoreGame(resume,saved);
  assert.equal(resume.west.callMask,3);
  assert.deepEqual(resume.west.route.chart.ports.slice(3,5).map(p=>p.key),['inobe','chabana']);
  assert.equal(amendable(start(141),0),false);
});
test('all diverted ferry legs · 12 m sampling on raw tracks and integer guides',()=>{
  const s=start(0),v=s.west;
  for(const mask of [1,2,3])for(let leg=2;leg<=4;leg++){
    assert.ok(applyCalls(v,mask,leg));
    for(const path of [v.path,integerPath(v.path)]){
      for(let j=1;j<path.length;j++){
        const p=path[j-1],q=path[j],n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/12);
        const heading=courseOf(p,q)*Math.PI/180;
        for(let k=0;k<=n;k++){
          const b={spec:s.own.spec,heading,x:p.x+(q.x-p.x)*k/n,z:p.z+(q.z-p.z)*k/n};
          assert.ok(!s.coast.ground(b)&&!s.coast.outside(b),[mask,leg,j,k].join('/'));
        }
      }
    }
  }
});
