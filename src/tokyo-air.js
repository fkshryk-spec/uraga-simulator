import {civilType} from './civil-adsb.js';

// Geographic coverage, not a ship or airport operating restriction.
export const tokyoPoint={lat:35.47,lon:139.89};
export const inTokyoBay=({lat,lon})=>lat>=34.95&&lat<=35.90&&lon>=139.4&&lon<=140.32;
export const tokyoSource='https://raw.githubusercontent.com/uraga-sim-dev/uraga-simulator/tokyo-air-feed/latest.json';
export const originCredit='ADS-B © adsb.lol contributors';
export const odbl='https://opendatacommons.org/licenses/odbl/1-0/';
export const refreshMs=600000,staleMs=2*refreshMs;

export function usableTokyoFix(f){
  return !!f&&typeof f.code==='string'&&f.code.length<=4&&f.type&&civilType(f.code)===f.type&&
    [f.lat,f.lon,f.knots,f.feet,f.heading,f.track,f.fpm,f.age].every(Number.isFinite)&&
    f.feet>0&&f.feet<=55000&&f.knots>=30&&f.knots<=800&&f.age>=0&&f.age<=20&&
    f.track>=0&&f.track<=360&&f.heading>=0&&f.heading<=360&&Math.abs(f.fpm)<=12000&&
    Math.hypot(f.lat-tokyoPoint.lat,(f.lon-tokyoPoint.lon)*.81)<.765;
}

export function readTokyoFeed(data,now){
  if(data?.schema!=='tokyo-air-1'||data.status!=='ok'||data.license!==odbl||data.credit!==originCredit||
    !Number.isSafeInteger(data.observedAt)||data.observedAt>now+30000||now-data.observedAt>=staleMs||
    !Array.isArray(data.civil)||!data.civil.length||data.civil.length>1500)return null;
  const civil=data.civil.filter(usableTokyoFix);
  return civil.length?{civil,observedAt:data.observedAt}:null;
}

