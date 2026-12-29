import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {performanceCard,performanceTrials} from '../src/performance-card.js';
import {modelFigures,sourceLedger} from '../src/ship-sources.js';
import {merchantGear,rudderRange} from '../src/dynamics.js';
import {orders} from '../src/orders.js';

const fleet=[
  ['coastal499',75,12,4.2,12],
  ['box499',77.5,12.5,3.8,12],
  ['oil499',63,10,4.2,11.5],
  ['cement499',75,12,4.2,12.5]
];

for(const [id,length,beam,draft,serviceKnots] of fleet){
  const s=ships[id];
  test(id+' | 499 GT particulars, merchant telegraph and published assumptions',()=>{
    assert.deepEqual([s.gt,s.length,s.beam,s.draft,s.maxKnots,s.serviceKnots],[499,length,beam,draft,serviceKnots,serviceKnots]);
    assert.equal(s.appearance,id);
    assert.ok(s.domesticOnly&&s.coastal499&&s.handlingEstimate&&s.draftEstimate);
    assert.equal(!!s.joystick,id==='coastal499');
    assert.ok(s.bowThruster&&merchantGear(s));
    assert.equal(!!s.dangerousCargo,id==='oil499');
    assert.equal(rudderRange(s),35);
    assert.equal(orders(s).ahead.at(-1).v,serviceKnots);
    assert.equal(orders(s).astern.at(-1).v,-s.reverseKnots);
    const credit=sourceLedger.vessels[id];
    assert.equal(credit.name[0],s.name);
    assert.ok(credit.refs.some(r=>r.url?.endsWith('/docs/coastal499.md')));
    assert.match(credit.note[0],/推定/);
    assert.match(modelFigures(id),/499 GT/);
    if(id==='box499')assert.match(modelFigures(id),/118 TEU/);
  });

  test(id+' | calm-water full helm and crash stop from service speed',()=>{
    const {turn,stopMax,compareKnots}=performanceTrials(s);
    assert.equal(turn.angle,35);
    assert.equal(turn.knots,serviceKnots);
    assert.ok(turn.tactical>=3*length&&turn.tactical<=4*length);
    assert.ok(stopMax.metres>=5*length&&stopMax.metres<=7*length);
    assert.ok(stopMax.seconds>0&&Number.isFinite(stopMax.seconds));
    assert.ok(compareKnots<=serviceKnots);
    const html=performanceCard(id);
    assert.ok(html.includes('対水'+serviceKnots+' ktから右舵35°'));
    assert.ok(html.includes('停止距離・時間 · '+serviceKnots+' kt'));
    assert.equal(html.includes('ジョイスティック'),id==='coastal499');
    if(id==='oil499')assert.doesNotMatch(html,/12 kt/);
  });
}
