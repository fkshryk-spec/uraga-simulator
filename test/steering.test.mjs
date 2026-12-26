import { test } from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise,stepBoat,KNOT} from '../src/dynamics.js';
import {commandHelm,settleHelm} from '../src/orders.js';

const dt=1/60;
function tick(b){
  const prev=b.actualRudder;
  stepBoat(b,dt);
  settleHelm(b);
  assert.ok(Math.abs(b.actualRudder-prev)<=b.spec.rudderRate*dt+1e-10);
  assert.ok(Math.abs(b.rudderVelocity)<=b.spec.rudderRate+1e-10);
  assert.ok(Math.abs(b.actualRudder)<=30);
}

// Times from issuing the order at rest to a stopped blade, not just the
// interval during which the indicator rounds the reading to the target.
for(const [spec,times] of [
  [ships.escort,[7.50,13.53,25.53]],
  [ships.container,[7.52,13.52,25.52]],
  [ships.vlcc,[7.52,13.52,25.52]],
  [ships.pleasure,[1.68,2.83,5.15]]
]){
  test(spec.model+' follow-up steering decelerates near the target and settles on both sides',t=>{
    for(const side of [-1,1]){
      const b=createBoat(spec);
      const seconds=[];
      for(const [i,a] of [15,30,-30].entries()){
        if(i<2)setCruise(b,12);
        commandHelm(b,side*a);
        let steps=0,peak=0,slow=false;
        const goal=a*side;
        const sign=Math.sign(goal-b.actualRudder);
        while(b.actualRudder!==goal && ++steps<30/dt){
          tick(b);
          const remaining=sign*(goal-b.actualRudder);
          assert.ok(remaining>=0);
          peak=Math.max(peak,Math.abs(b.rudderVelocity));
          if(remaining>0 && remaining<.1 && Math.abs(b.rudderVelocity)<peak*.3)slow=true;
        }
        assert.ok(slow);
        assert.ok(peak>spec.rudderRate*.99);
        assert.equal(b.actualRudder,goal);
        assert.equal(b.rudderVelocity,0);
        assert.ok(Math.abs(steps*dt-times[i])<.03);
        seconds.push((steps*dt).toFixed(2));
      }
      t.diagnostic((side>0?'S':'P')+' 0→15, 0→30, 30→opposite 30: '+seconds.join(' / ')+' s');
    }
  });
}

for(const [spec,knots,angle,opposite] of [
  [ships.escort,12,15,7],[ships.escort,12,30,15],[ships.escort,23,10,5],[ships.escort,23,20,10],
  [ships.escort,-12,15,7],[ships.container,12,15,7],[ships.container,12,30,15],[ships.vlcc,12,30,15]
]){
  test(spec.model+' at '+knots+' kt / '+angle+'° orders '+opposite+'° counter, then midships before yaw stops',t=>{
    for(const side of [-1,1]){
      const b=setCruise(createBoat(spec),knots);
      commandHelm(b,side*angle);
      for(let i=0;i<30/dt;i++)tick(b);
      assert.equal(b.actualRudder,side*angle);
      commandHelm(b,0);
      assert.equal(b.helm,0);
      assert.equal(b.rudder,-side*opposite);
      let n=0,cross,peak=0,release,mid;
      const sign=Math.sign(b.yawRate);
      while(b.counter && ++n<60/dt){
        tick(b);
        assert.ok(sign*b.yawRate>=-1e-8);
        if(!cross && side*b.actualRudder<0)cross=n;
        if(!release && !b.rudder){
          assert.ok(sign*b.yawRate>0 && side*b.actualRudder<0);
          release=n;
        }
        if(cross && !mid && !b.actualRudder)mid=n;
        peak=Math.max(peak,-side*b.actualRudder);
      }
      assert.ok(cross<release && release<mid && mid<=n);
      assert.ok(peak>.5 && peak<=opposite);
      assert.equal(b.counter,null);
      assert.equal(b.rudder,0);
      assert.equal(b.actualRudder,0);
      assert.equal(b.rudderVelocity,0);
      assert.equal(b.yawRate,0);
      if(side>0)t.diagnostic('Actual counter peak '+peak.toFixed(2)+'°, cross / release / midships / settle: '+
        [cross,release,mid,n].map(i=>(i*dt).toFixed(2)).join(' / ')+' s');
    }
  });
}

test('speed interlock and loss of headway apply during automatic counter',()=>{
  for(const [angle,target] of [[15,-5],[30,-10]]){
    const b=setCruise(createBoat(ships.escort),12);
    commandHelm(b,angle);
    for(let i=0;i<15/dt;i++)tick(b);
    commandHelm(b,0);
    b.speed=20*KNOT;
    settleHelm(b);
    assert.equal(b.rudder,target);
    assert.equal(b.actualRudder,angle);
    b.speed=0;
    settleHelm(b);
    assert.equal(b.counter,null);
    assert.equal(b.rudder,0);
    assert.equal(b.actualRudder,angle);
  }
});
