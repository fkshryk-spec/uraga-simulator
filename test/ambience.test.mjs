import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,KNOT,setCruise,setPivot,stepBoat} from '../src/dynamics.js';
import {commandSpeed} from '../src/orders.js';
import {presetWeather} from '../src/weather.js';
import {ambientState} from '../src/ambience.js';

const own=createBoat(ships.container);
const weatherState=weather=>ambientState({own,feed:{weather}});
const preset=name=>weatherState(presetWeather(name,own,0));

test('swell varies in strength and period with the sea, independently of time warp',()=>{
  const fair=preset('fair'),rough=preset('rough');
  assert.ok(rough.wash>fair.wash);
  assert.ok(rough.period>fair.period);
  assert.deepEqual(ambientState({own,timeScale:200}),ambientState({own,timeScale:1}));
  const manual=ambientState({own,anchor:{override:true,wind:15,from:90}},2);
  assert.equal(manual.wind,15);
  assert.ok(manual.wave>fair.wave);
});

test('rain follows the reporting interval, amount and weather code without sounding in snow or fog',()=>{
  assert.equal(preset('fog').wet,0);
  assert.equal(preset('fair').wet,0);
  assert.ok(preset('rough').wet>preset('rain').wet);
  assert.equal(weatherState({code:63,precipitation:1.5,interval:900}).wet,preset('rain').wet);
  assert.equal(weatherState({code:63,precipitation:0,interval:900}).wet,0);
  assert.equal(weatherState({code:73,precipitation:2,interval:3600}).wet,0);
  assert.ok(weatherState({code:63}).wet>0);
});

test('wind follows speed and course over ground, including sternway and current',()=>{
  const feed={weather:{wind:8,from:0}};
  const head=ambientState({own,feed,cog:0,sog:10});
  const aft=ambientState({own,feed,cog:180,sog:10});
  assert.equal(head.wind,8+10*KNOT);
  assert.ok(aft.air<weatherState(feed.weather).air);
  assert.ok(head.air>weatherState(feed.weather).air);
  assert.equal(ambientState({own:{...own,speed:-10*KNOT},feed}).wind,aft.wind);
});

test('engine follows delivered thrust through spin-up, coasting and reverse',()=>{
  const b=createBoat(ships.container);
  const state=()=>ambientState({own:b});
  commandSpeed(b,b.spec.maxKnots);
  assert.equal(state().rpm,0);
  stepBoat(b,.1);
  const start=state();
  assert.ok(start.rpm>0);
  for(let i=0;i<100;i++)stepBoat(b,.1);
  assert.ok(state().pulse>start.pulse);
  commandSpeed(b,0);
  assert.ok(state().rpm>0);
  b.thrust=0;
  assert.ok(b.speed>0);
  assert.equal(state().rpm,0);
  setCruise(b,-3);
  assert.ok(state().rpm>0);
});

test('split propulsion keeps both engines audible, even with zero net thrust',()=>{
  const b=createBoat(ships.escort);
  assert.ok(setPivot(b,1));
  stepBoat(b,.1);
  assert.ok(b.portThrust*b.starboardThrust<0);
  b.starboardThrust=-b.portThrust;
  b.thrust=0;
  assert.ok(ambientState({own:b}).rpm>0);
});

test('all ship models have finite audio targets before weather arrives and under full power',()=>{
  for(const spec of Object.values(ships)){
    const b=createBoat(spec);
    const idle=ambientState({own:b});
    assert.ok(Object.values(idle).every(Number.isFinite));
    const full=ambientState({own:setCruise(b,spec.maxKnots)},110);
    assert.ok(Object.values(full).every(Number.isFinite));
    if(spec.cutter){
      assert.equal(full.load,0);
      assert.equal(full.rpm,0);
      assert.equal(full.air,0);
      assert.ok(full.wash>0);
    }else assert.ok(full.rpm>0&&full.air<=1&&full.load<=1);
  }
});
