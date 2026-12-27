import {fixedEpoch,unproject} from './coordinates.js';
import {hourly} from '#area-data';
import {regions} from './world.js';
const HOUR=3600000;
export const presetTime=hour=>fixedEpoch+(hour-8)*HOUR;
// Time offsets at the fixed December departure date, not summer offsets.
export const sailingTime=(mode,hour)=>presetTime(hour+9-(regions[mode]?.utc??9));
export const presetHour=ms=>8+(ms-fixedEpoch)/HOUR;
export function savedWeather(boat,ms){
  if(!boat)return null;
  const hour=presetHour(ms);
  if(!Number.isInteger(hour)||hour<0||hour>23)return null;
  const {lat,lon}=unproject(boat);
  const point=hourly.find(p=>Math.abs(p.lat-lat)<.00001&&Math.abs(p.lon-lon)<.00001);
  if(!point)return null;
  const [wind,from,temperature,cloud,code,visibility]=point.hours[hour];
  return {time:ms,lat:point.lat,lon:point.lon,wind,from,temperature,cloud,code,visibility};
}
