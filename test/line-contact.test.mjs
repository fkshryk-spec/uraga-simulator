import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat} from '../src/dynamics.js';
import {hullGap} from '../src/hull-gap.js';
import {beginManualLines,lineOrder,manualLineStep} from '../src/manual-lines.js';
import {resolveLineContact,lineGaps} from '../src/line-contact.js';
import {bollardLayout} from '../src/line-stations.js';

const dt=1/60;
function rig(side,span,projection,gap=0,spec={...ships.coastal499,appearance:'unknown'}){
  const edge={x:0,z:span/2,u:0,v:-span/2,nx:-side,nz:0};
  // Keep the straight-sided fallback checks independent of the real
  // coaster's taper. Its separate GLB section is exercised below.
  // Align the forward breast with a post so its pull is exactly abeam.
  const pitch=bollardLayout(edge).spacing;
  const station=span/2+.355*spec.length;
  const own=createBoat(spec,-side*(spec.beam/2+projection+gap),station-(Math.floor(station/pitch)+.5)*pitch);
  const s={own,time:35,mooring:{edge,side,work:{start:0,finished:true}}};
  assert.ok(beginManualLines(s));
  return s;
}
function step(s,n){
  for(let j=0;j<n&&s.mooring.work.manual;j++){s.time+=dt;manualLineStep(s,dt);}
}
test('Loaded breast bears on the fixed pads without levering the opposite end off',()=>{
  for(const side of [-1,1])for(const [span,projection] of [[85,.91],[140,.89],[300,.855]]){
    const s=rig(side,span,projection),m=s.mooring.work.manual;
    for(const i of [0,1,2,3,5])assert.ok(lineOrder(s,'ease',i));
    assert.ok(lineOrder(s,'haul',4));
    step(s,60);
    assert.ok(m.reaction.normal>0&&m.reaction.yaw*side<0);
    assert.ok(Math.abs(s.own.heading)<1e-6);
    assert.ok(m.gap>=0&&m.gap<1e-5);
    assert.ok(lineOrder(s,'ease',4));
    step(s,1);
    assert.equal(m.reaction.normal,0);
    assert.equal(m.reaction.yaw,0);
  }
});
test('Only the supported bow reacts on a short quay, leaving along-wall motion free',()=>{
  for(const side of [-1,1]){
    const s=rig(side,85,.91),b=s.own,f=s.mooring;
    Object.assign(f.edge,{z:-3,v:-35});
    b.x+=side*.002;b.z=-.001;
    const result=resolveLineContact(b,f,dt);
    assert.ok(result.normal>0&&result.yaw*side<0);
    assert.equal(b.z,-.001);
    assert.ok(hullGap(b,side,[f.edge],true).fender>=0);
    b.x-=side*.5;
    assert.deepEqual(resolveLineContact(b,f,dt),{normal:0,yaw:0});
  }
});
test('Finishing manual lines waits for pad contact, not a rounded or blocked position',()=>{
  const s=rig(-1,300,.855,.02),f=s.mooring;
  assert.ok(lineOrder(s,'auto'));
  step(s,1);
  assert.ok(f.work.manual?.gap>.01&&!f.work.brake);
  step(s,600);
  assert.ok(f.work.brake&&!f.work.manual);
  const g=hullGap(s.own,-1,[f.edge],true).fender;
  assert.ok(g>=0&&g<=1e-5);
  const blocked=rig(1,300,.855);
  blocked.coast={ground:()=>true};
  assert.ok(lineOrder(blocked,'auto'));
  step(blocked,1);
  assert.ok(blocked.mooring.work.manual&&!blocked.mooring.work.brake);
});
test('The 499 GT section must touch a fixed strip before finishing, even when the beam box already touches',()=>{
  for(const side of [1,-1])for(const [span,reach] of [[85,.91],[140,.89],[300,.855]]){
    const s=rig(side,span,reach,0,ships.coastal499),f=s.mooring,b=s.own;
    assert.ok(Math.abs(hullGap(b,side,[f.edge],true).fender)<1e-7);
    assert.ok(lineGaps(b,f).fixed>.07);
    assert.ok(lineOrder(s,'auto'));
    step(s,1);
    assert.ok(f.work.manual&&!f.work.brake);
    let min=Infinity;
    for(let i=0;i<600&&f.work.manual;i++){
      step(s,1);
      min=Math.min(min,lineGaps(b,f).fixed);
    }
    assert.ok(f.work.brake&&!f.work.manual);
    assert.ok(min>=-1e-7&&min<=1e-5,min);
    assert.ok(lineGaps(b,f).auxiliary==null);
    assert.ok(hullGap(b,side,[f.edge],true).fender<-.07);
  }
});
test('Air fenders bear independently of the camera and leave the fixed clearance positive',()=>{
  for(const side of [1,-1]){
    const s=rig(side,300,.855,1.1,ships.ferry144),b=s.own,f=s.mooring;
    const initial=lineGaps(b,f);
    assert.ok(initial.fixed>1&&initial.auxiliary>.5);
    assert.ok(lineOrder(s,'auto'));
    step(s,1800);
    assert.ok(f.work.brake&&!f.work.manual);
    const final=lineGaps(b,f);
    assert.equal(final.auxiliary,0);
    assert.ok(Math.abs(final.compression-.175)<2e-5);
    assert.ok(final.fixed>1);
    assert.ok(Math.abs(final.limit)<1e-5);
  }
});
