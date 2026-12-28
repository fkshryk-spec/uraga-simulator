import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {checkHayatomo} from '../src/hayatomo-traffic.js';
import {inHayatomo} from '../src/hayatomo-reach.js';

function moving(lon,lat,v,h){
  const r=h*Math.PI/180;
  return {...project(lon,lat),speed:v,dx:v*Math.sin(r),dz:-v*Math.cos(r),active:true};
}
const middle=(v,h=65.73)=>moving(130.962,33.96507,v,h);
const east=(v,h=65.73)=>moving(130.964,33.96582,v,h);
const west=(v,h=65.73)=>moving(130.961,33.9647,v,h);
function run(own,traffic,mode='kanmonEast'){
  const sim={west:{},own,traffic,mode};
  const original={...own};
  checkHayatomo(sim,own.dx,own.dz);
  assert.deepEqual(own,original);
  return sim.west.overtakeWarning;
}
test('Same-direction closing over ground, both directions, no change to own orders',()=>{
  assert.equal(run(middle(6),[east(4)]),true);
  assert.equal(run(middle(6,245),[west(4,245)],'kanmon'),true);
  assert.equal(run(middle(6,245),[west(4,245)],'kureKanmon'),true);
  assert.equal(run(middle(6),[{...east(8),giveWayFactor:.5}]),true);
  assert.equal(run(middle(5),[east(5)]),false);
  assert.equal(run(middle(4),[east(5)]),false);
  assert.equal(run(middle(7),[west(3)]),false);
  assert.equal(run(middle(7),[east(4,245)]),false);
  assert.equal(run(middle(7),[east(4,155)]),false);
  assert.equal(run(middle(7),[{...east(4),active:false}]),false);
  assert.equal(run(middle(7),[east(0)]),false);
});
test('SOG advantage is not enough when the range is increasing',()=>{
  const a=middle(6,103);
  const b=east(5.9);
  assert.ok((b.x-a.x)*(a.dx-b.dx)+(b.z-a.z)*(a.dz-b.dz)<0);
  assert.equal(run(a,[b]),false);
});
test('No warning or speed cap outside the reach or on other routes. Clear stale alerts.',()=>{
  const a=moving(130.9576,33.962,8,41);
  const b=moving(130.959,33.9633,4,41);
  assert.ok(!inHayatomo(a)&&inHayatomo(b));
  const sim={west:{overtakeWarning:true},mode:'kanmonEast',own:a,traffic:[b]};
  checkHayatomo(sim,a.dx,a.dz);
  assert.equal(sim.west.overtakeWarning,false);
  run(b,[a]);
  assert.equal(a.giveWayFactor,undefined);
  const other=middle(7);
  assert.equal(run(east(3),[other],'kurushima'),undefined);
  assert.equal(other.giveWayFactor,undefined);
});
test('Slow a queue from its head, retain stricter give-way limits and respect a player ahead',()=>{
  for(const reversed of [false,true]){
    const leader=east(2),second=middle(5),third=west(7);
    const queue=[leader,second,third];
    run(moving(139.7,35.3,0,0),reversed?queue.reverse():queue);
    assert.equal(leader.giveWayFactor,undefined);
    for(const t of [second,third]){
      assert.equal(t.giveWayRule,'hayatomo');
      assert.ok(t.speed*t.giveWayFactor<=2.000001);
    }
  }
  const follower=middle(6);
  run(east(3),[follower]);
  assert.equal(follower.giveWayTo,'自船');
  assert.ok(follower.giveWayFactor<=.5);
  follower.giveWayFactor=.1;
  run(east(3),[follower]);
  assert.equal(follower.giveWayFactor,.1);
  const goingWest=east(6,245);
  run(west(3,245),[goingWest],'kanmon');
  assert.ok(goingWest.giveWayFactor<=.5);
});
