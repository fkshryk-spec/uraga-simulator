import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {nzPorts} from '../src/new-zealand.js';
import {regions} from '../src/world.js';
import {itineraries,startWest} from '../src/western.js';
import {routePacks} from '../src/area-loader.js';
import {atlasCatalogue,detailsFor,fits,fold} from '../src/atlas-index.js';
import {portStart} from '../src/ports.js';
import {atGoal} from '../src/passage.js';
import {entryEstimate} from '../src/harbour-space.js';
import {project,unproject} from '../src/coordinates.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {advanceFrame,dist,tick} from '../src/simulation.js';

const items=atlasCatalogue();
const cases={auckland:['ropax',12.5,174+50.5/60],wellington:['ropax',11,174+49.43/60],
  lyttelton:['container',13.3,172+51.22/60],tauranga:['container',14.5,176+12.62/60]};

test('Four NZ harbour starts have disjoint charts, source links, and three localised choices',()=>{
  assert.deepEqual(nzPorts.map(p=>p[0]).sort(),Object.keys(cases).sort());
  for(const [id] of nzPorts){
    const p=items.find(p=>p.id===id),chart=itineraries[id].chart;
    assert.equal(p.z,'oc');
    assert.ok(p.hasStandard&&p.search.includes(fold('ニュージーランド')));
    assert.equal(detailsFor(p).source,'NEW-ZEALAND');
    assert.deepEqual(routePacks(id),[id]);
    assert.equal(regions[id].tz,'Pacific/Auckland');
    for(const en of [true,false])assert.equal(new Set([0,1,2].map(i=>portStart(id,i,en))).size,3);
    assert.match(chart.credits.channelSource,/^https:\/\//);
    assert.ok(chart.marks.length&&chart.polygons.length&&chart.buildings.length&&chart.equipment.cranes.length);
    const [w,s,e,n]=chart.bounds;
    for(const x of [w,e])for(const y of [s,n]){
      const pos=unproject(project(x,y));
      assert.ok(Math.hypot(pos.lon-x,pos.lat-y)<1e-7,id);
    }
    assert.equal(fits(p,'patrol428'),'');
    assert.equal(startWest(ships,id,'patrol428').own.spec.appearance,'patrol428');
    for(const key of ['escort150','escort133','usCarrier','historic132','kurofune','historic263','opv90']){
      assert.ok(fits(p,key));
      assert.throws(()=>startWest(ships,id,key),RangeError);
    }
  }
});

for(const [id,[key,depth,lon]] of Object.entries(cases)){
  test(id+' · free sailing, entrance and departure lines, reference depth, edge interruption',()=>{
    const {chart}=itineraries[id],p=items.find(p=>p.id===id),ship=ships[key];
    assert.equal(fits(p,key),'');
    assert.equal(entryEstimate(id,ship,chart).blocked,false);
    assert.equal(entryEstimate(id,ship,chart).space.depth,depth);
    assert.equal(!!fits(p,'container'),depth<=ships.container.draft);
    const boarding=rulesFor(id).fields.boarding;
    for(const part of [0,1,2]){
      const s=startWest(ships,id,key,'archive',part),path=s.west.path;
      assert.ok(s.freeSailing&&!s.ended);
      assert.ok(dist(s.own,project(...(part===2?chart.opposite[0]:chart.route[part?chart.approach:0])))<.1);
      if(!part)assert.equal(applyPilotBoarding(s,part,boarding).lon,lon);
      else assert.equal(applyPilotBoarding(s,part,boarding),null);
      const points=s.west.path;
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],n=Math.ceil(dist(a,b)/10);
        assert.ok(n>0);
        for(let j=0;j<=n;j++){
          const q={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,heading:Math.atan2(b.x-a.x,a.z-b.z),spec:ship};
          assert.ok(!s.coast.outside(q)&&!s.coast.ground(q),id+' / '+part+' / '+i+' / '+j);
        }
      }
      const initial={x:s.own.x,z:s.own.z};
      advanceFrame(s,2,1);
      assert.ok(dist(initial,s.own)>0&&!s.ended);
      Object.assign(s.own,path.at(-1));
      s.west.arrived=true;
      assert.equal(atGoal(s),false);
      s.own.x=s.coast.bounds[0]-5;
      tick(s);
      assert.equal(s.ended,'edge');
    }
  });
}
