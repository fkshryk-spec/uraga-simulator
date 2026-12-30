import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,westInfo} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {atGoal} from '../src/passage.js';
import {courseOf} from '../src/guide-path.js';
import {sakuraTrack} from '../src/sakura-route.js';
import {fits,atlasCatalogue} from '../src/atlas-index.js';
import {snapshot,restore} from '../src/voyage-log.js';

test('Sakurajima · both map pins follow a short crossing without changing the seven port service',()=>{
  const pins=atlasCatalogue().filter(p=>p.id==='ryukyu'&&[181,182].includes(p.part));
  assert.equal(pins.length,2);
  assert.deepEqual(pins[0].line,pins[1].line.toReversed());
  for(const {part,line,nm} of pins){
    assert.ok(nm>1.6&&nm<1.9);
    const sim=startWest(ships,'ryukyu',undefined,'archive',part);
    const {west:v}=sim;
    assert.equal(sim.own.spec,ships.ropax);
    assert.deepEqual(v.route.chart.route,line);
    assert.deepEqual(v.main,line.map(point=>v.route.chart.toLocal(...point)));
    assert.deepEqual(v.path,v.main);
    assert.equal(sim.own.x,v.path[0].x);
    assert.equal(sim.own.z,v.path[0].z);
    assert.ok(Math.abs(sim.own.heading*180/Math.PI-courseOf(...v.path))<.01);
    assert.ok(westInfo(sim,(ja,en)=>en).status.includes('Sakurajima'));
    const first=snapshot(sim);
    advanceFrame(sim,30);
    assert.ok(!sim.ended&&!atGoal(sim));
    Object.assign(sim.own,v.path.at(-1));
    v.water(0,sim.own.x,sim.own.z);
    assert.ok(atGoal(sim));
    restore(sim,first);
    assert.ok(!atGoal(sim));
  }
  assert.equal(startWest(ships,'ryukyu').own.spec,ships.ferry145);
});
test('Sakurajima · sampled 2 m hull footprints clear both breakwater openings in each direction',()=>{
  const pins=atlasCatalogue().filter(p=>p.id==='ryukyu'&&[181,182].includes(p.part));
  for(const pin of pins)for(const id of Object.keys(ships)){
    const {part}=pin;
    if(fits(pin,id)){
      assert.ok(!['ropax','ferry145'].includes(id));
      continue;
    }
    assert.ok(!['vlcc','container400'].includes(id));
    const sim=startWest(ships,'ryukyu',id,'archive',part),path=sim.west.path;
    assert.equal(path.length,sakuraTrack(part).length);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/2);
      const heading=Math.atan2(dx,-dz);
      for(let k=0;k<=n;k++){
        const ship={...sim.own,x:a.x+dx*k/n,z:a.z+dz*k/n,heading};
        assert.ok(!sim.coast.ground(ship)&&!sim.coast.outside(ship),[id,part,i,k].join('/'));
      }
    }
  }
});
