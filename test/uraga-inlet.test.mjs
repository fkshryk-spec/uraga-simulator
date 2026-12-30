import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {unproject} from '../src/coordinates.js';
import {depthAt} from '../src/depth.js';
import {inletLine,uragaStarts} from '../src/uraga-inlet.js';
import {globeAreas} from '../src/globe-areas.js';
import {harbours} from '../src/harbour-directory.js';

test('Uraga inlet has a named harbour, distinct from the traffic route',()=>{
  const stop=globeAreas.find(p=>p.portId==='uragaPort');
  assert.equal(stop.part,158);
  assert.equal(stop.id,'bayTokyo');
  assert.ok(harbours.find(h=>h.id==='uragaPort').sources.length>=2);
  assert.throws(()=>startWest(ships,'bayTokyo','container','archive',159),/小型船/);
});
test('Uraga small-craft approaches follow water in the chart and leave depth gaps unresolved',()=>{
  for(const {part} of uragaStarts){
    const s=startWest(ships,'bayTokyo','pleasure','archive',part);
    const path=s.west.path;
    const [x,z]=inletLine[part===159?4:0];
    assert.ok(Math.hypot(x-s.own.x,z-s.own.z)<.1);
    assert.equal(depthAt(unproject(path.at(-1))),null);
    for(let i=1;i<path.length;i++){
      const p=path[i-1],dx=path[i].x-p.x,dz=path[i].z-p.z;
      for(let j=0;j<=50;j++){
        const hull={...s.own,x:p.x+dx*j/50,z:p.z+dz*j/50,heading:Math.atan2(dx,-dz)};
        assert.ok(!s.coast.ground(hull),'part '+part+' section '+i+' sample '+j);
      }
    }
    s.driftOff=true;
    for(let i=0;i<10;i++)advanceFrame(s,1);
    assert.ok(!s.ended&&s.own.x<x&&s.own.z<z);
  }
});
