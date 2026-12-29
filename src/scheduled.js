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
// Round the rail itself, including its parallel lane offset. Rotating a
// 32 m offset at a polyline vertex would otherwise move a ferry sideways
// in one tick. The velocity is the derivative of the very same curve.
function sailingPoint(line,d,dir,shift){
  const i=line.findIndex(p=>p.d>d);
  const j=i<1?line.length-1:i;
  for(const k of [j-1,j]){
    if(!k||k===line.length-1)continue;
    const c=line[k],prev=line[k-1],next=line[k+1];
    const width=Math.min(shift?380:660,.48*(c.d-prev.d),.48*(next.d-c.d));
    if(Math.abs(d-c.d)>width)continue;
    const start=c.d-width,end=c.d+width;
    const u=(d-start)/(2*width),v=1-u;
    const p=point(line,start,dir),q=point(line,end,dir);
    const dx=v*(c.x-p.x)+u*(q.x-c.x),dz=v*(c.z-p.z)+u*(q.z-c.z);
    const heading=Math.atan2(dir*dx,-dir*dz);
    const length=Math.hypot(dx,dz);
    const rotation=((c.x-p.x)*(q.z-c.z)-(c.z-p.z)*(q.x-c.x))/(length*length*2*width);
    return {x:v*v*p.x+2*v*u*c.x+u*u*q.x+shift*Math.cos(heading),
      z:v*v*p.z+2*v*u*c.z+u*u*q.z+shift*Math.sin(heading),
      heading,scale:Math.max(.4,length/width-dir*shift*rotation)};
  }
  return point(line,d,dir,shift);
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
  if(t.wait>0){
    const step=Math.min(dt,t.wait);
    t.wait-=step;t.speed=t.dx=t.dz=0;
    // Complete a slow turn in the terminal, tapering the lane offset
    // to zero on both approaches so the centre stays put.
    t.heading+=Math.PI*step/90;return;
  }
  if((t.d>=end && t.dir>0)||(t.d<=0 && t.dir<0)){
    if(!ferry){t.active=false;return;}
    t.dir*=-1;t.wait=90;t.speed=t.dx=t.dz=0;return;
  }
  const k=ferry?Math.min(13,4+Math.min(t.d,end-t.d)*.007):43;
  t.speed=k*KNOT;
  const start=t.d,travel=t.speed*dt;
  let step=travel*t.dir/(t.trackScale||1),p;
  for(let i=0;i<3;i++){
    t.d=Math.max(0,Math.min(end,start+step));
    const fade=Math.min(1,t.d/500,(end-t.d)/500);
    p=sailingPoint(t.line,t.d,t.dir,ferry?32*fade*fade*(3-2*fade):0);
    if(!travel||t.d===0||t.d===end)break;
    // The normal of an offset track rotates at the ends of an arc.
    // Correct the distance in water rather than taking the rail's speed.
    const actual=Math.hypot(p.x-t.x,p.z-t.z);
    if(!actual||Math.abs(actual-travel)<travel*.003)break;
    step*=travel/actual;
  }
  t.trackScale=p.scale??1;
  t.x=p.x;t.z=p.z;
  t.heading=p.heading;
  t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
}
