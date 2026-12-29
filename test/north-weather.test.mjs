import test from 'node:test';
import assert from 'node:assert/strict';
import {loadWeather,forecast,accretion,seasonDate} from '../src/north-weather.js';
import {fleet,shape} from '../src/north-voyage.js';
import {readFileSync} from 'node:fs';

const epoch=Date.UTC(2026,8,7,12,30),loc={epoch,lat:72,lon:179.9,region:'nw',weather:'live'};
const block=fields=>({utc_offset_seconds:0,hourly:{time:[epoch/1000-1800,epoch/1000+1800],...fields}});
const air=block({temperature_2m:[-4,-8],wind_speed_10m:[6,8],wind_direction_10m:[350,10]});
const sea=block({wave_height:[1,2],ocean_current_velocity:[1.852,1.852],wave_period:[0,0]});
sea.hourly_units={ocean_current_velocity:'km/h'};
const record={...loc,lon:-179.9,air,sea,at:epoch};
test('Forecast crosses the date line, interpolates directions, converts currents and flags gaps',()=>{
  const w=forecast(loc,record);
  assert.equal(w.temp,-6);assert.equal(w.windDir,0);
  assert.equal(w.currentKt,1);assert.equal(w.wave,1.5);
  assert.ok(w.period>0);assert.match(w.source,/気象予報・海象予報.*推定/);
  assert.match(forecast(loc,{...record,sea:null}).source,/海象推定/);
  assert.match(forecast(loc,{...record,air:null}).source,/気象推定・海象予報/);
  assert.match(forecast({...loc,lon:169},record).source,/予報未取得/);
  assert.match(forecast({...loc,epoch:epoch+3600000},record).source,/予報未取得/);
});
test('Seasonal sailing does not silently attach real weather outside model dates',async()=>{
  assert.equal(await loadWeather({...loc,epoch:0}),null);
  assert.equal(seasonDate('today',0,epoch),epoch);
  for(const a of ['winter','freeze','summer']){
    const s=seasonDate(a,0,epoch);
    assert.match(forecast({...loc,epoch:s,weather:'estimate'},record).source,/推定/);
  }
});
test('Manual freezing rain increases ship icing while snowfall reduces visibility and creates deck snow',()=>{
  const s={...loc,ship:{length:145,beam:24},speed:8,weather:'manual',snow:0,icing:0};
  const rain=forecast({...s,phenomenon:'凍雨'});
  s.heading=rain.windDir+60;
  accretion(s,rain,3600);
  assert.ok(s.addedMass>0&&s.windage>1&&s.heel<0);assert.equal(s.snow,0);
  const storm=forecast({...s,phenomenon:'吹雪'});
  assert.ok(storm.visibility<forecast({...s,phenomenon:'降雪'}).visibility);
  accretion(s,storm,3600);assert.ok(s.snow>0);
  accretion(s,{...rain,temp:16,kind:'晴れ',snow:0},36000);
  assert.equal(s.icing,0);assert.equal(s.snow,0);
});
test('Special ocean hulls ship as actual glTF binary meshes and have separate catalogue IDs',()=>{
  const items=fleet('cu');
  for(const [id,key] of [['cruise','polarCruise'],['pleasure','oceanYacht'],['pctc','pctc']]){
    if(id!=='pctc')assert.equal(shape(items.find(v=>v.id===id)),key);
    const glb=readFileSync('assets/fleet/'+key+'.glb');
    assert.equal(glb.toString('ascii',0,4),'glTF');
    assert.equal(glb.readUInt32LE(8),glb.length);
    const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.match(gltf.asset.generator,/Blender/i);
    assert.ok(gltf.meshes[0].primitives.length);
  }
});
