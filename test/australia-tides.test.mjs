import test from 'node:test';
import assert from 'node:assert/strict';
import {australiaTideAt} from '../src/australia-tides.js';

const darwin={lon:130.83,lat:-12.45};
const cairns={lon:145.79,lat:-16.87};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} vs ${expected}`);

test('Darwin reproduces 25 Dec ACST turns, LAT levels and the MSL anomaly',()=>{
  const low=Date.parse('2026-12-25T12:59:00+09:30');
  const high=Date.parse('2026-12-25T19:45:00+09:30');
  const l=australiaTideAt(low,darwin),h=australiaTideAt(high,darwin);
  assert.deepEqual([l.id,l.zone,l.utc,l.datum,l.low,l.high],['darwin','ACST',9.5,'LAT',0.45,7.84]);
  assert.deepEqual([l.level,h.level,l.trend,h.trend],[0.45,7.84,0,0]);
  near(l.offset,-3.79);
  near(h.offset,3.6);
  assert.deepEqual(l.next,{ms:high,level:7.84,high:true});
  assert.deepEqual(h.next,{ms:Date.parse('2026-12-26T01:26:00+09:30'),level:2.78,high:false});
  const middle=australiaTideAt((low+high)/2,darwin);
  near(middle.level,4.145);
  assert.equal(middle.trend,1);
  assert.ok(middle.estimated);
  assert.equal(australiaTideAt(low-60000,darwin).trend,-1);
  assert.equal(australiaTideAt(high+60000,darwin).trend,-1);
});

test('Cairns uses AEST and follows a three-turn day through local midnight',()=>{
  const h=australiaTideAt(Date.parse('2026-12-25T00:23:00Z'),cairns);
  assert.deepEqual([h.id,h.zone,h.utc,h.level,h.low,h.high],['cairns','AEST',10,3.36,0.19,3.36]);
  near(h.offset,1.62);
  const midnight=Date.parse('2026-12-29T00:00:00+10:00');
  const before=australiaTideAt(midnight-1,cairns),after=australiaTideAt(midnight,cairns);
  assert.deepEqual([before.low,before.high,after.low,after.high],[0.8,2.92,1.13,2.68]);
  assert.deepEqual(before.next,{ms:Date.parse('2026-12-29T01:08:00+10:00'),level:1.92,high:true});
  assert.deepEqual(after.next,before.next);
  assert.equal(after.trend,1);
  assert.ok(after.level>before.level&&after.level-before.level<1e-6);
});

test('interpolation stays between turns for both harbours and never repeats a day outside the table',()=>{
  for(const [port,zone,count] of [[darwin,'+09:30',20],[cairns,'+10:00',19]]){
    const start=Date.parse('2026-12-25T00:00:00'+zone),end=Date.parse('2026-12-30T00:00:00'+zone);
    assert.equal(australiaTideAt(start-1,port),null);
    assert.equal(australiaTideAt(end,port),null);
    let turns=0;
    for(let ms=start;ms<end;){
      const tide=australiaTideAt(ms,port),{next}=tide;
      assert.ok(next.ms>ms);
      const sign=next.high?1:-1;
      for(let t=ms+60000;t<Math.min(end,next.ms);t+=60000){
        const sample=australiaTideAt(t,port);
        assert.equal(sample.trend,sign);
        assert.ok(sign*(sample.level-tide.level)>0&&sign*(next.level-sample.level)>0);
      }
      if(next.ms<end)turns++;
      ms=next.ms;
    }
    assert.equal(turns,count);
    assert.ok(australiaTideAt(end-1,port).next.ms>end);
  }
});

test('other harbours and invalid inputs do not acquire Australian tide predictions',()=>{
  const ms=Date.parse('2026-12-25T00:00:00Z');
  for(const p of [undefined,{}, {lon:139.74,lat:35.3},{lon:130.93,lat:-12.45},
    {lon:145.79,lat:-16.77},{lon:NaN,lat:-16.87}])assert.equal(australiaTideAt(ms,p),null);
  assert.equal(australiaTideAt(NaN,darwin),null);
});
