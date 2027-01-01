import test from 'node:test';
import assert from 'node:assert/strict';
import {sternLayout} from '../src/stern-paint.js';
import ships from '../data/ships.json' with {type:'json'};

test('stern lettering is scaled to the local transom, with clearance on each raked face',()=>{
  // Visual ranges estimated from stern views. Span includes the gaps between letters.
  for(const [kind,beam,deck,z,rake,lo,hi] of [
    ['escort133',14,5.35,66.375,0,.15,.19],
    ['escort197',23.53,12,122.4*197/248,0,.12,.15],
    ['escort248',27.1,12,122.4,0,.08,.11],
    ['escort161',16.8,5.8,80.5,2.3,.26,.31],
    ['escort',13.8,5.58,75.5,2.8,.30,.34]
  ]){
    assert.equal(ships[kind].sternMark,undefined);
    const s=sternLayout(kind,kind==='escort'?'TEST':undefined);
    const fraction=((s.count-1)*s.pitch+s.size)/beam;
    assert.ok(fraction>=lo&&fraction<=hi,kind);
    assert.ok(s.colour<0xbfbfbf&&s.height>s.size*1.15);
    for(const v of [-s.height/2,s.height/2]){
      const y=s.y+v*Math.cos(s.angle);
      const gap=s.z+v*Math.sin(s.angle)-(z-rake*(1-y/deck));
      assert.ok(y>0&&y<deck&&gap>.01&&gap<.05,kind);
    }
    if(s.draw){
      const used=new Set();
      s.draw((index,points)=>{
        used.add(index);
        assert.ok(points.length>=2);
        assert.ok(points.flat().every(Number.isFinite));
      });
      assert.deepEqual([...used],[...Array(s.count).keys()]);
    }
  }
  assert.equal(sternLayout('escort',''),null);
  assert.equal(sternLayout('cargo',''),null);
});
