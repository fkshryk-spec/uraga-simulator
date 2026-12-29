import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {depth as grid} from '#area-data';
import {startWest,westInfo} from '../src/western.js';
import {project,fixedEpoch} from '../src/coordinates.js';
import {tick} from '../src/simulation.js';
import {setCruise,KNOT} from '../src/dynamics.js';
import {depthAt,gridDepth,soundings,transitFloor} from '../src/depth.js';
import {estimateDepth} from '../src/shore-depth.js';
import {chartDepthAt} from '../src/chart-bathy.js';
import {berthAt,demand} from '../src/coastal-berth.js';
import {kisarazuApproach,kimitsuBasin,kisarazuPart} from '../src/kisarazu.js';

const exercise=id=>startWest(ships,'bayKisarazu',id,'archive',kisarazuPart);
function run(s,seconds){
  for(let i=0;i<seconds*4&&!s.ended;i++)tick(s,.25);
  assert.equal(s.ended,null);
}
test('Kimitsu coarse 1 m shoal is unverified, including probe, chart and fallback',()=>{
  const s=exercise('coastal499');
  const p={lat:35.3562490508559,lon:139.8516171236732};
  const g=grid.grids.find(({bounds:[a,b,c,d]})=>a<p.lon&&p.lon<c&&b<p.lat&&p.lat<d);
  const k=Math.floor((90-p.lat)*grid.cellsPerDegree-.5-g.row)*g.width+
    Math.floor((p.lon+180)*grid.cellsPerDegree-.5-g.col);
  assert.deepEqual([0,1,g.width,g.width+1].map(i=>g.depth[k+i]),[2,1,1,1]);
  assert.equal(kimitsuBasin(p),true);
  assert.equal(kimitsuBasin({lon:139.891,lat:35.377}),false);
  assert.equal(gridDepth(p),null);
  assert.equal(depthAt(p),null);
  assert.equal(transitFloor(p),null);
  assert.equal(estimateDepth(p,s.coast),null);
  assert.equal(chartDepthAt(s,project(p.lon,p.lat)),null);
  assert.deepEqual(soundings(p,fixedEpoch,4.2),
    {tide:null,bottom:null,depth:null,ukc:null,estimated:false,kisarazu:true});
});
test('Kimitsu keeps the existing departure separate and its coastline solid',()=>{
  const a=exercise('coastal499'),b=startWest(ships,'bayKisarazu','coastal499','archive',0);
  assert.ok(Math.hypot(a.own.x-b.own.x,a.own.z-b.own.z)>100);
  assert.throws(()=>exercise('container'),RangeError);
  assert.ok(a.coast.ground({...a.own,...project(139.85520,35.35405)}));
});
for(const id of ['coastal499','box499','oil499','cement499']){
  test(id+' can reach the all-weather quay vicinity at 2 kt',()=>{
    const s=exercise(id),b=s.own,target=project(...kisarazuApproach[1]);
    assert.ok(!s.coast.ground(b));
    assert.ok(Math.abs(b.speed/KNOT-2)<1e-8);
    assert.ok(berthAt(s));
    assert.match(westInfo(s,ja=>ja).cue,/未確認/);
    run(s,542.5);
    assert.ok(Math.hypot(b.x-target.x,b.z-target.z)<.3);
    assert.ok(berthAt(s).gap<120);
    if(id==='coastal499'){
      setCruise(b,0);
      demand(s,-1,0,0);
      run(s,205.75);
      demand(s,0,0,0);
      run(s,10);
      assert.ok(berthAt(s).gap>25&&berthAt(s).gap<30);
      assert.ok(!s.coast.ground(b));
    }
  });
}
