// Time labels are UTC. These are independent of the expedition clock.
// NSIDC does not permit direct cross-origin CSV reads. Only the local preview
// server can refresh them on demand. Static copies keep dated aggregates.
import saved from '../data/polar-weather.json' with {type:'json'};

export const stationWeatherURL='https://api.open-meteo.com/v1/forecast?latitude=-69.006944&longitude=39.583611&current=temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation,weather_code,visibility&timezone=UTC&wind_speed_unit=ms&forecast_days=1';
const within=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
const validDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&
  Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;

export function readForecast(data){
  const row=data?.current,units=data?.current_units;
  if(data?.utc_offset_seconds!==0||!row||units?.wind_speed_10m!=='m/s'||
    units.temperature_2m!=='°C'||units.wind_direction_10m!=='°'||units.cloud_cover!=='%'||
    units.visibility!=='m'||units.precipitation!=='mm'||units.interval!=='seconds')return null;
  const {time,temperature_2m:temperature,wind_direction_10m:windDirection,
    wind_speed_10m:windSpeed,cloud_cover:cloudCover,visibility,precipitation,weather_code:weatherCode,interval}=row;
  if(!/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(time)||!validDate(time.slice(0,10))||
     !within(temperature,-100,60)||!within(windSpeed,0,140)||!within(windDirection,0,360)||
     !within(cloudCover,0,100)||!within(visibility,0,1e6)||!within(precipitation,0,1e3)||
     !Number.isInteger(weatherCode)||!within(weatherCode,0,99)||!within(interval,1,3600))return null;
  return {date:time+':00Z',temperature,windSpeed,windDirection,cloudCover,visibility,precipitation,weatherCode,interval};
}

export function polarSnapshot(data=saved){
  const daily=validDate(data.iceDate)&&within(data.iceExtent,0,4e7);
  const monthly=validDate(data.iceMonth+'-01')&&within(data.iceMonthlyArea,0,4e7);
  const weatherNow=readForecast(data.forecast);
  // Sea Ice Index daily extent is not concentration-weighted ice area.
  // Neither quantity measures thickness or local conditions at Syowa.
  return {iceSource:daily?'cache':'missing',iceDate:daily?data.iceDate:null,
    iceExtent:daily?data.iceExtent:null,iceArea:null,
    iceMonth:monthly?data.iceMonth:null,iceMonthlyArea:monthly?data.iceMonthlyArea:null,
    weatherSource:weatherNow?'cache':'missing',weatherNow};
}

// Coalesce concurrent launches and avoid re-querying for the same model
// interval. A failed fetch leaves the dated snapshot in place.
let request,until=0;
async function stationForecast(){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try{
    const r=await fetch(stationWeatherURL,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)return null;
    const data=readForecast(await r.json());
    if(!data||Math.abs(Date.now()-Date.parse(data.date))>3600000)return null;
    return data;
  }catch{return null;}
  finally{clearTimeout(timer);}
}

export async function updatePolarIce(sim){
  const state=sim.syowa,loc=globalThis.location;
  if(!state||loc?.protocol!=='http:'||!['127.0.0.1','localhost'].includes(loc.hostname))return;
  const day=new Date().toISOString().slice(0,10);
  if(state.iceChecked===day)return;
  state.iceChecked=day;
  try{
    const r=await fetch('/api/polar-ice',{mode:'same-origin',credentials:'omit',
      redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!r.ok)return;
    const raw=await r.json(),ice=polarSnapshot(raw);
    if(sim.syowa!==state||state.iceChecked!==day||!validDate(raw.accessed)||raw.accessed>day||
       !ice.iceDate||ice.iceDate>raw.accessed||!ice.iceMonth||ice.iceMonth>=raw.accessed.slice(0,7))return;
    if(!state.iceDate||ice.iceDate>=state.iceDate){
      state.iceSource=raw.accessed===day?'daily':'cache';
      state.iceDate=ice.iceDate;state.iceExtent=ice.iceExtent;
    }
    if(!state.iceMonth||ice.iceMonth>=state.iceMonth){
      state.iceMonth=ice.iceMonth;state.iceMonthlyArea=ice.iceMonthlyArea;
    }
  }catch{/* A missing preview endpoint leaves the dated snapshot unchanged. */}
}

export async function loadPolarWeather(sim){
  const state=sim.syowa;
  if(!state)return null;
  if(!state.iceDate)Object.assign(state,polarSnapshot());
  if(globalThis.location?.protocol==='file:')return state;
  const ice=updatePolarIce(sim);
  const now=Date.now();
  if(!request||now>=until){
    until=now+60000;
    request=stationForecast().then(current=>{
      if(current)until=now+Math.min(900,current.interval)*1000;
      return current;
    });
  }
  const [weatherNow]=await Promise.all([request,ice]);
  if(sim.syowa!==state)return null;
  if(weatherNow)Object.assign(state,{weatherNow,weatherSource:'forecast'});
  else state.weatherSource=state.weatherNow?'cache':'missing';
  return state;
}
