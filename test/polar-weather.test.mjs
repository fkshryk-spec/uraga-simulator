import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyExtent,monthlyArea,createIceCache} from '../scripts/update-polar-weather.mjs';
import {loadPolarWeather,updatePolarIce,polarSnapshot,readForecast,stationWeatherURL} from '../src/polar-weather.js';
import saved from '../data/polar-weather.json' with {type:'json'};

test('Sea Ice Index reads extent and area in km² without conflating day and month',()=>{
  const daily='Year, Month, Day, Extent, Missing, Source Data\nYYYY, MM, DD, 10^6 sq km, 10^6 sq km, Source\n';
  const monthly='year, mo,source_dataset, region, extent, area\n';
  assert.deepEqual(dailyExtent(daily+'2026, 12, 27, 6.330, 0.000, source\n2026, 12, 28, -9999, 0.000, source'),{iceDate:'2026-12-27',iceExtent:6330000});
  assert.deepEqual(monthlyArea(monthly+'2026,11, NSIDC-0803, S,14.56,10.29','2026-11'),{iceMonth:'2026-11',iceMonthlyArea:10290000});
  assert.equal(monthlyArea(monthly+'2026,11, NSIDC-0803, N,14.56,10.29','2026-11'),null);
  assert.equal(monthlyArea(monthly+'2025,11, NSIDC-0803, S,14.56,10.29','2026-11'),null);
  assert.equal(dailyExtent(daily+'2026,02,29,6.330,0.000,source'),null);
  assert.equal(dailyExtent('<html>Offline</html>'),null);
  const cache=polarSnapshot();
  assert.ok(cache.iceExtent>0&&cache.iceMonthlyArea>0);
  assert.equal(cache.iceArea,null);
  assert.ok(cache.iceDate<=saved.accessed);
  assert.ok(cache.iceMonth<saved.accessed.slice(0,7));
});

test('Missing ice and invalid weather units do not produce invented numbers',()=>{
  const bad=polarSnapshot({iceDate:'2026-12-25',iceExtent:-9999});
  assert.equal(bad.iceExtent,null);assert.equal(bad.iceSource,'missing');
  assert.equal(bad.weatherNow,null);assert.equal(bad.weatherSource,'missing');
  const r=structuredClone(saved.forecast);
  assert.ok(readForecast(r));
  r.current_units.wind_speed_10m='km/h';
  assert.equal(readForecast(r),null);
  assert.equal(readForecast({...saved.forecast,current:{...saved.forecast.current,visibility:null}}),null);
});

test('Preview fetches only the fixed NSIDC resources on first use of each UTC day',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    calls.push(url);
    assert.equal(opts.redirect,'error');
    if(calls.length>4)throw Error('offline');
    return {ok:true,text:async()=>url.includes('/daily/')?
      'Year,Month,Day,Extent,Missing,Source Data\nYYYY,MM,DD,10^6 sq km,10^6 sq km,Source\n2026,12,27,6.330,0.000,source':
      'year,mo,source_dataset,region,extent,area\n2026,11,NSIDC-0803,S,14.56,10.29'};
  });
  const load=createIceCache();
  assert.equal(calls.length,0);
  const one=new Date('2026-12-29T00:03Z'),two=new Date('2026-12-29T23:59Z');
  const [a,b]=await Promise.all([load(one),load(two)]);
  assert.equal(a,b);assert.equal(a.iceExtent,6330000);assert.equal(b.iceMonthlyArea,10290000);
  assert.deepEqual(calls,[
    'https://noaadata.apps.nsidc.org/NOAA/G02135/south/daily/data/S_seaice_extent_daily_v4.0.csv',
    'https://noaadata.apps.nsidc.org/NOAA/G02135/south/monthly/data/S_11_extent_v4.0.csv'
  ]);
  const fresh=await load(new Date('2026-12-30T00:01Z'));
  assert.equal(fresh.accessed,'2026-12-30');assert.equal(calls.length,4);
  assert.equal(await load(new Date('2026-12-31T00:01Z')),fresh);
  assert.equal(await load(new Date('2026-12-31T07:01Z')),fresh);
  assert.equal(calls.length,5);
});

test('Preview updates only ice fields, static and file previews keep dated data',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    calls++;
    assert.equal(url,'/api/polar-ice');assert.equal(opts.mode,'same-origin');
    return {ok:true,json:async()=>({accessed:new Date().toISOString().slice(0,10),
      iceDate:'2024-12-28',iceExtent:7000000,iceMonth:'2024-11',iceMonthlyArea:10100000})};
  });
  globalThis.location={protocol:'file:'};
  try{
    const sim={syowa:{}};
    await loadPolarWeather(sim);
    assert.equal(sim.syowa.iceSource,'cache');assert.equal(sim.syowa.iceExtent,saved.iceExtent);
    globalThis.location={protocol:'https:',hostname:'uraga-sim-dev.github.io'};
    await updatePolarIce(sim);assert.equal(calls,0);
    globalThis.location={protocol:'http:',hostname:'127.0.0.1'};
    await updatePolarIce({});assert.equal(calls,0);
    const old={syowa:{iceDate:'2024-12-25',iceExtent:6300000,iceArea:null,weatherSource:'forecast'}};
    await updatePolarIce(old);await updatePolarIce(old);
    assert.equal(calls,1);assert.equal(old.syowa.iceSource,'daily');
    assert.equal(old.syowa.iceExtent,7000000);assert.equal(old.syowa.iceArea,null);
    assert.equal(old.syowa.iceMonthlyArea,10100000);assert.equal(old.syowa.weatherSource,'forecast');
    await updatePolarIce(sim);
    assert.equal(sim.syowa.iceExtent,saved.iceExtent);
  }finally{delete globalThis.location;}
});

test('Syowa current forecast and offline snapshot preserve the voyage clock and local ice model',async t=>{
  let now=Date.parse(saved.forecast.current.time+'Z'),calls=0;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async url=>{
    calls++;
    assert.equal(url,stationWeatherURL);
    if(calls>1)throw Error('offline');
    return {ok:true,json:async()=>saved.forecast};
  });
  assert.equal(await loadPolarWeather({}),null);
  assert.equal(calls,0);
  const sim={syowa:{thickness:1.7},epoch:Date.UTC(2025,11,21)};
  const [a,b]=await Promise.all([loadPolarWeather(sim),loadPolarWeather({syowa:{}})]);
  assert.equal(calls,1);assert.equal(a.weatherSource,'forecast');assert.equal(b.weatherSource,'forecast');
  assert.equal(a.weatherNow.windSpeed,saved.forecast.current.wind_speed_10m);
  assert.equal(Date.parse(a.weatherNow.date),now);
  now+=2*3600000;
  const cache=await loadPolarWeather(sim);
  assert.equal(cache.weatherSource,'cache');assert.equal(cache.iceSource,'cache');
  assert.equal(calls,2);
  assert.equal(sim.epoch,Date.UTC(2025,11,21));assert.equal(sim.syowa.thickness,1.7);
  const old=loadPolarWeather(sim);
  sim.syowa={};
  assert.equal(await old,null);assert.deepEqual(sim.syowa,{});
});
