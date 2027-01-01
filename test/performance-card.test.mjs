import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise} from '../src/dynamics.js';
import {performanceCard,performanceTrials} from '../src/performance-card.js';

test('pulling boats compare 6 and 7 kt and do not report a 12 kt engine trial',()=>{
  for(const id of ['cutter9','cutterWhite']){
    const {turn,compareKnots,stopMax,compareStop}=performanceTrials(ships[id]);
    assert.equal(turn.knots,6);
    assert.equal(compareKnots,6);
    assert.ok(stopMax.metres>compareStop.metres);
    const html=performanceCard(id,true);
    assert.match(html,/Stop · 6 kt/);
    assert.match(html,/Stop · 7 kt/);
    assert.match(html,/6.5 m/);
    assert.doesNotMatch(html,/12 kt/);
  }
});

test('still-water trials measure advance, transfer, tactical diameter and stopping tracks',()=>{
  const {turn,stop12,stopMax}=performanceTrials(ships.container);
  const close=(actual,value)=>assert.ok(Math.abs(actual-value)<0.05,actual+' vs '+value);
  assert.equal(turn.angle,30);
  close(turn.advance,485.17);
  close(turn.transfer,368.70);
  close(turn.tactical,758.21);
  // Track length includes lateral motion from the backing FPP at low way.
  close(stop12.metres,818.73);
  close(stop12.seconds,183.25);
  close(stopMax.metres,1668.97);
  close(stopMax.seconds,229.98);
});

test('card never commands the live vessel and reformats distances when units change',()=>{
  const live=setCruise(createBoat(ships.container),7);
  live.x=11; live.heading=1.2;
  const snapshot=structuredClone(live);
  const calls=[];
  const html=performanceCard(live,false,m=>{calls.push(m);return 'formatted';});
  assert.deepEqual(live,snapshot);
  assert.equal(calls.length,5);
  assert.ok(calls.every(m=>m>0));
  assert.match(html,/戦術旋回径/);
  assert.match(html,/横圧力/);
  assert.match(html,/未反映/);
  assert.match(html,/固定ピッチ単軸船/);
  assert.match(performanceCard('container',true),/758 m/);
  assert.doesNotMatch(performanceCard('ferry144'),/固定ピッチ単軸船/);
  assert.match(performanceCard('ferry144'),/等価2軸/);
  assert.match(performanceCard('ferry224'),/ポッド/);
});

test('fleet cards cover all handling models without generating a traffic-only performance sheet',()=>{
  for(const [id,p] of Object.entries(ships)){
    if(!p.reverseKnots){
      assert.equal(performanceTrials(p),null);
      assert.equal(performanceCard(p),'');
      continue;
    }
    const {turn,stop12,stopMax}=performanceTrials(p);
    for(const v of [turn.advance,turn.transfer,turn.tactical,stop12.metres,stop12.seconds,stopMax.metres,stopMax.seconds])
      assert.ok(Number.isFinite(v)&&v>0,id);
    for(const en of [true,false]){
      const html=performanceCard(p,en);
      assert.match(html,/<table>/);
      assert.doesNotMatch(html,/undefined|NaN|Infinity/);
      assert.match(html,en?/Not for navigation/:/実航海には使用不可/);
      assert.equal((html.match(en?/Stop · /g:/停止距離・時間 · /g)||[]).length,p.maxKnots===12?1:2);
    }
  }
  assert.equal(performanceCard('missing'),'');
});
