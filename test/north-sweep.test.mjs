import assert from 'node:assert/strict';
import test from 'node:test';
import {localEdges,sweptBox,audit} from '../scripts/audit-north-sweep.mjs';
import {routes} from '../src/north-routes.js';

test('sweep separates overhangs, transient corner collisions and the opposite arc',()=>{
  const hull=(edge,from,to)=>sweptBox([edge],from,to,100,10);
  assert.deepEqual(hull([-3,47,3,47],0,10),{pose:true,turnOnly:false});
  assert.deepEqual(hull([30,30,31,31],0,90),{pose:false,turnOnly:true});
  assert.deepEqual(hull([30,30,31,31],0,-90),{pose:false,turnOnly:false});
  // Neither end point comes within reach. Only a moving corner touches.
  assert.deepEqual(hull([-40,50.2,40,50.2],330,30),{pose:false,turnOnly:true});
  assert.deepEqual(hull([-40,50.3,40,50.3],330,30),{pose:false,turnOnly:false});
  assert.deepEqual(hull([30,30,31,31],350,10),{pose:false,turnOnly:false});
  assert.deepEqual(hull([-30,-30,-31,-31],90,0),{pose:false,turnOnly:true});
});

test('wrapped shoreline is checked across the date line without counting tile cuts',()=>{
  const xy=[-180,0.49,-180,0.51,-179.9999,0.51,-179.9999,0.49];
  const tile={x:-180,rings:[{xy,minX:-180,maxX:-179.9999,minY:0.49,maxY:0.51}]};
  const edges=localEdges({tiles:new Map([[-180,tile]])},{lon:179.9999,lat:0.5},60);
  assert.equal(edges.length,1);
  assert.ok(edges[0][0]>22&&edges[0][0]<23);
  assert.equal(sweptBox(edges,0,0,100,10).pose,false);
  assert.equal(sweptBox(edges,90,90,100,10).pose,true);
});

test('regional approaches clear the reference box and retain Baltic standard vessels',async()=>{
  const targets=routes.filter(r=>['jp-bulk','no-sound','af-north'].includes(r.id)||
    r.points.some(([lon,lat])=>lon===18.34711735&&lat===59.41690711));
  assert.equal(targets.length,11);
  const {summary,pairs,issues}=await audit(targets);
  assert.equal(summary.standard.affectedRoutes,0);
  assert.equal(summary.all.centre,0);
  for(const id of ['jp-bulk','no-sound','af-north']){
    assert.ok(pairs.some(r=>r.id===id&&r.widest&&r.legs===r.total));
    assert.deepEqual(issues.filter(r=>r.id===id),[]);
  }
  assert.equal(summary.all.width,0);
});

test('supply terminals keep their positions and Otaru retains its fixed ferry turn',async()=>{
  const targets=routes.filter(r=>['ne-dikson','nw-gjoa','jp-hokkaido','jp-hokkaido-back'].includes(r.id));
  const {pairs,issues}=await audit(targets);
  const terminal=id=>targets.find(r=>r.id===id).points.at(-1);
  assert.deepEqual(terminal('ne-dikson'),[80.52,73.5,'ディクソン']);
  assert.deepEqual(terminal('nw-gjoa'),[-95.88,68.62,'グジョア・ヘイブン']);
  const defaults=pairs.filter(r=>r.standard);
  assert.equal(defaults.length,4);
  for(const row of defaults){
    const flags=issues.filter(e=>e.id===row.id&&e.ship===row.ship);
    // No change to the ferry berth or to the 180-degree pivot there.
    assert.ok(flags.every(e=>row.id.startsWith('jp-hokkaido')&&
      e.named==='小樽・フェリー'&&e.type==='turnOnly'));
  }
});
