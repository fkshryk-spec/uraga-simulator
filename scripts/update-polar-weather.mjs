// One dated set of southern-hemisphere aggregates, plus a Syowa forecast
// fallback. No station tokens, raw files, or personal data are collected.
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {readForecast,stationWeatherURL} from '../src/polar-weather.js';

const base='https://noaadata.apps.nsidc.org/NOAA/G02135/south/';
const toSqKm=n=>/^\d+(?:\.\d+)?$/.test(n)&&Number(n)<40?Math.round(Number(n)*1e6):null;
const fields=line=>line.split(',').map(x=>x.trim());
export function dailyExtent(text){
  const [header,units,...rows]=text.trim().split(/\r?\n/);
  if(fields(header).slice(0,5).join()!=='Year,Month,Day,Extent,Missing'||!units?.includes('10^6 sq km'))return null;
  for(const row of rows.reverse()){
    const [year,month,day,extent]=fields(row);
    const iceDate=year+'-'+month?.padStart(2,'0')+'-'+day?.padStart(2,'0');
    if(!/^\d{4}-\d\d-\d\d$/.test(iceDate)||!Number.isFinite(Date.parse(iceDate))||
       new Date(iceDate).toISOString().slice(0,10)!==iceDate)continue;
    const iceExtent=toSqKm(extent);
    if(iceExtent!==null)return {iceDate,iceExtent};
  }
  return null;
}
export function monthlyArea(text,iceMonth){
  const [header,...rows]=text.trim().split(/\r?\n/);
  if(fields(header).join()!=='year,mo,source_dataset,region,extent,area')return null;
  for(const row of rows.reverse()){
    const [year,month,,region,extent,area]=fields(row);
    if(region!=='S'||year+'-'+month?.padStart(2,'0')!==iceMonth)continue;
    const iceMonthlyArea=toSqKm(area),total=toSqKm(extent);
    if(total!==null&&iceMonthlyArea!==null&&iceMonthlyArea<=total)return {iceMonth,iceMonthlyArea};
  }
  return null;
}
async function get(url,signal=AbortSignal.timeout(30000)){
  const r=await fetch(url,{signal,redirect:'error'});
  if(!r.ok)throw Error(r.status+' '+url);
  return r.text();
}
export async function fetchIce(now,signal){
  const daily=dailyExtent(await get(base+'daily/data/S_seaice_extent_daily_v4.0.csv',signal));
  if(!daily||daily.iceDate>now.toISOString().slice(0,10))throw Error('Daily data unavailable');
  let monthly;
  for(let ago=1;ago<=3&&!monthly;ago++){
    const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-ago,1)).toISOString().slice(0,7);
    monthly=monthlyArea(await get(base+'monthly/data/S_'+month.slice(5)+'_extent_v4.0.csv',signal),month);
  }
  if(!monthly)throw Error('Recent monthly mean unavailable');
  return {accessed:now.toISOString().slice(0,10),...daily,...monthly};
}

// One in-flight request per UTC day across all tabs. No timer or disk writes
// on the preview server. Only a request for this route can start a refresh.
export function createIceCache(){
  let day,pending,last;
  return (now=new Date())=>{
    const key=now.toISOString().slice(0,10);
    if(key!==day){
      day=key;
      pending=fetchIce(now,AbortSignal.timeout(10000)).then(data=>{
        if(!last||data.iceDate>=last.iceDate&&data.iceMonth>=last.iceMonth)last=data;
        return last;
      }).catch(()=>last??null);
    }
    return pending;
  };
}

export async function refresh(now=new Date()){
  const ice=await fetchIce(now);
  const {current,current_units,utc_offset_seconds}=JSON.parse(await get(stationWeatherURL));
  const forecast={current,current_units,utc_offset_seconds};
  if(!readForecast(forecast))throw Error('Unexpected forecast data or units');
  const snapshot={...ice,forecast};
  await writeFile(new URL('../data/polar-weather.json',import.meta.url),JSON.stringify(snapshot,null,2)+'\n');
  console.log(snapshot);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refresh();
