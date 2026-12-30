import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {dockingGear} from '../src/docking-drive.js';
import {performanceTrials} from '../src/performance-card.js';
import {createBoat,setCruise,stepBoat} from '../src/dynamics.js';
import {commandHelm,settleHelm} from '../src/orders.js';
import {STEP} from '../src/simulation.js';
import {excluded,restrictSelect} from '../src/passage-rules.js';

const hull=ships.container400;
test('Koyo–Kure departure cannot spawn a 400 m hull across the coast',()=>{
  const option={value:'container400',dataset:{},textContent:hull.name};
  const menu={value:option.value,options:[option]};
  restrictSelect(menu,'koyoKure',false);
  assert.ok(option.disabled);
  assert.match(option.title,/陸地/);
  assert.notEqual(menu.value,option.value);
  assert.match(excluded('koyoKure',option.value,true),/overlaps land/);
  for(const mode of ['bayTokyo','irago','longbeach'])assert.equal(excluded(mode,option.value),'');
});
test('400 m model uses the 24-row hull and two bow tunnels under one control',()=>{
  const gear=dockingGear(hull);
  assert.deepEqual([hull.length,hull.beam,hull.draft,hull.capacityTEU,hull.containerRows],[400,61.3,16.5,24346,24]);
  assert.deepEqual([hull.shafts,hull.bowThrusters,hull.bowThrusterKw],[1,2,3000]);
  assert.deepEqual([gear.kind,gear.pitch,gear.bow,gear.stern,gear.maxRudder],['single','FPP',true,false,35]);
  assert.ok(hull.draftEstimate&&hull.handlingEstimate);
});
for(const side of [-1,1]){
  test('400 m hard-over trial, full ahead, rudder '+side*35+'°',()=>{
    const b=setCruise(createBoat(hull),hull.maxKnots);
    commandHelm(b,side*35);
    let advance=null;
    for(let i=0;i<500/STEP;i++){
      const {x,z,heading}=b;
      stepBoat(b,STEP);
      settleHelm(b);
      if(advance===null&&side*b.heading>=Math.PI/2){
        const fraction=(side*Math.PI/2-heading)/(b.heading-heading);
        advance=-z-(b.z-z)*fraction;
      }
      if(side*b.heading>=Math.PI){
        const fraction=(side*Math.PI-heading)/(b.heading-heading);
        const tactical=side*(x+(b.x-x)*fraction);
        assert.ok(advance>0&&advance<4.5*hull.length);
        const drop=1-b.speed/(hull.maxKnots*1852/3600);
        assert.ok(drop>.30&&drop<.35);
        assert.ok(tactical>3*hull.length&&tactical<4*hull.length);
        assert.ok(Math.abs(tactical-1287.15)<.1);
        assert.ok(Math.abs((i+fraction)*STEP-244.54)<.1);
        return;
      }
    }
    assert.fail('Did not reach a 180 degree change in heading');
  });
}
test('400 m track reach is measured separately at 12 kt and maximum speed',()=>{
  const {stopMax,stop12,turn}=performanceTrials(hull);
  assert.ok(stopMax.metres>6*hull.length&&stopMax.metres<10*hull.length);
  assert.ok(Math.abs(stopMax.metres-3778.59)<.1&&Math.abs(stopMax.seconds-536.11)<.1);
  assert.ok(Math.abs(stop12.metres-1711.85)<.1&&Math.abs(stop12.seconds-406.66)<.1);
  assert.ok(turn.knots===12&&turn.angle===30&&Math.abs(turn.tactical-1429.30)<.1);
});
