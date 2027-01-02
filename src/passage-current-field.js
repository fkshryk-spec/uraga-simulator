// Same reference series as the tides panel, with a bounded spatial estimate.
// Grid cells are hourly surface vectors, already including tides. Do not
// add a second tidal term or rotate them with the direction of the vessel.
import grid from '../data/passage-currents.json' with {type:'json'};
import {nearbyStream} from './nearby-streams.js';
import {extraStrait} from './extra-strait.js';
import {KNOT} from './dynamics.js';
const rad=Math.PI/180;
function water(vx,vz,source){
  const speed=Math.hypot(vx,vz);
  return {vx,vz,speed,direction:speed?(Math.atan2(vx,-vz)/rad+360)%360:0,source};
}
function fade(r){
  if(r>=1)return 0;
  if(r<=.4)return 1;
  const t=(r-.4)/.6;
  return (1-t)**2*(1+2*t);
}
function ellipse(x,y,axis,major,minor){
  const a=axis*rad;
  return fade(Math.hypot((x*Math.sin(a)+y*Math.cos(a))/major,(x*Math.cos(a)-y*Math.sin(a))/minor));
}
export function passageCurrent(lon,lat,ms){
  if(![lon,lat,ms].every(Number.isFinite))return null;
  if(Math.abs(lon-133.95)<.12&&Math.abs(lat-34.41667)<.06){
    const w=ellipse((lon-133.95)*91.9,(lat-34-25/60)*110.93,75,8,2.6);
    const b=w&&extraStrait('備讃瀬戸',ms);
    if(b)return water(w*KNOT*b.stationKnots*(b.flow==='W'?-1:1),0,
      '備讃瀬戸・海保推算を局地補間 / Bisan · modelled from JCG predictions');
  }
  if(Math.abs(lon-136.988)<.1&&Math.abs(lat-34.581)<.08){
    const w=ellipse((lon-136.988)*91.7,(lat-34.581)*110.94,315,6,1.85);
    const r=w&&nearbyStream('伊良湖水道',ms);
    // The fitted signed magnitude uses the SMOC grid's principal axis.
    // Approximate NW/SE in the throat, not the open grid's bearing.
    if(r)return water(-w*KNOT*r.v*Math.SQRT1_2,-w*KNOT*r.v*Math.SQRT1_2,
      '伊良湖水道・推定表層流 / Irago · estimated surface current');
  }
  const hour=(ms-grid.epoch)/3600000;
  if(hour<0||hour>grid.hours-1)return null;
  const group=lat>41&&lat<42?grid.groups.tsugaru:lat>26&&lat<27?grid.groups.hormuz:
    lat>1&&lat<1.42?grid.groups.singaporeStrait:lat< -5.64&&lat> -6.25?grid.groups.sunda:null;
  if(!group)return null;
  const i=Math.min(Math.floor(hour),grid.hours-2),frac=hour-i,dx=111.32*Math.cos(lat*rad);
  let vx=0,vz=0,total=0,envelope=0;
  for(const [x,y,v] of group){
    const distance=Math.hypot((lon-x)*dx,(lat-y)*110.9);
    const weight=fade(distance/14);
    if(!weight)continue;
    const k=weight/Math.max(.0001,distance*distance),j=i*2;
    vx+=k*(v[j]*(1-frac)+v[j+2]*frac);
    vz-=k*(v[j+1]*(1-frac)+v[j+3]*frac);
    total+=k;
    envelope=Math.max(envelope,weight);
  }
  if(!total)return null;
  const scale=.01*envelope/total;
  return water(vx*scale,vz*scale,'推定表層流 / Open-Meteo · Copernicus Marine SMOC');
}
