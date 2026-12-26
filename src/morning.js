import {fixedEpoch,unproject,timeFmt} from './coordinates.js';
import {latestAIS,boundsAt} from './ais.js';
import {getCurrent,captureCurrent} from './current.js';
import {pastWeather} from './past-weather.js';
import {savedWeather} from './preset.js';
import wx from '../data/weather-eight.json' with {type:'json'};

// Resolve all candidates on departure.
export const morningIds=[];
const delta=5*60000;
const iso=ms=>new Date(ms).toISOString().replace('.000Z','Z');
export function fromTrack(track,feature,target=fixedEpoch,origin){
  const p=track?.properties,g=track?.geometry;
  if(!g||Number(p?.mmsi)!==feature.id||!Array.isArray(p.times))return null;
  const points=g.type==='LineString'?g.coordinates:g.type==='Point'?[g.coordinates]:[];
  if(!Array.isArray(points)||p.times.length!==points.length)return null;
  let best=Infinity,index=-1;
  for(let i=0;i<points.length;i++){
    const diff=Math.abs(Date.parse(p.times[i])-target);
    if(diff<=delta&&diff<best){best=diff;index=i;}
  }
  if(index<0||!Array.isArray(points[index]))return null;
  const [lon,lat]=points[index];
  const [s,w,n,e]=boundsAt(origin);
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon<w||lon>e||lat<s||lat>n)return null;
  const v=feature.properties;
  const properties={name:p.name||v.name,mmsi:feature.id,imo:v.imo,length:v.length,beam:v.beam,
    callsign:v.callsign,flag:v.flag,type:v.type,kind:'vessel',source:'Open Waters · track',seen:p.times[index]};
  const originSource=Array.isArray(p.source)?p.source[index]:p.source;
  // A track may attribute the whole interval rather than each position.
  const credits=track.attribution??p.attribution;
  const credit=Array.isArray(credits)&&credits.length===1?credits[0]:credits;
  const singleHub=(credit!=null&&typeof credit==='object'&&Object.keys(credit).length===1&&Object.hasOwn(credit,'aishub'))||
    typeof credit==='string'&&/^(?:data:\s*)?aishub(?: contributors)?[. ]*$/i.test(credit.trim());
  if(originSource?String(originSource).toLowerCase()!=='aishub':!singleHub)return null;
  properties.source='aishub';
  if(Array.isArray(p.destination)&&typeof p.destination[index]==='string')properties.destination=p.destination[index];
  // Do not reuse speed, heading, voyage fields or status from a later report.
  for(const key of ['cog','heading','sog','nav_status']){
    const n=p[key]?.[index];properties[key]=Number.isFinite(n)?n:null;
  }
  return {type:'Feature',id:feature.id,properties,geometry:{type:'Point',coordinates:[lon,lat]},
    attribution:track.attribution??p.attribution};
}
async function trackFor(f,target,origin){

  const params=new URLSearchParams({from:iso(target-delta),to:iso(target+delta),interval:'0'});
  const r=await fetch('https://ais.openwaters.io/v1/vessels/'+f.id+'/track?'+params,{
    signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  });
  if(!r.ok)throw Error('Track HTTP '+r.status);
  return fromTrack(await r.json(),f,target,origin);
}
export function morningWeather(own){
  const {lat,lon}=unproject(own);
  return wx.find(w=>w.time===fixedEpoch&&Math.abs(w.lat-lat)<.00001&&Math.abs(w.lon-lon)<.00001)??null;
}
export function historyInput(text){
  if(!text.trim())return morningIds;
  const raw=[...new Set(text.trim().split(/[,、\s]+/))];
  if(raw.length>12||raw.some(n=>!/^[1-9][0-9]{8}$/.test(n)))throw Error('MMSI');
  return raw.map(Number);
}
export async function captureMorning(sample,own,target=fixedEpoch,ids=morningIds,wxTask){
  if(!Number.isFinite(target)||!ids.length||ids.length>12)throw Error('Invalid history query');
  const ships=ids.map(id=>sample.features.find(f=>f.id===id)??{id,properties:{name:String(id)}});
  const western=own&&unproject(own).lon<136,fixed=target===fixedEpoch&&!western;
  const saved=savedWeather(own,target);
  const [tracks,weather,water]=await Promise.all([
    Promise.allSettled(ships.map(f=>trackFor(f,target,own))),
    wxTask??(fixed?null:saved??pastWeather(own,target)),
    fixed||western||saved?getCurrent:captureCurrent(target)
  ]);
  const failures=tracks.filter(r=>r.status==='rejected').length;
  if(failures===ships.length)throw Error('No '+timeFmt.format(target).slice(0,5)+' positions or history unavailable');
  const features=tracks.map(r=>r.value).filter(Boolean);
  if(!features.length)throw Error('No usable historical position');
  const snapshot={type:'FeatureCollection',features};
  return {morning:true,target,requestedIds:ids,failures,snapshot,fetched:Date.now(),time:latestAIS(snapshot),water,weather,
    maxDelta:features.length?Math.max(...features.map(f=>Math.abs(Date.parse(f.properties.seen)-target)))/1000:null};
}
