import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {autoWeather,createDepartureFeeds} from '../src/feeds.js';
import {departureCurrent,fetchWaves,nearestHour} from '../src/weather.js';
import {gameEntry,restoreGame} from '../src/atlas-store.js';
import {setWater} from '../src/simulation.js';
import {captureCurrent,getCurrent} from '../src/current.js';

const own=project(139.781,35.218),hour=3600000;
const start=(Math.floor(Date.now()/hour)+2)*hour;
function prediction(ocean=true){
  const fields=ocean?{
    wave_height:['m',.18],wave_direction:['°',152],swell_wave_height:['m',.14],
    swell_wave_direction:['°',147],swell_wave_period:['s',7.7],
    ocean_current_velocity:['m/s',.35],ocean_current_direction:['°',90],
    sea_level_height_msl:['m',-.28],sea_surface_temperature:['°C',16]
  }:{wind_speed_10m:['m/s',5],wind_direction_10m:['°',90],visibility:['m',3200]};
  const hourly={time:[start/1000,start/1000+3600]},hourly_units={time:'unixtime'};
  for(const [k,[u,v]] of Object.entries(fields)){
    hourly[k]=[v,null];hourly_units[k]=u;
  }
  return {latitude:35.25,longitude:139.75,utc_offset_seconds:ocean?0:32400,hourly,hourly_units};
}
const ok=data=>({ok:true,json:async()=>data});
test('dated forecast uses both endpoints at the departure time without device location or an API key',async t=>{
  const urls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const u=new URL(url);urls.push(u);
    assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
    assert.equal(u.searchParams.get('latitude'),'35.21800');
    assert.equal(u.searchParams.get('wind_speed_unit'),'ms');
    assert.ok(u.searchParams.has('start_date')&&!u.searchParams.has('apikey'));
    return ok(prediction(u.hostname.startsWith('marine-')));
  });
  const w=await autoWeather(own,false,start+hour/2);
  assert.equal(urls.length,2);
  assert.equal(w.time,start);assert.equal(w.marineTime,start);
  assert.equal(w.airFallback||w.marineFallback,false);
  assert.equal(w.swell,.14);assert.equal(w.swellPeriod,7.7);
  assert.equal(w.swellFrom,147);assert.equal(w.wave,.18);
  assert.equal(w.wind,5);assert.equal(w.visibility,3200);
  assert.equal(w.seaTemperature,16);assert.equal(w.seaLevel,-.28);
  assert.equal(nearestHour([start/1000],start+hour),-1);
});
test('a missing forecast field never borrows a nearby hour or the wrong unit',async t=>{
  const data=prediction();
  t.mock.method(globalThis,'fetch',async()=>ok(data));
  assert.equal(await fetchWaves(own,start+hour,null,false),null);
  data.hourly_units.ocean_current_velocity='km/h';
  data.hourly.swell_wave_height=[1];
  data.hourly.sea_level_height_msl[0]=0;
  const v=await fetchWaves(own,start,null,false);
  assert.equal(v.currentSpeed,null);assert.equal(v.swell,null);
  assert.equal(v.seaLevel,0);
  data.latitude=33;
  assert.equal(await fetchWaves(own,start,null,false),null);
});
test('partial and total outages retain usable values or the simulator preset',async t=>{
  let marine=true,air=false;
  t.mock.method(globalThis,'fetch',async url=>{
    const sea=url.includes('marine-api');
    return (sea?marine:air)?ok(prediction(sea)):{ok:false};
  });
  const w=await autoWeather(own,false,start);
  assert.equal(w.preset,'fair');assert.ok(w.airFallback&&!w.marineFallback);
  assert.equal(w.wave,.18);
  marine=false;
  const offline=await autoWeather(own,false,start);
  assert.ok(offline.airFallback&&offline.marineFallback);
  assert.equal(offline.preset,'fair');assert.equal(offline.wave,.2);
  air=true;
  const partial=await autoWeather(own,false,start);
  assert.ok(!partial.airFallback&&partial.marineFallback);assert.equal(partial.wind,5);
});
test('departure current flows toward the reported bearing, avoids double counting, and survives save/load',async t=>{
  t.mock.method(globalThis,'fetch',async url=>ok(prediction(url.includes('marine-api'))));
  const w=await autoWeather(own,false,start);
  const sim={feed:{weather:w},own:{...own,spec:{length:200},heading:0,speed:0,rudder:0,throttle:0},time:0,trip:{}};
  setWater(sim,start,()=>null);
  assert.equal(sim.current.vx,.35);assert.ok(Math.abs(sim.current.vz)<1e-10);
  const local={live:true,speed:1};
  assert.equal(departureCurrent(sim,local),local);
  assert.equal(departureCurrent({...sim,driftOff:true},local),null);
  assert.equal(departureCurrent({...sim,west:{inKuru:true}},null),null);
  assert.equal(departureCurrent({...sim,own:{...own,x:own.x+16000}},null),null);
  const save=gameEntry(sim,{id:'cargo',key:'container',weather:'auto',part:0,drift:true});
  const restored={feed:{weather:{preset:'fair'}},own:{...own,spec:{length:200}},trip:{}};
  restoreGame(restored,save);
  assert.equal(restored.feed.weather.preset,undefined);
  assert.equal(restored.feed.weather.seaLevel,w.seaLevel);
  assert.equal(restored.feed.weather.weatherFetched,w.weatherFetched);
  assert.equal(departureCurrent(restored,null).vx,.35);
});
test('prescribed weather is not replaced by either automatic point forecast',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{calls.push(url);return {ok:false};});
  const job=createDepartureFeeds()(own,'morning',{scene:'crossing',at:start,ids:[]},'rain',start);
  await job.record;const wx=await job.weather;
  assert.equal(wx.preset,'rain');assert.equal(wx.weatherFetched,undefined);
  assert.ok(!calls.some(url=>url.includes('swell_wave_')||url.includes('/v1/forecast')));
});

test('live current uses the present SMOC lattice without moving the archived half-cell grid',async t=>{
  const epoch=Date.parse('2027-01-06T12:30:00+09:00');
  const old=getCurrent(Date.parse('2026-12-25T01:30:00+09:00'),own.x,own.z);
  assert.ok(!old.live&&Math.abs(old.station.lon-139.79167)<.0001);
  t.mock.method(globalThis,'fetch',async url=>{
    const args=new URL(url).searchParams;
    const x=args.get('longitude').split(',').map(Number),y=args.get('latitude').split(',').map(Number);
    return ok(x.map((lon,i)=>({
      longitude:Math.round(lon*12)/12,latitude:Math.round(y[i]*12)/12,utc_offset_seconds:32400,
      hourly_units:{ocean_current_velocity:'m/s',ocean_current_direction:'°'},
      hourly:{time:['2027-01-06T12:00','2027-01-06T13:00'],ocean_current_velocity:[.2,.6],ocean_current_direction:[0,90]}
    })));
  });
  const grid=await captureCurrent(epoch),current=grid(epoch,own.x,own.z);
  assert.ok(current?.live&&Math.abs(current.station.lon-139.75)<.0001);
  assert.ok(Math.abs(current.vx-.3)<1e-9&&Math.abs(current.vz+.1)<1e-9);
});
