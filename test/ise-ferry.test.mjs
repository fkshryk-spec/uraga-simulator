import test from 'node:test';
import assert from 'node:assert/strict';
import {iseTrack,iseTerminals} from '../src/ise-ferry.js';
import {atlasCatalogue,fold,detailsFor,englishRows,fits} from '../src/atlas-index.js';
import {startWest,westInfo} from '../src/western.js';
import {fallbackTraffic} from '../src/feeds.js';
import {channelInfo,iragoEncounter} from '../src/jp-route-status.js';
import {commandSpeed} from '../src/orders.js';
import {advanceFrame} from '../src/simulation.js';
import ships from '../data/ships.json' with {type:'json'};

test('Ise ferry · both ramps lead to the dedicated car ferry and reciprocal tracks',()=>{
  const atlas=atlasCatalogue();
  assert.deepEqual(iseTrack(183),iseTrack(184).reverse());
  for(const {part,key} of iseTerminals){
    const pin=atlas.find(p=>p.portId===key);
    assert.ok(pin.hasStandard&&pin.search.includes(fold('伊勢湾フェリー')));
    assert.equal(pin.part,part);
    assert.equal(fits(pin,'ferry73'),'');
    assert.ok(fits(pin,'container'));
    assert.equal(detailsFor(pin).source,'ISE-FERRY');
    assert.match(JSON.stringify(englishRows(pin)),/through traffic/);
    const s=startWest(ships,'irago',undefined,'archive',part);
    assert.equal(s.own.spec,ships.ferry73);
    const path=s.west.path;
    let length=0;
    for(const [i,a] of path.slice(0,-1).entries()){
      const b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/2);
      length+=Math.hypot(dx,dz);
      for(let j=0;j<=n;j++){
        const hull={x:a.x+dx*j/n,z:a.z+dz*j/n,heading:Math.atan2(dx,-dz),spec:s.own.spec};
        assert.ok(!s.coast.ground(hull)&&!s.coast.outside(hull),'shoreline '+part+' / '+i+' / '+j);
      }
    }
    assert.ok(length>21500&&length<23000);
  }
});

for(const part of [185,186])test('Irago transversal '+part+' · through ships and crossing exemption',()=>{
  const s=startWest(ships,'irago','ferry73','archive',part);
  s.driftOff=true;fallbackTraffic(s,s.traffic);
  const v=s.west,b=s.own;
  for(const id of ['irago-exit-0','irago-exit-1'])assert.ok(s.traffic.some(t=>t.exercise&&t.spec.length>=200&&t.voyage?.id===id));
  advanceFrame(s,.05,20);
  assert.equal(iragoEncounter(s),'giant');
  assert.match(westInfo(s,x=>x).cue,/巨大船/);
  commandSpeed(b,5);
  let crossing=0;
  for(let i=1;i<=670;i++){
    if(i===360)commandSpeed(b,13);
    advanceFrame(s,.05,20);
    if(v.channelRule?.crossing){
      crossing++;
      assert.equal(v.speedLimit,null);
      assert.equal(s.zone.limit,false);
      if(crossing===90){
        const along={...b,dx:4,dz:4};
        assert.equal(channelInfo({...s,own:along}).limit,12);
      }
    }
  }
  assert.ok(crossing>100);
  assert.ok(!s.ended&&!v.channelRule);
});

test('Regular Nagoya trial still follows its own lane and sees the simulated car ferry',()=>{
  const s=startWest(ships,'irago','pctc','archive',1);
  fallbackTraffic(s,s.traffic);
  assert.ok(!s.west.route.iseFerry);
  assert.ok(s.traffic.some(t=>t.exercise&&t.spec===ships.ferry73&&t.voyage?.id==='ise-ferry-east'));
});
