import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise,KNOT,stepBoat} from '../src/dynamics.js';
import {commandHelm,orders,settleHelm} from '../src/orders.js';
const dt=1/60;
const advance=(b,n=1)=>{while(n--){stepBoat(b,dt);settleHelm(b);}};
test('helm menu changes with signed through-water speed at the 20 kt boundary',()=>{
  for(const v of [12,19.99,20,21,24,30]){
    assert.deepEqual(orders(ships.escort,v).angles,v<20?[-30,-15,0,15,30]:[-20,-10,0,10,20]);
    const b=setCruise(createBoat(ships.escort),v);
    for(const a of (v<20?[-20,-10,10,20]:[-30,-15,15,30])){
      commandHelm(b,a);assert.equal(b.rudder,0);assert.equal(b.helm,0);
    }
  }
});
test('order changes with the speed regime, physical travel stays continuous',()=>{
  for(const side of [-1,1])for(const order of [15,30]){
    const b=setCruise(createBoat(ships.escort),12);
    commandHelm(b,side*order);advance(b,14/dt);
    assert.equal(b.actualRudder,side*order);
    b.speed=21*KNOT;settleHelm(b);
    const high=side*(order===15?10:20);
    assert.equal(b.helm,high);assert.equal(b.rudder,high);
    assert.equal(b.actualRudder,side*order);
    b.speed=26*KNOT;advance(b);
    assert.ok(Math.abs(b.actualRudder-side*order)<=dt*b.spec.rudderRate+1e-8);
    b.speed=19.9*KNOT;settleHelm(b);
    assert.equal(b.helm,side*15);assert.equal(b.rudder,side*15);
  }
});
test('automatic counter order 5°/10° operates to both sides above 20 kt',()=>{
  for(const side of [-1,1])for(const order of [10,20]){
    const b=setCruise(createBoat(ships.escort),26);
    commandHelm(b,order*side);advance(b,12/dt);
    assert.equal(b.actualRudder,side*order);
    commandHelm(b,0);assert.equal(b.rudder,-side*order/2);
    advance(b,46/dt);assert.equal(b.actualRudder,0);assert.equal(b.counter,null);
  }
});
test('2° of actual blade travel produces more yaw rate at higher STW',()=>{
  const samples=[12,24].map(v=>{
    const b=setCruise(createBoat(ships.escort),v);
    commandHelm(b,v===12?15:10);
    for(let i=0;i<60 && b.actualRudder<2;i++)advance(b);
    assert.ok(Math.abs(b.actualRudder-2)<.05);
    return b.yawRate;
  });
  assert.ok(samples[1]>samples[0]&&samples[0]>0);
});
