import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three.module.min.js';
import {registerHooks} from 'node:module';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,stepBoat,KNOT,setCruise} from '../src/dynamics.js';
import {project} from '../src/coordinates.js';
const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,context);
}});
const {daylight}=await import('../src/marks.js');
hook.deregister();
import {windStep} from '../src/wind-drift.js';
import {presetWeather,seaConditions,fetchWeather,fetchWaves} from '../src/weather.js';
const pos=project(139.76,35.25),now=Date.now();

test('weather: convert current totals using the returned duration, validate local wave data',async t=>{
  const payload={current_units:{precipitation:'mm',wind_speed_10m:'m/s',wave_height:'m',wave_direction:'°'},
    current:{time:Math.floor(now/1000),wind_speed_10m:4,precipitation:.6,interval:900,wave_height:.8,wave_direction:335},
    latitude:35.245,longitude:139.765};
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.ok(/precipitation|wave_height/.test(url));
    assert.equal(options.cache,'no-store');
    return {ok:true,json:async()=>payload};
  });
  const w=await fetchWeather(pos),sea=await fetchWaves(pos,now);
  assert.equal(seaConditions(w).mmh,2.4);
  assert.equal(sea.waveFrom,335);assert.equal(sea.wave,.8);
  payload.current.interval=0;payload.latitude=34.1;
  assert.equal(seaConditions(await fetchWeather(pos)).mmh,null);
  assert.equal(await fetchWaves(pos,now),null);
});
test('fog and rain limit the displayed range but missing totals remain unknown',()=>{
  const settings=['fair','rain','fog','rough'].map(k=>seaConditions(presetWeather(k,pos,now)));
  const [clear,rain,fog,rough]=settings;
  assert.ok(clear.visibility>rain.visibility&&rain.visibility>fog.visibility);
  assert.ok(rough.rain>rain.rain&&rough.wave>rain.wave&&fog.rain===0);
  assert.equal(seaConditions({visibility:0}).visibility,500);
  assert.equal(seaConditions({code:65}).mmh,null);
  assert.ok(seaConditions({code:65}).rain>0);
  assert.equal(seaConditions({code:73,precipitation:5,interval:3600}).rain,0);
});
function run(ship,from,wave,kt){
  const b=createBoat(ships[ship]),wx={wind:10,from,wave,waveFrom:0};
  setCruise(b,kt);
  for(let i=0;i<3600;i++)stepBoat(b,1/60,windStep(b,wx,1/60));
  return b;
}
test('opposite beam winds reverse sway without changing STW. A stopped boat drifts',()=>{
  for(const ship of ['container','pleasure']){
    const a=run(ship,90,0,0),b=run(ship,270,0,0);
    assert.ok(a.x<0&&b.x>0);assert.ok(Math.abs(a.x+b.x)<1e-6);
    assert.equal(a.speed,0);assert.equal(a.heading,0);
  }
});
test('small craft wave resistance reduces service speed, not by an instantaneous speed cap',()=>{
  const calm=run('pleasure',0,0,18),rough=run('pleasure',0,2,18);
  assert.ok(Math.abs(calm.speed-18*KNOT)<1e-6);
  assert.ok(rough.speed>0&&rough.speed<.95*calm.speed);
  assert.equal(run('container',90,2,12).speed,run('container',90,0,12).speed);
});
test('sun direction in Tokyo is east at 08 JST, south at noon and west at 16 JST',()=>{
  const dirs=[8,12,16].map(h=>{const d=new Vector3();daylight(Date.UTC(2026,11,25,h-9),pos,d);return d;});
  assert.ok(dirs[0].x>0&&dirs[1].z>.6&&dirs[2].x<0);
  for(const d of dirs)assert.ok(Math.abs(d.length()-1)<1e-6&&d.y>0);
});
