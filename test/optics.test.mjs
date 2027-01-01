import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {TICK,MAJOR,tickLength,milPixel,opticFov,rangeByLength,rangeByMil,canUseWing,binocularField,reticleLimits} from '../src/optics.js';

test('Binoculars · both sides of the horizon share one uninterrupted field',()=>{
  for(const [w,h] of [[1440,900],[1920,1080],[844,390],[390,844]]){
    const field=binocularField(w,h);
    for(let i=-48;i<=48;i++)assert.ok(field.contains(i*w/100,0));
    for(const s of [-1,1]){
      assert.ok(field.contains(s*field.offset,h*.48));
      assert.ok(!field.contains(s*w/2,h/2));
      assert.ok(field.contains(0,s*(field.centreHeight-1)));
      assert.ok(!field.contains(0,s*(field.centreHeight+1)));
    }
  }
});
test('Binoculars · extended lateral scale covers a broadside ship at both magnifications',()=>{
  for(const [w,h] of [[1440,900],[1920,1080],[844,390]]){
    for(const zoom of [7,20]){
      const focal=h*.5/Math.tan(opticFov(55,zoom)*Math.PI/360);
      const {horizontal,vertical}=reticleLimits(w,h,binocularField(w,h),focal);
      assert.ok(horizontal>vertical);
      assert.ok(horizontal>=(zoom===7?50:22));
      assert.ok(milPixel(vertical,focal)<h/2-55);
      assert.equal(milPixel(-horizontal,focal),-milPixel(horizontal,focal));
    }
  }
});

test('Reticle · 5 mrad minor ticks, 10 mrad major ticks, true angular projection',()=>{
  assert.deepEqual([TICK,MAJOR],[5,10]);
  for(const angle of [-35,-15,-5,5,15,35])assert.equal(tickLength(angle)*2,tickLength(angle+5));
  const focal=(deg,h)=>h/2/Math.tan(deg*Math.PI/360);
  for(const mag of [7,20])for(const h of [390,720,900,1440])for(const base of [54,55]){
    const f=focal(opticFov(base,mag),h);
    assert.ok(Math.abs(f/focal(base,h)-mag)<1e-10);
    for(const m of [-50,-10,-5,5,10,50])assert.ok(Math.abs(1000*Math.atan(milPixel(m,f)/f)-m)<1e-9);
  }
});
test('Reticle · known height, flat-sea dip and aspect corrected length',()=>{
  assert.equal(rangeByMil(10,40),250);
  assert.equal(rangeByMil(11.42,10),1142);
  for(const bad of [0,-1,NaN,Infinity]){
    assert.equal(rangeByMil(10,bad),null);
    assert.equal(rangeByMil(bad,10),null);
  }
  assert.equal(rangeByLength(100,30,300,50),2000);
  assert.ok(Math.abs(rangeByLength(100,20,350,50)-1000)<1e-9);
  for(const b of [90,270,NaN,-1,380])assert.equal(rangeByLength(100,90,b,20),null);
});
test('Wing position follows eligible hulls only',()=>{
  const ids=Object.keys(ships).filter(k=>canUseWing(ships[k])).sort();
  assert.deepEqual(ids,['escort','escort133','escort150','escort161','escort190','escort197','escort248']);
});
