import harumi from '../data/harumi-passage.json' with {type:'json'};
import {project,unproject} from './coordinates.js';
import {centre,routes,entrance,entranceInfo} from './zones.js';
export const harumiPath=harumi.map(p=>project(...p));
const RAD=Math.PI/180;
const reverse=path=>[...path].reverse();
// Geodetic reference direction on a short segment, distinct from the
// ship's heading, COG and bearing from an off-track position to the waypoint.
export function courseOf(a,b){
  const p=unproject(a),q=unproject(b);
  const lat=(p.lat+q.lat)*.5*RAD,e2=.00669437999;
  const scale=Math.cos(lat)*(1-e2*Math.sin(lat)**2)/(1-e2);
  return (Math.atan2((q.lon-p.lon)*scale,q.lat-p.lat)/RAD+360)%360;
}
export function courseText(d){
  const n=Math.round(d*10)%3600;
  return String(Math.floor(n/10)).padStart(3,'0')+'.'+n%10+'°';
}
export function nearestLeg(p,path){
  let min=Infinity,i=1;
  for(let k=1;k<path.length;k++){
    const a=path[k-1],b=path[k],x=b.x-a.x,z=b.z-a.z;
    const f=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
    const d=(a.x+x*f-p.x)**2+(a.z+z*f-p.z)**2;
    if(d<min){min=d;i=k;}
  }
  return i;
}
export function channelCourse(sim){
  const {own:b,zone:z,west:v}=sim;
  let path;
  if(v?.tide?.noGuide)return null;
  if(sim.trip?.pilotApproach)path=sim.trip.pilotLeg;
  else if(v&&!sim.freeSailing)path=v.path;
  else if(sim.mode==='harumiRun'&&!sim.freeSailing)path=harumiPath;
  else if(z.id==='uraga')path=z.north?centre:reverse(centre);
  else if(z.id==='nakanose')path=routes[1].axis;
  else if(!v&&['south','outbound','inbound'].includes(sim.mode)
    &&(entranceInfo(b).southOfGate||sim.mode==='inbound'&&!sim.trip.entered)){
    path=sim.mode==='inbound'?entrance:reverse(entrance);
  }
  if(!path)return null;
  const i=nearestLeg(b,path);
  const current=courseOf(path[i-1],path[i]);
  // Along-track distance, so an offset from the centre buoys doesn't
  // prevent advance notice of a bend on the starboard side of the lane.
  let next=null,turnDistance=0;
  for(let k=i;k<path.length-1;k++){
    const end=path[k],dx=end.x-path[k-1].x,dz=end.z-path[k-1].z;
    const length=Math.hypot(dx,dz);
    if(length)turnDistance+=k===i?Math.max(0,((end.x-b.x)*dx+(end.z-b.z)*dz)/length):length;
    const d=courseOf(path[k],path[k+1]);
    if(Math.abs(Math.sin((d-current)*RAD/2))>.009){next=d;break;}
  }
  return {current,next,turnDistance:next==null?null:turnDistance};
}
export function atGoal(sim){
  if(sim.freeSailing||sim.ended&&sim.ended!=='passed')return false;
  if(sim.ended==='passed'||sim.west?.arrived)return true;
  if(sim.mode==='harumiRun'){
    const last=harumiPath.at(-1);
    return Math.hypot(last.x-sim.own.x,last.z-sim.own.z)<180;
  }
  return sim.mode==='yokosuka'&&sim.trip.yokoExit;
}
export function continueAfterGoal(sim){
  if(!atGoal(sim))return false;
  sim.freeSailing=true;sim.ended=null;sim.frameRemainder=0;
  return true;
}
