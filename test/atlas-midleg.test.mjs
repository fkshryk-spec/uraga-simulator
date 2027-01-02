import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasCatalogue,atlasLeg} from '../src/atlas-index.js';
const routes=atlasCatalogue().filter(p=>p.route&&p.track.stages.length>2);
test('Mid-route display, distance, map and launch use the same stage on all port pins and full routes',()=>{
  for(const p of routes){
    const stages=p.track.stages,m=atlasLeg(p,'mid'),first=stages[Math.floor((stages.length-1)/2)],last=stages.at(-1);
    assert.equal(m.from,first.name,p.uid);
    assert.equal(m.to,last.name,p.uid);
    assert.equal(m.nm,(last.at-first.at)/1852,p.uid);
    assert.equal(p.track.points[m.point],first,p.uid);
    assert.equal(stages[m.start],first,p.uid);
    assert.equal(stages[m.end],last,p.uid);
  }
  assert.ok(routes.filter(p=>p.port).length>=314);
});
test('Choosing a midpoint leaves the original port leg available',()=>{
  for(const p of routes){
    const {start,end}=p.defaults;
    atlasLeg(p,'mid');
    const a=atlasLeg(p,'auto');
    assert.equal(a.start,start);
    assert.equal(a.end,end);
  }
});
