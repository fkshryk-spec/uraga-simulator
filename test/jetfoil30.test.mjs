import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {foilLift,foilExtension,foilStage,foilDraft} from '../src/jetfoil.js';
import {createBoat,KNOT,setCruise,stepBoat} from '../src/dynamics.js';
import {commandHelm,commandSpeed,orders} from '../src/orders.js';
import {dockingGear,dockingStep,dockingOrder,setDocking} from '../src/docking-drive.js';
import {performanceCard,performanceTrials} from '../src/performance-card.js';
import {sourceLedger} from '../src/ship-sources.js';
import {advanceFrame,makeCoast,situations,startSim,STEP} from '../src/simulation.js';

const p=ships.jetfoil30;
test('Jetfoil · generic selectable craft, distinct from the scheduled high-speed contact',()=>{
  assert.deepEqual([p.name,p.length,p.beam,p.serviceKnots,p.maxKnots],['ジェットフォイル30m級',30.3,8.5,43,43]);
  assert.equal(ships.jetfoil.model,'jetfoil');
  assert.ok(ships.jetfoil.points.length&&!ships.jetfoil.reverseKnots);
  assert.deepEqual(orders(p).ahead.map(c=>c.v),[1,3,6,10,15,20,30,43]);
  assert.ok(orders(p).astern.every(c=>c.v<0));
  assert.ok(sourceLedger.vessels.jetfoil30.refs.some(r=>r.url===p.draftSource));
  assert.match(performanceCard(p),/推定/);
  assert.match(performanceCard(p,true),/Twin waterjets/);
  for(const suffix of ['','-south','-inbound','-outbound']){
    const id='jetfoil30'+suffix;
    assert.equal(situations[id][0],'jetfoil30');
    const s=startSim(ships,{features:[]},makeCoast(coast),id);
    advanceFrame(s,.1);
    assert.equal(s.ended,null);
    assert.ok(s.draft>=1.85&&s.draft<=4.9);
  }
});
test('Jetfoil · immersed foil deployment, continuous lift, landing and no lift astern',()=>{
  assert.deepEqual([-43,0,4,8,12].map(foilExtension),[0,0,0,.5,1]);
  assert.deepEqual([-43,0,15,20,25,43].map(foilLift),[0,0,0,.5,1,1]);
  assert.deepEqual([4,15,20,25,35,43].map(foilStage),['hull','hull','rising','rising','foil','foil']);
  assert.equal(foilDraft(0),2.2);
  assert.equal(foilDraft(12),4.9);
  assert.ok(Math.abs(foilDraft(43)-1.85)<1e-6);
  const b=createBoat(p);
  commandSpeed(b,43);
  let previous=0,time=0,foilborne=false;
  for(;time<180;time+=STEP){
    stepBoat(b,STEP);
    const k=b.speed/KNOT,lift=foilLift(k);
    assert.ok(previous<=lift&&lift-previous<.01);
    if(!foilborne&&foilStage(k)==='foil'){
      foilborne=true;
      assert.ok(time>=60&&time<=120);
      assert.ok(-b.z>=900&&-b.z<=1800);
    }
    previous=lift;
  }
  assert.ok(foilborne&&Math.abs(b.speed/KNOT-43)<.01);
  commandSpeed(b,3);
  for(let t=0;t<110;t+=STEP){
    stepBoat(b,STEP);
    const lift=foilLift(b.speed/KNOT);
    assert.ok(lift<=previous&&previous-lift<.01);
    previous=lift;
  }
  assert.ok(Math.abs(b.speed/KNOT-3)<.01&&previous===0);
  const stopped=performanceTrials(p).stopMax;
  assert.ok(stopped.metres>80&&stopped.metres<125);
});
test('Jetfoil · jet commands, bucket reversal, banked yaw and bow-only tunnel',()=>{
  assert.equal(dockingGear(p).kind,'jet');
  const run=(port,starboard,rudder=0,bow=0)=>{
    const s={own:createBoat(p)};
    assert.ok(setDocking(s,true));
    assert.ok(!dockingOrder(s,{stern:1}));
    assert.ok(dockingOrder(s,{port,starboard,rudder,bow}));
    for(let t=0;t<10;t+=STEP)dockingStep(s.own,STEP);
    return s.own;
  };
  const ahead=run(.5,.5,20),astern=run(-.5,-.5,20),pivot=run(.75,-.75);
  assert.ok(ahead.heading>0&&ahead.speed>0);
  assert.ok(astern.heading<0&&astern.speed<0);
  assert.ok(!pivot.speed&&pivot.heading>0);
  assert.ok(run(0,0,0,1).heading>0&&run(0,0,0,-1).heading<0);
  const b=setCruise(createBoat(p),43);
  assert.ok(!setDocking({own:b},true));
  commandHelm(b,30);
  for(let t=0;t<16;t+=STEP)stepBoat(b,STEP);
  assert.ok(b.yawRate>0&&b.yawRate<.12&&foilStage(b.speed/KNOT)==='foil');
});
