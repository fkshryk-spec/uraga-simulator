import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeBoundary} from '../src/embassy-boundary.js';
import {begin,advance} from '../src/embassy-run.js';
import {voyages} from '../src/embassy-route.js';
import {readFileSync} from 'node:fs';
import ports from '../data/embassy-stops.json' with {type:'json'};
import japan from '../data/embassy-japan.json' with {type:'json'};
import abroad from '../data/embassy-abroad.json' with {type:'json'};

test('A time-compressed step cannot cross a narrow shoreline and emerge in open water',()=>{
  const ring=[[2,1],[2.0005,1],[2.0005,5],[2,5],[2,1]];
  const crossing=makeBoundary([ring]);
  assert.equal(crossing(3,1,3,3),true);
  assert.equal(crossing(3,3,3,1),true);
  assert.equal(crossing(0,1,0,3),false);
  assert.equal(crossing(3,179.9,3,-179.8),false);
});
test('Paused before a blocked step with position, speed and time intact',()=>{
  const leg=voyages.mission[0],a=begin(leg),before=structuredClone(a);
  const out=advance(a,leg,600,{boundary:()=>true});
  assert.equal(out.blocked,true);
  for(const k of ['lat','lon','seconds'])assert.equal(a[k],before[k]);
  assert.equal(a.rig.speed,before.rig.speed);
  assert.equal(advance(a,leg,60,{boundary:()=>false}).blocked,undefined);
  assert.equal(a.seconds,60);
});
test('Every landfall, passage and viewing stop has a reference, position and scenery pack',()=>{
  const metadata={...abroad,...japan};
  const portsUsed=new Set(Object.values(voyages).flat().flatMap(l=>[l.from,l.to]));
  assert.deepEqual(portsUsed,new Set(Object.keys(ports)));
  assert.equal(portsUsed.size,23);
  for(const k of portsUsed){
    assert.match(metadata[k].url,/^https:\/\//);
    for(const f of ['year','note','source'])assert.ok(metadata[k][f]);
    for(const name of k in japan?['bay','edo']:[k]){
      const polygons=JSON.parse(readFileSync(new URL('../data/embassy-coasts/'+name+'.json',import.meta.url)));
      assert.ok(polygons.length);
      for(const p of polygons)assert.deepEqual(p[0],p.at(-1));
    }
  }
});
