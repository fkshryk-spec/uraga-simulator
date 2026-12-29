import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {fallbackTraffic} from '../src/feeds.js';
import {advanceFrame} from '../src/simulation.js';
import {courseOf} from '../src/guide-path.js';
import {arrivalFactor} from '../src/voyage.js';

test('Irago traffic clears both through lanes but retains named port calls',()=>{
  for(const id of ['irago-exit-0','irago-exit-1','irago-port-0']){
    const through=id.includes('exit');
    const t={spec:{length:140},active:true,voyage:{id,remaining:250}};
    assert.equal(arrivalFactor(t)===1,through);
    t.voyage.remaining=50;
    assert.equal(arrivalFactor(t),0);
    assert.equal(t.active,!through);
  }
});

test('Nagoya · synthetic vessels do not queue in the North Channel at the end of the guide',t=>{
  const sim=startWest(ships,'irago','coastal499','archive',2);
  fallbackTraffic(sim,sim.traffic);
  const {west:v,own:b}=sim;
  for(const id of ['irago-exit-0','irago-exit-1']){
    const through=sim.traffic.filter(c=>c.voyage?.id===id);
    assert.ok(through.length&&through.every(c=>c.speed<=12*1852/3600+1e-6));
  }
  // Reproduce the browser case, from the Nagoya approach at eight knots.
  // Keep all traffic active with ordinary collision handling throughout.
  const initial=sim.traffic.filter(c=>c.active&&c.voyage?.id==='irago-exit-0'&&
    c.voyage.remaining<Math.hypot(b.x-v.path.at(-1).x,b.z-v.path.at(-1).z));
  assert.ok(initial.length>=2);
  let off=0;
  for(let sec=0;sec<5100&&!sim.ended&&!v.arrived;sec++){
    const i=v.nav.i,a=v.path[i-1],q=v.path[i],dx=q.x-a.x,dz=q.z-a.z,len=Math.hypot(dx,dz);
    const f=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(len*len)+550/len));
    b.steady={target:courseOf(b,{x:a.x+dx*f,z:a.z+dz*f}),holding:false};
    b.throttle=8/b.spec.maxKnots;
    advanceFrame(sim,.05,20);
    off=Math.max(off,v.nav.off);
  }
  assert.equal(sim.ended,null);
  assert.ok(v.arrived&&off<40);
  assert.ok(initial.every(c=>!c.active&&c.voyage.arrived));
  t.diagnostic('Elapsed '+Math.round(sim.time)+' s, peak cross-track '+off.toFixed(1)+' m, through ships ahead '+initial.length);
});
