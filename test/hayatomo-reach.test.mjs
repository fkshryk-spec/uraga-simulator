import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {inHayatomo,inHayatomoFairway,hayatoPosition} from '../src/hayatomo-reach.js';

test('Hayatomo starts at the west edge of the bridge, not the centre of its deck',()=>{
  const deck=project(130.9593,33.9614);
  const west=m=>({x:deck.x-m*Math.sin(32.49*Math.PI/180),z:deck.z+m*Math.cos(32.49*Math.PI/180)});
  assert.ok(inHayatomo(west(14)));
  assert.ok(!inHayatomo(west(15)));
  assert.ok(inHayatomoFairway(west(15)));
});

test('the eastern gate is oblique, on the 130 degree ray from Hinoyamashita',()=>{
  // Independent checks on two sides of the track. Both points in each pair
  // are in the fairway, with the same longitude and opposite gate signs.
  for(const [lon,south,north] of [[130.964,33.966,33.967],[130.966,33.9647,33.9657]]){
    assert.ok(inHayatomo(project(lon,south)));
    assert.ok(!inHayatomo(project(lon,north)));
    assert.ok(inHayatomoFairway(project(lon,north)));
  }
});

test('both sides of the statutory fairway clip the gates, including the Moji bend',()=>{
  for(const p of [project(130.958,33.9656),project(130.963,33.961)]){
    assert.ok(hayatoPosition(p).along>0 && hayatoPosition(p).along<788);
    assert.ok(!inHayatomoFairway(p));
    assert.ok(!inHayatomo(p));
  }
  assert.ok(inHayatomo(project(130.9595445,33.9651262)));
  assert.ok(inHayatomo(project(130.9635,33.9625)));
  assert.ok(!inHayatomo(project(139.74,35.30)));
});

test('stationing follows the training track eastward across the bend and both approaches',()=>{
  const samples=[[130.9576,33.962],[130.95771109,33.9620743],[130.9602,33.9644],
    [130.9645,33.966],[130.9648,33.96612]].map(ll=>project(...ll));
  const positions=samples.map(hayatoPosition);
  assert.deepEqual(samples.map(inHayatomoFairway),[true,true,true,true,true]);
  assert.deepEqual(samples.map(inHayatomo),[false,true,true,true,false]);
  assert.ok(Math.abs(positions[1].along)<0.1);
  assert.ok(positions[0].along<0 && positions[4].along>788);
  assert.ok(positions.every(({along,offset},i)=>offset<4 && (!i || along>positions[i-1].along)));
  assert.ok(Math.abs(positions[0].bearing-41.26)<0.1);
  assert.ok(Math.abs(positions[4].bearing-65.73)<0.1);
});

test('offset is unsigned and measured normal to a segment in simulator metres',()=>{
  const a=project(130.9602,33.9644),b=project(130.974,33.9695);
  const m={x:a.x+.2*(b.x-a.x),z:a.z+.2*(b.z-a.z)};
  const len=Math.hypot(b.x-a.x,b.z-a.z);
  for(const sign of [-1,1]){
    const p={x:m.x+sign*98*(a.z-b.z)/len,z:m.z+sign*98*(b.x-a.x)/len};
    const {offset,along}=hayatoPosition(p);
    assert.ok(Math.abs(offset-98)<1e-6);
    assert.ok(Math.abs(along-hayatoPosition(m).along)<1e-6);
  }
});
