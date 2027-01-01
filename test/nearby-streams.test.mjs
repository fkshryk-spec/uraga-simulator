import test from 'node:test';
import assert from 'node:assert/strict';
import {nearbyStream, nearbyStation} from '../src/nearby-streams.js';
import {streamAt, sourceFor, progressions, relativeFlow} from '../src/passage-flow.js';

const start=Date.parse('2026-12-01T00:00:00+09:00');
const end=Date.parse('2027-01-07T23:00:00+09:00');
const day=Date.parse('2026-12-25T00:00:00+09:00');
for (const name of ['浦賀水道','伊良湖水道','早崎瀬戸','釣島水道']){
  test(name+' only presents estimated model currents inside coverage',()=>{
    for(const t of [start-1,end+1,NaN,Infinity])assert.equal(streamAt(name,t),null);
    for(const t of [start,end,day]){
      const r=streamAt(name,t);
      assert.equal(r.forecast,false);
      assert.equal(r.model,'SMOC');
      assert.ok(Number.isFinite(r.v)&&r.bearing>=0&&r.bearing<360);
    }
    const at=t=>streamAt(name,t)?.v;
    const {points,events}=progressions(at,day);
    assert.ok(points.length===1441&&points.every(Number.isFinite));
    assert.ok(events.some(e=>e.v===0)&&events.some(e=>e.v>0)&&events.some(e=>e.v<0));
    const last=progressions(at,end-23*3600000);
    assert.ok(last.points.slice(1381).every(v=>v===undefined));
    assert.ok(last.events.every(e=>e.minute<=1380));
  });
}
test('Uraga example from the fitted surface field, not the JCG station',()=>{
  const r=streamAt('浦賀水道',day+8*3600000);
  assert.equal(Math.round(r.bearing),171);
  assert.equal(r.v.toFixed(1),'-1.3');
  assert.equal(r.flow,'S');
  assert.equal(relativeFlow(r,170),'fair');
  assert.equal(relativeFlow(r,350),'foul');
  assert.match(sourceFor('浦賀水道'),/tokyowan\/currenttide/);
  assert.equal(nearbyStation('浦賀水道').lon,139.75);
  for(const name of ['速吸瀬戸','不明','constructor']){
    assert.equal(nearbyStream(name,day),null);
  }
});
