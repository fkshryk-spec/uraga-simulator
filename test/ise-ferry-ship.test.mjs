import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {dockingGear,dockingStep,dockingOrder,rudderPreset,setDocking} from '../src/docking-drive.js';
import {createBoat} from '../src/dynamics.js';
import {performanceCard,performanceTrials} from '../src/performance-card.js';
import {modelFigures,sourceLedger} from '../src/ship-sources.js';
import {positionMessage,positionReport} from '../src/ghost-session.js';
import {gear} from '../src/anchor.js';

const p=ships.ferry73;
test('Toba · public particulars stay distinct from the existing 79 m ferry',()=>{
  assert.deepEqual([p.length,p.beam,p.draft,p.gt,p.displacementTons,p.engineKw,p.maxKnots],
    [73.32,13.8,3.811,2333,1977,2998,16.3]);
  assert.equal(p.draftEstimate,false);
  assert.equal(p.handlingEstimate,true);
  assert.equal(sourceLedger.vessels.ferry73.refs[0].url,p.draftSource);
  assert.match(modelFigures('ferry73',true),/Draft 3\.811 m/);
  assert.match(performanceCard(p),/推定/);
  assert.match(performanceCard(p,true),/Twin FPP assumed/);
  assert.ok(!/[ぁ-んァ-ン一-龯]/u.test(performanceCard(p,true)));
  assert.equal(ships.ropax.length,79);
  assert.equal(dockingGear(ships.ropax).stern,true);
  assert.equal(gear(p).kg,1440);
  assert.equal(gear(p).mm,40);
  const {turn,stop12,stopMax}=performanceTrials(p);
  assert.ok(turn.tactical>2*p.length&&turn.tactical<5*p.length);
  assert.ok(stopMax.metres>stop12.metres&&stop12.metres>p.length);
});

test('Toba · rated bow jet, no stern jet and independently reversible twin shafts',()=>{
  const d=dockingGear(p);
  assert.deepEqual([d.kind,d.pitch,d.rotation,d.bow,d.stern],['twin','FPP','outward',true,false]);
  assert.equal(p.bowThrusterTf,7);
  for (const s of [-1,1]){
    const sim={own:createBoat(p)};
    assert.ok(setDocking(sim,true));
    assert.equal(dockingOrder(sim,{stern:s}),false);
    assert.ok(dockingOrder(sim,{bow:s}));
    for(let i=0;i<600;i++)dockingStep(sim.own,1/60);
    assert.ok(s*sim.own.x>.1&&s*sim.own.heading>0);
    const turn={own:createBoat(p)};
    assert.ok(setDocking(turn,true));
    assert.ok(dockingOrder(turn,{port:s*.65,starboard:-s*.65}));
    for(let i=0;i<1200;i++)dockingStep(turn.own,1/60);
    assert.ok(s*turn.own.heading>.01&&Math.abs(turn.own.speed)<1e-6);
    assert.ok(rudderPreset(turn,'v'));
    assert.equal(turn.own.docking.order.portRudder,35);
    assert.equal(turn.own.docking.order.starboardRudder,-35);
  }
});

test('Toba · local ghost round trip preserves the new civilian appearance',()=>{
  const data=positionMessage('1234567890abcdef',p,{lon:136.85,lat:34.48},32,1);
  const record=positionReport(data,Date.now());
  assert.equal(record.model,'ferry73');
  assert.equal(record.enLabel,'Ferry');
  assert.equal(record.label,'フェリー');
});
