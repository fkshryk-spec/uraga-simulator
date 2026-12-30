// The OVATION map is a short-term model forecast. It is not an optical observation.
export const northern=region=>['ne','nw','no'].includes(region);
const base='https://services.swpc.noaa.gov/';
export const feeds={
  oval:base+'json/ovation_aurora_latest.json',
  observed:base+'products/noaa-planetary-k-index.json',
  forecast:base+'products/noaa-planetary-k-index-forecast.json'
};
const min=60000,hour=60*min,rad=Math.PI/180;
const clamp=x=>Math.max(0,Math.min(1,x));
const valid=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const utcPoint=v=>typeof v==='string'?Date.parse(/[Zz]|[+-]\d\d:?\d\d$/.test(v)?v:v.replace(' ','T')+'Z'):NaN;
const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
export function readOvation(raw) {
  const observation=utcPoint(raw?.['Observation Time']),forecast=utcPoint(raw?.['Forecast Time']);
  if(!Number.isFinite(observation)||!(forecast>=observation)||forecast-observation>2*hour||!Array.isArray(raw.coordinates))return;
  // Store only the northern hemisphere. 255 keeps missing cells distinct from zero.
  const values=new Uint8Array(360*91).fill(255);
  let count=0;
  for(const row of raw.coordinates){
    if(!Array.isArray(row))continue;
    const [lon,lat,value]=row;
    if(!Number.isInteger(lon)||!Number.isInteger(lat)||!valid(lon,359)||!valid(lat,90)||!valid(value,100))continue;
    const i=lon*91+lat;
    if(values[i]===255)count++;
    values[i]=Math.round(value);
  }
  if(count)return {observation,forecast,values};
}
export function localProbability(map,lon,lat) {
  if(!map||!Number.isFinite(lon)||!valid(lat,90))return null;
  const x=(lon%360+360)%360,y=Math.floor(lat),ix=Math.floor(x),dx=x-ix,dy=lat-y;
  let sum=0;
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const weight=(i?dx:1-dx)*(j?dy:1-dy);
    if(!weight)continue;
    const n=map.values[(ix+i)%360*91+y+j];
    if(!valid(n,100))return null;
    sum+=weight*n;
  }
  return sum;
}
export function parseKp(rows,source) {
  if(!Array.isArray(rows))return [];
  const columns=Array.isArray(rows[0])?rows[0]:null;
  const out=[];
  for(const v of rows){
    if(!v||v===columns)continue;
    const row=columns&&Array.isArray(v)?Object.fromEntries(columns.map((name,i)=>[name,v[i]])):v;
    const time=utcPoint(row.time_tag),n=row.Kp??row.kp;
    if(typeof n!=='number'&&!(typeof n==='string'&&n.trim()))continue;
    if(!valid(+n,9)||!Number.isFinite(time))continue;
    out.push({time,kp:+n,source:source==='observed'||row.observed==='observed'?'観測':row.observed==='estimated'?'暫定':'予報'});
  }
  return out;
}
export async function fetchAurora(signal,get=fetch) {
  const result={};
  await Promise.allSettled(Object.entries(feeds).map(async ([key,url])=>{
    const r=await get(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)return;
    const v=await r.json();
    result[key]=key==='oval'?readOvation(v):parseKp(v,key);
  }));
  result.at=Date.now();
  return result;
}
export function liveClock(s,now){
  return s.season==='today'&&s.rate===1&&Math.abs(s.epoch-now)<=10*min;
}
export function activity(s,record,now=Date.now()){
  const exhibit=s.season==='aurora',t=s.epoch;
  const fresh=record&&record.at<=now&&now-record.at<20*min;
  const oval=fresh&&liveClock(s,now)&&record.oval;
  const validOval=oval&&t>=oval.observation-5*min&&t-oval.observation<=90*min&&
    t>=oval.forecast-80*min&&t<=oval.forecast+30*min;
  const map=validOval&&localProbability(oval,s.lon,s.lat)!=null?oval:null;
  const slot=row=>row.time<=t&&row.time+3*hour>t;
  const kpEntry=!exhibit&&fresh&&(record.observed?.find(slot)??record.forecast?.find(slot));
  return {map,kp:kpEntry?kpEntry.kp:exhibit?5:2,kpSource:kpEntry?kpEntry.source:'仮定',
    at:map||kpEntry?record.at:null,exhibit};
}
// In the absence of a valid map this is an illustration, not a space-weather model.
export function estimatedLevel(lon,lat,t,kp){
  const month=new Date(t).getUTCMonth();
  const night=.5+.5*Math.cos((t/hour+lon/15+1)*Math.PI/12);
  const winter=.5+.5*Math.cos(month*Math.PI/6);
  const oval=Math.exp(-(((lat-(69-.9*kp))/(6+.82*kp))**2));
  return 100*clamp((lat-53+.9*kp)/9)*clamp((.07+.88*oval)*(.41+.10*kp)*(.57+.43*night)*(.73+.27*winter));
}
// Destination on a sphere, 0° north. Longitude wraps at 0/360° in the grid.
export function along(p,bearing,km){
  const angle=km/6371,lat=p.lat*rad,a=bearing*rad;
  const y=Math.asin(Math.sin(lat)*Math.cos(angle)+Math.cos(lat)*Math.sin(angle)*Math.cos(a));
  const x=Math.atan2(Math.sin(a)*Math.sin(angle)*Math.cos(lat),Math.cos(angle)-Math.sin(lat)*Math.sin(y));
  return {lat:y/rad,lon:p.lon+x/rad};
}
export function auroraField(s,record,now){
  const activityNow=activity(s,record,now);
  const {map,kp}=activityNow;
  const sample=p=>map?localProbability(map,p.lon,p.lat):estimatedLevel(p.lon,p.lat,s.epoch,kp);
  const local=sample(s),ahead=sample(along(s,s.heading,320));
  const strength=bearing=>{
    const near=sample(along(s,bearing,160)),far=sample(along(s,bearing,480));
    const horizon=sample(along(s,bearing,800));
    return clamp(Math.max(.72*local,.28*local+.72*near,.81*far,.55*horizon)/100);
  };
  return {...activityNow,local,ahead,strength};
}
export function skyTransmission(sunY,moonlight,cloud,visibility){
  const dark=clamp(-sunY/.22);
  const clear=1-clamp((cloud-10)/90)**1.6;
  return dark*dark*(3-2*dark)*clear*(1-.48*clamp(moonlight))*clamp((visibility-450)/1750);
}
export function describeAurora(a,sunY){
  const state=a.exhibit?'演出・推定':a.map?'NOAA 予報':'推定';
  const reason=sunY>=0?'日中':a.gain<.005?'視認困難':'Kp '+Number(a.kp.toFixed(2));
  const label='オーロラ　'+state+' ・ '+reason;
  const source=a.map?'NOAA SWPC OVATION　予報 '+stamp(a.map.forecast)+'\n船位 '+Math.round(a.local)+'%　前方320 km '+(a.ahead==null?'欠測':Math.round(a.ahead)+'%'):
    a.exhibit?'演出用の日時と活動度。実況ではありません。':'緯度・季節・時刻・Kpから推定';
  const detail=source+'\nKp '+Number(a.kp.toFixed(2))+'（'+a.kpSource+'）'+(a.at?'　NOAA SWPC 取得 '+stamp(a.at):'')+'\n発光の形・色・動きは模擬';
  return {label,detail};
}
