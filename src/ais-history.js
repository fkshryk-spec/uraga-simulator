// Only the displayed map and one selected vessel. Keep responses in memory.
import {shipReport,observerSource} from './observer-ais.js';
import {vesselTile} from './watch-vector.js';
import {mercator,longitude,latitude,wrap,dx,metres} from './watch-geo.js';
import {restricted} from './globe-geo.js';
import {inCuba} from './watch-cuba.js';
import {merchantReport,civilianReport} from './merchant-port.js';
const api='https://ais.openwaters.io/v1/vessels',world=[[-90,-180,90,180]];
let blocked=0;
const budget=[];
async function request(path,signal,tile=false){
  const now=Date.now();
  while(budget.length&&budget[0]<now-61000)budget.shift();
  if(now<blocked||budget.length>=12)throw Error('429');
  budget.push(now);
  const r=await fetch(api+path,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(13000)])});
  if(r.status===429)blocked=Date.now()+1000*(+r.headers.get('retry-after')||61);
  if(!r.ok)throw Error(String(r.status));
  return tile?r.arrayBuffer():r.json();
}
export function tileReports(buffer,at,z=0,i=0,j=0){
  const ships=[],n=2**z;
  vesselTile(buffer,(p,x,y)=>{
    const lon=longitude((i+x)/n),lat=latitude((j+y)/n);
    const age=p.position_age_s??p.age_s;
    if(!Number.isFinite(age)||age<0||age>1800||!(x>=0&&y>=0&&x<1&&y<1))return;
    const properties={...p,seen:new Date(at-age*1000).toISOString()};
    const s=shipReport({type:'Feature',properties,geometry:{type:'Point',coordinates:[lon,lat]}},world,at);
    if(s&&p.type>0)ships.push({...s,coarse:true});
  });
  return ships;
}
export async function wideAIS(cam,signal){
  // The provider generalises world tiles. One tile at globe scale, then
  // the four nearest tiles of the active view, with no offline downloads.
  const z=cam.zoom<3?0:Math.min(5,Math.floor(cam.zoom)-2),n=2**z;
  const c=cam.x*n,d=cam.y*n,i=Math.floor(c),j=Math.floor(d);
  const tiles=[[i,j]];
  if(z){
    const x=i+(c-i>.5?1:-1),y=j+(d-j>.5?1:-1);
    tiles.push([x,j],[i,y],[x,y]);
  }
  const results=await Promise.allSettled(tiles.filter(([,y])=>y>=0&&y<n).map(async([x,y])=>{
    x=(x+n)%n;
    const buffer=await request('/tiles/'+[z,x,y].join('/')+'?kind=vessel&max_age=30m',signal,true);
    return tileReports(buffer,Date.now(),z,x,y);
  }));
  const ships=[...new Map(results.flatMap(r=>(r.value??[]).map(s=>[s.id,s]))).values()];
  return {wide:true,ships,at:Date.now(),fallback:false,partial:results.some(r=>r.status==='rejected'),credits:[...new Set(ships.map(s=>observerSource(s.source)))]};
}
export async function findReports(q,signal){
  const term=q.normalize('NFKC').trim();
  if(term.length<2||term.length>36)return [];
  const data=await request('?q='+encodeURIComponent(term)+'&max_age=all',signal);
  const now=Date.now();
  return (data.features??[]).map(f=>shipReport(f,world,now,Infinity)).filter(v=>v&&v.type>0);
}
export function decodeHistory(data,ship,from,to){
  const p=data?.properties,g=data?.geometry;
  if(!p||Number(p.mmsi)!==ship.id||!civilianReport(p)||!civilianReport(ship)||!Array.isArray(p.times))return null;
  const path=g?.type==='Point'?[g.coordinates]:g?.type==='LineString'?g.coordinates:null;
  if(!Array.isArray(path)||p.times.length!==path.length)return null;
  const credits=new Set(),breaks=new Set(p.breaks??[]),positions=[];
  const source=data.attribution??p.attribution,owners=source?Object.keys(source):[];
  const add=id=>{const credit=observerSource(id);if(credit)credits.add(credit);return !!credit;};
  const allowed=owners.length>0&&owners.every(add);
  let prev=null;
  const read=(a,i,max)=>Number.isFinite(a?.[i])&&a[i]>=0&&a[i]<max?a[i]:null;
  for(let i=0;i<path.length;i++){
    const time=Date.parse(p.times[i]),coord=path[i],owner=Array.isArray(p.source)?p.source[i]:p.source;
    const [lon,lat]=Array.isArray(coord)?coord:[];
    if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>85.05||restricted(lon,lat)||
      (inCuba(lon,lat)&&!merchantReport(ship,true))||!(owner?add(owner):allowed)||
      !Number.isFinite(time)||time<from||time>to||time<=(positions.at(-1)?.time??0)){prev=null;continue;}
    const {x,y}=mercator(lon,lat),dt=prev?(time-prev.time)/1000:0;
    const distance=prev?Math.hypot(dx(x-prev.x),y-prev.y)*metres(lat):0;
    const start=!prev||breaks.has(i)||dt>600||distance>100+dt*55;
    positions.push(prev={x,y,time,start,cog:read(p.cog,i,360),heading:read(p.heading,i,360),sog:read(p.sog,i,102.3),status:read(p.nav_status,i,15)});
  }
  return {positions,credits:[...credits],truncated:!!p.truncated,from,to};
}
export async function voyageHistory(ship,start,hours,signal){
  const end=Math.min(Date.now(),start+hours*3600000);
  if(!Number.isFinite(start)||start>=end)throw Error('date');
  const query=new URLSearchParams({from:new Date(start).toISOString(),to:new Date(end).toISOString(),interval:String(hours>=24?120:hours>=6?30:10),limit:'1000'});
  const r=await request('/'+ship.id+'/track?'+query,signal);
  return decodeHistory(r,ship,start,end);
}
// During a break no vessel is drawn, and the track starts a new line.
export function sampleHistory(points,time){
  let lo=0,hi=points.length;
  while(lo<hi){const i=(lo+hi)>>1;if(points[i].time<=time)lo=i+1;else hi=i;}
  const a=points[lo-1],b=points[lo];
  if(!a||(time>a.time&&(!b||b.start)))return null;
  const f=b?(time-a.time)/(b.time-a.time):0;
  const x=f?wrap(a.x+dx(b.x-a.x)*f):a.x,y=f?a.y+(b.y-a.y)*f:a.y;
  if(restricted(longitude(x),latitude(y)))return null;
  return {x,y,lon:longitude(x),lat:latitude(y),seen:a.time,reportedSog:a.sog,reportedCog:a.cog,
    heading:a.heading??a.cog??0,sog:a.sog??0,cog:a.cog??0,navStatus:a.status};
}
