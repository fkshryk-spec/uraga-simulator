import {unproject} from './coordinates.js';

// Model estimate at the chosen simulator start, never the user's device location.
export async function fetchWeather(origin,signal){
  const {lat,lon}=unproject(origin);
  const params=new URLSearchParams({
    latitude:lat.toFixed(5),longitude:lon.toFixed(5),
    current:'wind_speed_10m,wind_direction_10m,temperature_2m,weather_code,cloud_cover,visibility,precipitation',
    timezone:'Asia/Tokyo',timeformat:'unixtime',wind_speed_unit:'ms',cell_selection:'sea'
  });
  const r=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{
    signal:signal??AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  });
  if(!r.ok)throw Error('Weather HTTP '+r.status);
  const {current:c,current_units:u}=await r.json();
  const age=Date.now()-c?.time*1000;
  if(!Number.isFinite(age)||age< -300000||age>90*60000||u?.wind_speed_10m!=='m/s'||
      !Number.isFinite(c.wind_speed_10m)||c.wind_speed_10m<0||c.wind_speed_10m>110)throw Error('Invalid forecast');
  const value=(key,unit,lo,hi)=>u[key]===unit&&Number.isFinite(c[key])&&c[key]>=lo&&c[key]<=hi?c[key]:null;
  const mm=value('precipitation','mm',0,500);
  const interval=c.interval;
  return Object.freeze({...(mm!=null&&Number.isFinite(interval)&&interval>0&&interval<=3600?{precipitation:mm,interval}:{}),time:c.time*1000,lat,lon,wind:c.wind_speed_10m,
    from:value('wind_direction_10m','°',0,360),temperature:value('temperature_2m','°C',-70,60),
    cloud:value('cloud_cover','%',0,100),visibility:value('visibility','m',0,200000),
    code:Number.isInteger(c.weather_code)?c.weather_code:null});
}

export function skyText(code,tr){
  if(code===0||code===1)return tr('晴','Clear');
  if(code===2||code===3)return tr('曇','Cloudy');
  if([45,48].includes(code))return tr('霧','Fog');
  if(code>=95&&code<=99)return tr('雷雨','Storm');
  if((code>=71&&code<=77)||code===85||code===86)return tr('雪','Snow');
  if((code>=51&&code<=67)||(code>=80&&code<=82))return tr('雨','Rain');
  return '';
}

// Presets are simulator settings. A forecast uses its own accumulation period.
const presets={
  fair:[0,2,45,8,24000,0,.2],
  rain:[63,9,90,98,4300,6,1.1],
  fog:[45,2,315,100,740,0,.12],
  rough:[65,16,105,100,2400,14,2.4]
};
export function presetWeather(name,origin,time){
  if(!Object.hasOwn(presets,name))return null;
  const [code,wind,from,cloud,visibility,precipitation,wave]=presets[name];
  return Object.freeze({preset:name,time,...unproject(origin),code,wind,from,cloud,visibility,precipitation,interval:3600,wave});
}

export const MIN_VISIBILITY=500;
export function seaConditions(w){
  const c=w?.code,wind=w?.wind??8;
  const fog=c===45||c===48;
  const snow=(c>=71&&c<=77)||c===85||c===86;
  const mmh=Number.isFinite(w?.precipitation)&&w.interval>0?w.precipitation*3600/w.interval:null;
  // Saved weather has WMO codes but no rain totals. Keep visual estimates distinct.
  const proxy=c>=95?12:c>=80&&c<=82?[2,6,14][c-80]:c>=61&&c<=67?(c===61?1:c===63?4:10):c>=51&&c<=57?.5:0;
  const rain=snow?0:Math.min(30,Math.max(0,mmh??proxy));
  const visibility=Math.max(MIN_VISIBILITY,Math.min(w?.visibility??15000,fog?950:Infinity,rain?15500/(1+.52*rain):Infinity,snow?3000:Infinity));
  const wave=w?.wave??Math.min(4,.05+.011*wind*wind);
  return {rain,mmh,visibility,wave};
}

export async function fetchWaves(origin,now=Date.now(),signal){
  const {lat,lon}=unproject(origin);
  const q=new URLSearchParams({latitude:lat.toFixed(5),longitude:lon.toFixed(5),current:'wave_height,wave_direction',timeformat:'unixtime',cell_selection:'sea'});
  const r=await fetch('https://marine-api.open-meteo.com/v1/marine?'+q,{
    signal:signal??AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  });
  if(!r.ok)return null;
  const {current:v,current_units:u,latitude,longitude}=await r.json();
  if(!Number.isFinite(v?.time)||Math.abs(v.time*1000-now)>90*60000||
    !Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.hypot((latitude-lat)*111,(longitude-lon)*92)>15||
    u?.wave_height!=='m'||!Number.isFinite(v.wave_height)||v.wave_height<0||v.wave_height>30)return null;
  const d=v.wave_direction;
  return {wave:v.wave_height,waveFrom:u.wave_direction==='°'&&Number.isFinite(d)&&d>=0&&d<=360?d:null,waveTime:v.time*1000};
}
