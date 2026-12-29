import test from 'node:test';
import assert from 'node:assert/strict';
import {routes} from '../src/north-routes.js';
import {chart,embark,initial,advance,rejoin,offset,move} from '../src/north-voyage.js';
import {wrap} from '../src/north-weather.js';

const now=Date.UTC(2026,8,7);
const route=id=>chart(routes.find(r=>r.id===id));

test('Manual steering updates progress and pilot recaptures a sliding target in all five regions',()=>{
  for(const id of ['ne','nw','is','fk','cu']){
    const t=route(id);
    for(const helm of [0,5,20,35]){
      const s=embark(initial(t),t,now);
      advance(s,t,{},600);
      const before=s.at;
      s.pilot=false;s.helm=helm;
      advance(s,t,{},180);
      assert.notEqual(s.at,before,id);
      assert.equal(s.segment,t.position(s.at).segment);
      const old={...s};
      rejoin(s,t);
      assert.equal(offset(old,s).d,0);
      for(let i=0;i<800&&s.rejoining;i++){
        const p={...s};
        advance(s,t,{},1);
        assert.ok(Math.abs(wrap(s.heading-p.heading))<=1.80001);
        assert.ok(offset(p,s).d<10);
      }
      assert.ok(!s.rejoining,id+' rudder '+helm);
      assert.ok(offset(s,t.position(s.at)).d<.25);
    }
  }
});

test('Pilot slows for reversals, turns in place, and holds the requested intermediate stop',()=>{
  const t=chart({id:'turn',region:'cu',points:[
    [-82,23,'A'],[-82,23.01,'B'],[-82,23,'C'],[-81,23,'D']
  ]});
  const s=embark({...initial(t),end:2},t,now);
  let turning=0,arrivalSpeed;
  for(let i=0;i<3000&&!s.done;i++){
    const p={...s};
    advance(s,t,{},1);
    if(s.pivoting){
      assert.ok(p.speed<.2);
      assert.equal(s.at,t.stages[1].at);
      assert.equal(s.speed,0);
      turning++;
    }
    const delta=offset(p,s);
    if(delta.d>.01)assert.ok(Math.abs(wrap(delta.heading-s.heading))<3);
    if(s.done)arrivalSpeed=p.speed;
  }
  assert.ok(turning>90);
  assert.ok(arrivalSpeed<.2);
  assert.equal(s.speed,0);
  assert.equal(s.at,t.stages[2].at);
  assert.equal(s.segment,'C');
  const arrived=JSON.stringify(s);
  advance(s,t,{},3600);
  assert.equal(JSON.stringify(s),arrived);
});

test('Returning from an offset end position does not arrive at the projected point',()=>{
  const t=chart({id:'pier',region:'cu',points:[[-82,23,'A'],[-82,23.01,'B']]});
  const s=embark(initial(t),t,now);
  Object.assign(s,move(t.points[1],150,-20));
  rejoin(s,t);
  assert.equal(s.at,s.until);
  assert.ok(s.rejoining);
  advance(s,t,{},20);
  assert.ok(!s.done);
  const resumed=JSON.parse(JSON.stringify(s));
  advance(resumed,t,{},1000);
  assert.ok(resumed.done);
  assert.ok(offset(resumed,t.points[1]).d<.25);
});

test('Paused save preserves escort position and does not advance ship or ice state',()=>{
  const t=route('ne');
  const s=embark({...initial(t),start:3,mode:'manual',manual:10,easy:false,weather:'manual',phenomenon:'吹雪'},t,now);
  s.iceState.timer=210;
  s.paused=true;
  const before=JSON.stringify(s);
  const {ice}=advance(s,t,{},120);
  assert.ok(ice.rescuing&&ice.ships.some(v=>v.side>0));
  assert.equal(JSON.stringify(s),before);
  const copy=JSON.parse(before);
  assert.deepEqual(advance(copy,t,{},0).ice.ships,ice.ships);
  copy.paused=false;
  advance(copy,t,{},15);
  assert.equal(copy.iceState.timer,225);
});

test('Manual pilot updates leg at the date line without losing course progress',()=>{
  const t=chart({id:'seam',region:'cu',points:[
    [179.996,20,'A'],[-179.999,20,'B'],[-179.97,20,'C']
  ]});
  const s=embark({...initial(t),weather:'manual',phenomenon:'晴れ'},t,now);
  s.pilot=false;
  advance(s,t,{},240);
  assert.equal(s.index,1);
  assert.equal(s.segment,'B');
  assert.ok(s.lon<0&&s.at>t.points[1].at&&s.at<s.until);
});
