import test from 'node:test';
import assert from 'node:assert/strict';
import {project,unproject} from '../src/coordinates.js';
import {depthEvidence,gridDepth} from '../src/depth.js';
import {quayPoint} from '../src/tatsumi.js';
import {safetyScan} from '../src/safety.js';
import {sampleLevel} from '../src/water-panel.js';
const make=(point,draft=15)=>({own:{...point,heading:0,spec:{length:20,beam:6,draft}},epoch:Date.UTC(2026,11,26),time:0,coast:{ground:()=>false},traffic:[]});
const scan=s=>safetyScan(s,0,0,()=>false,()=>false);

test('Unknown water warns both languages but never ends a voyage. Dry land and contact remain hard stops',()=>{
  for(const [lon,lat] of [[139.638,35.302],[-82.37,23.19],[-94,27],[40,-68]]){
    const s=make(project(lon,lat));
    assert.equal(scan(s),null);
    assert.equal(s.depthUnverified,true);
    assert.equal(s.shallowWarning,false);
    s.coast.ground=()=>true;
    assert.equal(scan(s),'land');
    s.coast.ground=()=>false;
    s.traffic=[{...s.own,active:true,speed:0}];
    assert.equal(safetyScan(s,0,0,()=>true,()=>false),'ship');
  }
  const s=make(project(139.638,35.302));
  globalThis.document={getElementById:()=>({classList:{remove(){},toggle(){}}})};
  try{
    for(const [idx,text] of [[0,'水深未確認'],[1,'Depth unverified']]){
      const labels={};
      sampleLevel(s,(id,value)=>labels[id]=value,(...args)=>args[idx]);
      assert.ok(labels.tideStatus.includes(text),labels.tideStatus);
    }
  }finally{delete globalThis.document;}
});
test('Yokosuka area grid values less than draft and missing cells are both advisory',()=>{
  let missing=0,shallow=0;
  for(let i=0;i<31;i++)for(let j=0;j<21;j++){
    const pos={lon:139.63+i*.001,lat:35.29+j*.001},d=gridDepth(pos);
    if(d!=null&&d>=15)continue;
    if(d==null)missing++;else shallow++;
    assert.equal(scan(make(project(pos.lon,pos.lat))),null);
  }
  assert.ok(missing>0&&shallow>0,JSON.stringify({missing,shallow}));
});
test('Tatsumi published depth is independent of estimates for tide, draft or squat',()=>{
  const p=quayPoint(540,50);
  assert.equal(depthEvidence(unproject(p)).depth,5);
  const s=make(p,4.9);
  s.ulcv={squat:3};
  assert.equal(scan(s),null);
  s.draft=5.1;
  assert.equal(scan(s),'shoal');
});
