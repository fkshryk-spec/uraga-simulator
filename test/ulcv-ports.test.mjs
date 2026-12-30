import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {advanceFrame,merchantRoutes} from '../src/simulation.js';
import {ulcvHud,ulcvStart,ulcvStep} from '../src/ulcv.js';
import {unproject} from '../src/coordinates.js';
import {soundings} from '../src/depth.js';
import {tugOrder} from '../src/tug.js';
import {excluded} from '../src/passage-rules.js';
import {updateLines,landingAt} from '../src/coastal-berth.js';

const trial=part=>{
  const s=startWest(ships,'bayTokyo','container400','archive',part);
  s.driftOff=true;s.traffic=[];s.feed={weather:null};
  return s;
};
test('ULCV on all four Uraga legs, no passage in Panama, no wrong exercise hull',()=>{
  assert.deepEqual(merchantRoutes.filter(r=>r.key==='container400').map(r=>r.route),['north','south','inbound','outbound']);
  assert.match(excluded('panama','container400'),/370/);
  assert.throws(()=>startWest(ships,'bayTokyo','ferry144','archive',152),/400m/);
});
for(const [part,draft,depth] of [[151,16.5,18],[152,15.4,16],[153,15.4,16]]){
  test(ulcvStart(part).ja+' ・曳船による接岸からブレーキまで',()=>{
    const s=trial(part);
    assert.equal(s.own.spec.draft,draft);
    assert.equal(ships.container400.draft,16.5);
    assert.equal(soundings(unproject(s.own),s.epoch,draft).bottom,depth);
    for(const slot of ['pb','pa']){
      assert.ok(tugOrder(s,slot,'call',3));assert.ok(tugOrder(s,slot,'push',3));
    }
    let stopped=false;
    for(let t=0;t<310&&!s.ended;t++){
      advanceFrame(s,1);
      if(s.berthFace?.gap<5&&!stopped){
        for(const slot of ['pb','pa'])assert.ok(tugOrder(s,slot,'stop'));
        stopped=true;
      }
    }
    assert.equal(s.ended,null);assert.equal(s.mooring?.side,1);assert.ok(s.mooring.work.brake);
    assert.ok(s.ulcv.assisted&&s.berthFace.gap<2);
  });
}
test('ULCV loaded Oi warns on approach, cannot moor or silently deepen the berth',()=>{
  const s=trial(154),b=s.own;
  advanceFrame(s,3);
  assert.equal(s.ended,null);assert.match(ulcvHud(s,false)[0],/大井/);assert.ok(s.ulcv.blocked);
  advanceFrame(s,90);assert.equal(s.ended,'shoal');assert.ok(!s.mooring);
  const q=ulcvStart(154);
  assert.equal(soundings(unproject({x:q.x+q.dx*800+q.dz*50,z:q.z+q.dz*800-q.dx*50}),s.epoch,b.spec.draft).depth,15);
});
test('ULCV ordinary stop is not a tug assist, loaded ship rejected at 16 m',()=>{
  const s=trial(152),b=s.own;
  const f=landingAt(s);
  b.x-=f.nx*18;b.z-=f.nz*18;s.berthFace=landingAt(s);
  for(let i=0;i<3;i++){s.time+=2;ulcvStep(s,.1,16);updateLines(s);}
  assert.ok(!s.mooring);assert.equal(s.ulcv.blocked,false);
  b.spec=ships.container400;ulcvStep(s,.1,16);
  assert.equal(s.ulcv.blocked,true);
  b.speed=4;ulcvStep(s,1,16);
  assert.ok(s.ulcv.squat>0&&s.ulcv.bank>0&&b.speed<4);
});
