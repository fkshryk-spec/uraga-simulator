import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoat,stepBoat,KNOT} from '../src/dynamics.js';
import ships from '../data/ships.json' with {type:'json'};
import {commandSpeed} from '../src/orders.js';
import {strokeDrive,oarSplash} from '../src/cutter-stroke.js';

test('three distinct draws, recovery, water sound and stowed oars',()=>{
  const b={throttle:1};
  assert.equal(oarSplash(b),0);
  let sum=0,active=false,peaks=0;
  for(let n=0;n<360;n++){
    const power=strokeDrive(b,60/33/360,1);
    if(power>.1&&!active)peaks++;
    active=power>.1;
    sum+=power/360;
    if(n===23)assert.ok(oarSplash(b)>.9);
  }
  assert.equal(peaks,3);
  assert.ok(Math.abs(sum-1)<1e-6);
  b.rig={mode:'sail'};
  assert.equal(strokeDrive(b,.02,1),0);
  assert.equal(oarSplash(b),0);
});
for(const name of ['cutter9','cutterWhite'])test(name+' · rowing trial · 6 kt nominal, 7 kt cap',()=>{
  for(const v of [6,7]){
    const b=createBoat({...ships[name],aheadGain:1.12,asternGain:.57});
    commandSpeed(b,v);
    let top=0,avg=0;
    for(let i=0;i<4500;i++){
      stepBoat(b,1/30);
      const kt=b.speed/KNOT;
      top=Math.max(kt,top);
      if(i>=3900)avg+=kt/600;
    }
    assert.ok(top<=7.001);
    assert.ok(Math.abs(avg-v)<.15);
  }
});
