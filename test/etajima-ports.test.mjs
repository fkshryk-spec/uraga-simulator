import test from 'node:test';
import assert from 'node:assert/strict';
import {etajimaPorts} from '../src/etajima-ports.js';
import {oysterAreas,oysterStatus} from '../src/oysters.js';
import {raftPositions,touchesRaft} from '../src/rafts.js';
import {westCoast} from '../src/western.js';
import {landTest} from '../build-roofs.mjs';
import buildings from '../data/etajima-buildings.json' with {type:'json'};

const {geography,index:coast}=westCoast();
const wet=p=>!coast.inland(p.x,p.z);

test('Etajima ports line the game coast with pontoons on the wet side and roofs on land',()=>{
  assert.equal(etajimaPorts.length,8);
  for(const p of etajimaPorts){
    assert.equal(wet(p.point(0,-1)),false,p.name);
    for(const along of [-18,0,18])assert.ok(wet(p.point(along,16)),p.name);
  }
  const dry=landTest(geography.polygons);
  assert.ok(buildings.roofs.length>1600);
  assert.ok(buildings.roofs.every(dry));
});

test('Etajima fictional rafts stay offshore and request less wake without ending a voyage',()=>{
  const rafts=raftPositions(coast);
  for(const area of oysterAreas){
    assert.ok(area.estimated);
    for(const [i,a] of area.ring.entries()){
      const b=area.ring[(i+1)%4];
      for(let k=0;k<=20;k++)assert.ok(wet({x:a.x+(b.x-a.x)*k/20,z:a.z+(b.z-a.z)*k/20}));
    }
    const p=rafts.find(r=>r.id===area.id);
    assert.ok(wet(p));
    assert.equal(oysterStatus(p).inside,true);
    assert.equal(touchesRaft({own:p,coast},()=>true),false);
  }
  const p=oysterAreas.at(-1).ring[0];
  const near=oysterStatus({x:p.x-150,z:p.z});
  assert.equal(near.warning,true);
  assert.equal(near.inside,false);
  assert.equal(oysterStatus({x:0,z:0}),null);
});
