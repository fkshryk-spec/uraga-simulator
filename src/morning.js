import {fixedEpoch,project,unproject,timeFmt} from './coordinates.js';
import {latestAIS,boundsAt,withinDeadline} from './ais.js';
import {coastSpec} from './ais-coast.js';
import {trafficFilter,civilianReport,reportType} from './merchant-port.js';
import wx from '../data/weather-eight.json' with {type:'json'};

// The explicit history form selects departure positions independently of
// the optional background requests for visible vessels' prior tracks.
export const morningIds=[];
export const trackBudget=12;
const delta=5*60000;
const iso=ms=>new Date(ms).toISOString().replace('.000Z','Z');
// Open Waters offers no historical bbox. Use the recent area list only
// to identify candidate vessels, never to fill in a missing past position.
export function historyCandidates(snapshot,origin){
  const candidates=[];
  for(const {id,geometry,properties} of snapshot.features){
    if(coastSpec(properties,id))continue;
    if(!/^[1-9][0-9]{8}$/.test(String(id)))continue;
    const pos=project(...geometry.coordinates);
    candidates.push({id,distance:Math.hypot(pos.x-origin.x,pos.z-origin.z)});
  }
  return candidates.sort((a,b)=>a.distance-b.distance||a.id-b.id).map(c=>c.id);
}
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
  // A track can carry scalar metadata or a value per fix. Check the chosen
  // report before reducing it to the fields retained by a departure.
  const allow=trafficFilter(origin?.chartKey);
  const fix=allow?Object.fromEntries(Object.entries(p).map(([k,x])=>[k,Array.isArray(x)?x[index]:x])):p;
  const type=allow?reportType(fix)??reportType(v):v.type;
  if(coastSpec(v,feature.id)||coastSpec({...fix,type},feature.id))return null;
  if(allow&&(!civilianReport(v)||!allow({...fix,type})))return null;
  const properties={name:fix.name||v.name,mmsi:feature.id,imo:v.imo,length:v.length,beam:v.beam,
    callsign:v.callsign,flag:v.flag,type,kind:'vessel',source:'Open Waters · track',seen:p.times[index]};
  if(!hubAt(track,index))return null;
  properties.source='aishub';
  if(Array.isArray(p.destination)&&typeof p.destination[index]==='string')properties.destination=p.destination[index];
  // Do not reuse speed, heading, voyage fields or status from a later report.
  for(const key of ['cog','heading','sog','nav_status']){
    const n=p[key]?.[index];properties[key]=Number.isFinite(n)?n:null;
  }
  return {type:'Feature',id:feature.id,properties,geometry:{type:'Point',coordinates:[lon,lat]},
    attribution:track.attribution??p.attribution};
}
export function hubAt(track,index){
  const p=track.properties;
  const source=Array.isArray(p.source)?p.source[index]:p.source;
  if(source)return String(source).toLowerCase()==='aishub';
  const credits=track.attribution??p.attribution;
  const credit=Array.isArray(credits)&&credits.length===1?credits[0]:credits;
  return (credit!=null&&typeof credit==='object'&&Object.keys(credit).length===1&&Object.hasOwn(credit,'aishub'))||
    typeof credit==='string'&&/^(?:data:\s*)?aishub(?: contributors)?[. ]*$/i.test(credit.trim());
}
async function trackFor(f,target,origin,signal){
  const params=new URLSearchParams({from:iso(target-delta),to:iso(target+delta),interval:'0'});
  const r=await fetch('https://ais.openwaters.io/v1/vessels/'+f.id+'/track?'+params,{
    signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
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
  if(raw.length>trackBudget||raw.some(n=>!/^[1-9][0-9]{8}$/.test(n)))throw Error('MMSI');
  return raw.map(Number);
}
export async function captureMorning(own,target,ids,lookup){
  if(!Number.isFinite(target)||!ids.length||(!lookup&&ids.length>trackBudget))throw Error('Invalid history query');
  lookup??=(_,load)=>load();
  const ships=ids.map(id=>({id,properties:{name:String(id)}}));
  const tracks=await Promise.allSettled(ships.map(f=>lookup(f.id,()=>
    withinDeadline(5000,signal=>trackFor(f,target,own,signal)))));
  const failures=tracks.filter(r=>r.status==='rejected').length;
  if(failures===ships.length)throw Error('No '+timeFmt.format(target).slice(0,5)+' positions or history unavailable');
  const features=tracks.map(r=>r.value).filter(Boolean);
  if(!features.length)throw Error('No usable historical position');
  const snapshot={type:'FeatureCollection',features};
  return {morning:true,target,requestedIds:ids,failures,snapshot,fetched:Date.now(),time:latestAIS(snapshot)};
}
