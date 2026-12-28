import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startWest,westInfo} from '../src/western.js';
import {kurushima,kurushimaTracks,noPass,noPassLines,hashihamaExit} from '../src/kurushima.js';
import {checkKurushima} from '../src/kurushima-traffic.js';
import {channelCourse} from '../src/passage.js';
import {KNOT} from '../src/units.js';
import {project} from '../src/coordinates.js';
import ships from '../data/ships.json' with {type:'json'};

function at(s,lon,lat,sec){
  s.time=sec;Object.assign(s.own,project(lon,lat));
  s.west.water(s.epoch+1000*sec,s.own.x,s.own.z);
  return s.west.tide;
}
test('Entrance to exit, each direction and both tides select one consistent channel',()=>{
  for(const [mode,flow,branch] of [
    ['kurushima','N','middle'],['kurushima','S','west'],['kurushimaEast','N','west'],['kurushimaEast','S','middle'],
    ['akashiKure','N','middle'],['akashiKure','S','west']
  ]){
    const s=startWest(ships,mode,'container',flow);
    const points=kurushimaTracks[branch].slice();
    if(mode!=='kurushimaEast')points.reverse();
    for(let i=1;i<points.length;i++)for(let j=0;j<=80;j++){
      const [lon,lat]=points[i].map((n,k)=>n*j/80+points[i-1][k]*(1-j/80));
      const k=at(s,lon,lat,0);
      assert.equal(k.required,branch);
      assert.equal(k.noGuide,false,mode+' '+flow+' '+i);
      assert.equal(s.west.path,branch==='west'?s.west.westPath:s.west.main);
    }
  }
});
test('Reversal inside Nishi does not prompt a crossing after exit. Guidance returns on safe side.',()=>{
  const s=startWest(ships,'kurushima','container','S');
  const w=kurushimaTracks.west,m=kurushimaTracks.middle;
  assert.equal(at(s,...w[5],11159).channel,'west');
  const k=at(s,...w[5],11161);
  assert.equal(k.continuing,true);assert.equal(k.required,'west');
  for(const j of [3,2,1,0]){
    const out=at(s,...w[j],11200);
    assert.equal(out.required,'middle');assert.equal(out.noGuide,true);
    assert.equal(channelCourse(s),null);
    assert.match(westInfo(s,a=>a).distance,/保留/);
  }
  assert.equal(at(s,...m[0],11260).noGuide,false);
});
test('Wrong passage does not create a crossing or a compulsory failure',()=>{
  const s=startWest(ships,'kurushima','container','N');
  assert.equal(at(s,...kurushimaTracks.west[5],1).warning,true);
  assert.equal(channelCourse(s),null);
  assert.equal(at(s,...kurushimaTracks.west[2],50).handoff,true);
  assert.equal(s.ended,null);
});
test('Kojima–Hashihama local passage only, both directions, both tides',()=>{
  for(const [id,part] of [['kurushima',19],['kurushimaEast',20]])for(const flow of ['N','S']){
    const s=startWest(ships,id,'container',flow,part);
    assert.ok(s.west.hashihama);
    for(const p of hashihamaExit){
      const k=at(s,...p,1);assert.equal(k.required,'west');assert.equal(k.warning,false);
      assert.equal(!!s.coast.ground(s.own),false);
    }
    assert.equal(startWest(ships,id,'container',flow).west.hashihama,false);
  }
});
test('Adverse STW threshold is local kt + 4, equality is sufficient',()=>{
  const pos={lon:132.9843,lat:34.1183,flow:'S',travel:'west'};
  const min=kurushima(pos).knots+4;
  assert.ok(kurushima({...pos,stw:min-.001}).speedWarning);
  assert.ok(!kurushima({...pos,stw:min}).speedWarning);
  assert.ok(!kurushima({...pos,stw:1,flow:'N'}).speedWarning);
});
test('No-passing reach is clipped to both rays and excludes Uma-shima and open water',()=>{
  assert.deepEqual(noPassLines.map(r=>r.length),[2,2]);
  assert.equal(noPass(132.9843,34.1183),true);
  assert.equal(noPass(132.9998,34.118),true);
  assert.equal(noPass(132.99389,34.1186),false);
  assert.equal(noPass(132.941,34.159),false);
  assert.equal(noPass(133.023,34.094),false);
});
test('No-pass checks closing STW traffic, below 4 kt over ground, and CPU deceleration',()=>{
  const s=startWest(ships,'kurushima','container','N');
  at(s,132.9998,34.118,0);
  const t={...project(132.9996,34.120),active:true,speed:6*KNOT,dx:0,dz:-6*KNOT};
  s.traffic=[t];checkKurushima(s,0,-12*KNOT);assert.ok(s.west.kuruOvertake);
  t.navStatus=7;checkKurushima(s,0,-12*KNOT);assert.equal(s.west.kuruOvertake,false);
  t.navStatus=0;t.dz=-3.99*KNOT;checkKurushima(s,0,-12*KNOT);assert.equal(s.west.kuruOvertake,false);
  t.dz=-4*KNOT;checkKurushima(s,0,-12*KNOT);assert.ok(s.west.kuruOvertake);
  t.dz=-10*KNOT;t.z=s.own.z+130;checkKurushima(s,0,-6*KNOT);
  assert.equal(t.giveWayRule,'kurushima');assert.ok(t.giveWayFactor<=.601);
});
