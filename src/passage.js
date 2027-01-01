import {foilTrack} from './foil-track.js';
import harumi from '../data/harumi-passage.json' with {type:'json'};
import {project} from './coordinates.js';
import {centre,routes,entrance,entranceInfo,offersWestExit} from './zones.js';
import {distanceUnit,formatDistance} from './distance.js';
import {nauticalMiles} from './units.js';
import {integerPath,referenceDegree} from './guide-path.js';
export {courseOf} from './guide-path.js';
export const harumiPath=harumi.map(p=>project(...p));
const RAD=Math.PI/180;
const southCentre=centre.slice().reverse(),southEntrance=entrance.slice().reverse();
export function courseText(d){
  // Whole degrees for the course to steer. Keep the surveyed marks and
  // cross-track geometry exact, including when 359.5° rounds through north.
  return String((Math.round(d)%360+360)%360).padStart(3,'0')+'°';
}
export function transitBearingText(d){
  const n=Math.round(d*10)%3600;
  return String(Math.floor(n/10)).padStart(3,'0')+'.'+n%10+'°';
}
export function nearestLeg(p,path){
  let min=Infinity,i=1;
  for(let k=1;k<path.length;k++){
    const a=path[k-1],b=path[k],x=b.x-a.x,z=b.z-a.z;
    const f=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
    const d=(a.x+x*f-p.x)**2+(a.z+z*f-p.z)**2;
    // At a shared waypoint the outbound leg has begun. Do not jump to
    // the final segment of a loop which ends at its starting point.
    if(d<min||(d===0&&k===i+1&&f===0)){min=d;i=k;}
  }
  return i;
}
// One directed reference for the chart, the sea overlay and the instruments.
// Do not reverse the reference just because the vessel strayed across it.
export function courseGuide(sim){
  const {own:b,zone:z,west:v}=sim;
  if(sim.freeSailing||sim.mode==='free'||sim.cover||v?.tide?.noGuide)return null;
  let path,axis=false;
  if(!v&&sim.trip?.foilWest)path=foilTrack(sim.mode,b.spec.model);
  else if(sim.trip?.pilotApproach)path=sim.trip.pilotLeg;
  else if(v)path=v.path;
  else if(sim.mode==='harumiRun')path=harumiPath;
  else if(z.id==='uraga'){
    if(offersWestExit(sim.mode))path=centre;
    else if(sim.mode==='south'||sim.mode==='outbound')path=southCentre;
    axis=true;
  }else if(z.id==='nakanose'&&offersWestExit(sim.mode)){
    path=routes[1].axis;axis=true;
  }else if(['south','outbound','inbound'].includes(sim.mode)
    &&(entranceInfo(b).southOfGate||sim.mode==='inbound'&&!sim.trip.entered)){
    path=sim.mode==='inbound'?entrance:southEntrance;
  }
  if(!path||path.length<2)return null;
  const source=path;
  // In Uraga the surveyed buoy axis is also the lane judgement boundary.
  // Round only the reported bearing, never shift that boundary.
  // Both Cuba packs are pre-fitted to whole degrees. Fitting twice can
  // displace the departure by centimetres across the preceding waypoint.
  if(!sim.trip?.foilWest&&source!==centre&&source!==southCentre&&v?.route?.chart?.key!=='cuba'&&sim.mode!=='cubaLoop')path=integerPath(source);
  if(path.length<2)return null;
  const index=nearestLeg(b,path),a=path[index-1],end=path[index];
  const dx=end.x-a.x,dz=end.z-a.z,len=Math.hypot(dx,dz);
  if(!len)return null;
  // Local X east, Z south. Positive = starboard of the directed line,
  // never a helm instruction or a range to the next waypoint.
  const offset=(dx*(b.z-a.z)-dz*(b.x-a.x))/len;
  const supplementary=source===sim.trip?.pilotLeg||source===routes[1].axis||source===entrance||source===southEntrance;
  return {source,path,index,current:referenceDegree(a,end),offset,axis,supplementary};
}
export function offsetText(offset,en,unit=distanceUnit()){
  const m=Math.abs(offset);
  if(m<.5)return en?'On line':'線上';
  const d=unit==='nm'&&nauticalMiles(m)>=.005?nauticalMiles(m).toFixed(2)+' NM':formatDistance(m,unit);
  return (offset>0?(en?'R ':'右 '):(en?'L ':'左 '))+d;
}
export function channelCourse(sim){
  const guide=courseGuide(sim);
  if(!guide)return null;
  const {path,index:i,current}=guide,b=sim.own;
  // Along-track distance, so an offset from the centre buoys doesn't
  // prevent advance notice of a bend on the starboard side of the lane.
  let next=null,turnDistance=0;
  for(let k=i;k<path.length-1;k++){
    const end=path[k],dx=end.x-path[k-1].x,dz=end.z-path[k-1].z;
    const length=Math.hypot(dx,dz);
    if(length)turnDistance+=k===i?Math.max(0,((end.x-b.x)*dx+(end.z-b.z)*dz)/length):length;
    const d=referenceDegree(path[k],path[k+1]);
    if(d!==current){next=d;break;}
  }
  return {...guide,next,turnDistance:next==null?null:turnDistance};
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
