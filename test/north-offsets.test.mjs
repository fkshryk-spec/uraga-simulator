import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {audit,localEdges,sweptBox} from '../scripts/audit-north-sweep.mjs';
import {routes} from '../src/north-routes.js';
import {loadLand,isLand} from '../src/north-land.js';
import {initial,chart,embark,advance} from '../src/north-voyage.js';

test('all available legs clear beam and all standard vessels clear the full turn',async()=>{
  const {summary}=await audit(routes);
  assert.ok(summary.all.routes>=199 && summary.all.combinations>=5094);
  assert.equal(summary.all.centre,0);
  assert.equal(summary.all.width,0);
  assert.equal(summary.standard.affectedPairs,0);
  assert.ok(summary.all.affectedPairs<=65);
});

test('Otaru standard ferry clears the shore in both directions during playback',async()=>{
  const land=await loadLand('jp',x=>readFileSync(new URL('../assets/north/'+x+'.gz',import.meta.url),'base64'),{jp:'jp'});
  for(const id of ['jp-hokkaido','jp-hokkaido-back']){
    const t=chart(routes.find(r=>r.id===id)),opts=initial(t);
    const {length,beam}=opts.ship;
    assert.deepEqual([length,beam],[145,24]);
    const radius=1+Math.hypot(length,beam)/2;
    const s=embark({...opts,weather:'manual',phenomenon:'晴れ',season:'summer'},t,Date.UTC(2027,8,1));
    let seconds=0;
    while(!s.done && seconds++<10000){
      const box=sweptBox(localEdges(land,s,radius),s.heading,s.heading,length,beam);
      assert.equal(box.pose,false,id+' second '+seconds);
      advance(s,t,{},1,isLand);
    }
    assert.ok(s.done && s.at>10000,id);
  }
});
