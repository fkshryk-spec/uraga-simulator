import {dateFmt,unproject} from './coordinates.js';

const hour=3600000;

// Open-Meteo hourly estimates. The archive can lag by several days and
// does not list visibility. https://open-meteo.com/en/docs/historical-weather-api
export async function pastWeather(own,epoch,signal){
  const now=Date.now();
  if(!Number.isFinite(epoch)||epoch>now||!Number.isFinite(own?.x)||!Number.isFinite(own?.z))return null;
  const {lat,lon}=unproject(own);
  const recent=now-epoch<=7*24*hour;
  const endpoint=recent?'https://api.open-meteo.com/v1/forecast':'https://archive-api.open-meteo.com/v1/archive';
  const params=new URLSearchParams({
    latitude:lat.toFixed(5),longitude:lon.toFixed(5),
    hourly:'wind_speed_10m,wind_direction_10m,temperature_2m,weather_code,cloud_cover,precipitation'+(recent?',visibility':''),
    start_date:dateFmt.format(epoch),end_date:dateFmt.format(Math.min(epoch+hour,now)),
    timezone:'Asia/Tokyo',timeformat:'unixtime',wind_speed_unit:'ms',cell_selection:'sea'
  });
  try{
    const response=await fetch(endpoint+'?'+params,{
      signal:signal??AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
    });
    if(!response.ok)return null;
    const {hourly:h,hourly_units:u,utc_offset_seconds:offset}=await response.json();
    if(offset!==32400||u?.time!=='unixtime'||!Array.isArray(h?.time))return null;
    // Unix timestamps are UTC seconds even for a JST calendar query.
    // Prefer the earlier hour in a tie. Never borrow fields from other rows.
    let i=-1,gap=Infinity;
    h.time.forEach((s,j)=>{
      const d=Math.abs(s*1000-epoch);
      if(Number.isInteger(s)&&s*1000<=now&&d<=hour&&
        (d<gap||(d===gap&&s<h.time[i]))){i=j;gap=d;}
    });
    if(i<0)return null;
    function value(key,unit,lo,hi){
      const a=h[key];
      if(u[key]!==unit||!Array.isArray(a)||a.length!==h.time.length)return null;
      return Number.isFinite(a[i])&&a[i]>=lo&&a[i]<=hi?a[i]:null;
    }
    const wind=value('wind_speed_10m','m/s',0,110);
    if(wind===null)return null;
    const code=value('weather_code','wmo code',0,99);
    const mm=value('precipitation','mm',0,500);
    return Object.freeze({...(mm==null?{}:{precipitation:mm,interval:3600}),time:h.time[i]*1000,lat,lon,wind,
      from:value('wind_direction_10m','°',0,360),temperature:value('temperature_2m','°C',-70,60),
      cloud:value('cloud_cover','%',0,100),visibility:value('visibility','m',0,200000),
      code:Number.isInteger(code)?code:null});
  }catch{return null;}
}
