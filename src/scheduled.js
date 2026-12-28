import ferry from '../data/ferry.json' with {type:'json'};
import {project} from './zones.js';
import {KNOT} from './dynamics.js';
import {stepEtajima} from './etajima.js';
import {stepFishing} from './seto-fishing.js';
import {publicEdition} from './edition.js';
// The real identifiers are only used to deduplicate the private snapshot.
const ferryIds=[['sim-ferry-a','SIM F01'],['sim-ferry-b','SIM F02']];

// Timetable demonstration only. A lane offset keeps opposite ferries apart.
function path(points){
  let d=0,last;
  return points.map(pair=>{
    const a=project(...pair);
    if(last)d+=Math.hypot(a.x-last.x,a.z-last.z);
    last=a;return {...a,d};
  });
}
export const ferryPath=path(ferry.points);
const terminal=ferryPath.at(-1).d;
function point(line,d,dir,shift=0){
  const n=line.findIndex((p,i)=>i>0 && p.d>=d);
  const i=n<1?line.length-1:n,a=line[i-1],b=line[i];
  const f=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d)));
  const heading=Math.atan2(b.x-a.x,a.z-b.z)+(dir<0?Math.PI:0);
  return {x:a.x+f*(b.x-a.x)+shift*Math.cos(heading),z:a.z+f*(b.z-a.z)+shift*Math.sin(heading),heading};
}
function scheduled(id,spec,line,d,dir){
  const t={spec,id,active:true,line,d,dir,speed:spec.maxKnots*KNOT,name:spec.name,checkIn:0,wait:0};
  updateSchedule(t,0);return t;
}
export function passengerTraffic(ships,mode){
  if(!ships.jetfoil)return [];
  const list=ferry.ships.map((s,i)=>{
    // In the radio drill both ferries start outside the 1,000 yd exclusion.
    // From rest at 030 degrees, 9–12 kt brings the outbound one into view.
    const start=mode==='vhfFerry'?(i?9900:6000):mode==='ferry'?(i?6940:6340):(i?410:terminal*.88966);
    const inbound=(mode==='ferry'||mode==='vhfFerry')&&i===1;
    const [id,name]=ferryIds[i];
    return scheduled(id,{...s,name,model:'ferry',variant:i,maxKnots:s.speed},ferryPath,start,inbound?-1:1);
  });
  const line=path(ships.jetfoil.points);
  list.push(scheduled('jetfoil',publicEdition?{...ships.jetfoil,name:'SIM J01'}:ships.jetfoil,line,mode==='fast'?5270:5420,1));
  return list;
}
export function updateSchedule(t,dt){
  if(t.fishingRun)return stepFishing(t,dt);
  if(t.etajima)return stepEtajima(t,dt);
  const ferry=t.spec.model==='ferry',end=t.line.at(-1).d;
  if(t.wait>0){t.wait-=dt;t.speed=0;return;}
  if((t.d>=end && t.dir>0)||(t.d<=0 && t.dir<0)){
    if(!ferry){t.active=false;return;}
    t.dir*=-1;t.wait=90;t.speed=0;return;
  }
  const k=ferry?Math.min(13,4+Math.min(t.d,end-t.d)*.007):43;
  t.speed=k*KNOT;
  t.d=Math.max(0,Math.min(end,t.d+t.speed*dt*t.dir));
  const p=point(t.line,t.d,t.dir,ferry?32:0);
  t.x=p.x;t.z=p.z;
  const look=point(t.line,t.d+Math.min(80,Math.abs((t.dir===1?end:0)-t.d))*t.dir,t.dir,ferry?32:0);
  t.heading=Math.hypot(look.x-p.x,look.z-p.z)>1?Math.atan2(look.x-p.x,p.z-look.z):p.heading;
  t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
}
