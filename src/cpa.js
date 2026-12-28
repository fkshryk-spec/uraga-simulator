import {dateFmt,timeFmt} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {formatDistance} from './distance.js';

// x points east, z south. Ground vectors already include drift. Never
// substitute the bow heading, engine order or speed through the water.
export function groundVector(b){
  if(Number.isFinite(b?.dx)&&Number.isFinite(b?.dz))return [b.dx,b.dz];
  const speed=b?.groundSpeed??(Number.isFinite(b?.sog)?b.sog*KNOT:null),cog=b?.cog;
  if(speed===0)return [0,0];
  if(!(Number.isFinite(speed)&&speed>0&&speed<102.3*KNOT&&Number.isFinite(cog)&&cog>=0&&cog<360))return null;
  const h=cog*Math.PI/180;
  return [speed*Math.sin(h),-speed*Math.cos(h)];
}

// Actual ground velocity in m/s shared by the chart and CPA prediction.
export function targetVector(sim,t,report){
  if(!t||t.active===false)return null;
  // AIS ingestion can substitute zero speed or heading when the original
  // motion report is incomplete. Those defaults are not a ground vector.
  if(!t.line&&!t.exercise&&(t.observed||t.aisType!=null||t.seen!=null)){
    const p=report??sim.feed?.snapshot?.features?.find(f=>String(f.id)===String(t.id))?.properties;
    if(p&&![1,5,6].includes(p.nav_status)&&!groundVector(p))return null;
  }
  // Ferries retain their last arrival vector throughout a terminal dwell.
  const stopped=t.voyage?.arrived||t.line&&(t.wait>0||t.speed===0);
  const other=stopped?[0,0]:groundVector(t),factor=t.giveWayFactor??1;
  if(!other||!Number.isFinite(factor)||factor<0)return null;
  return factor===1?other:[other[0]*factor,other[1]*factor];
}

const unavailable=state=>({state,distance:null,seconds:null,at:null});
// A forward projection of the two position reference points. No forecast
// of route changes, hull clearance or future collision avoidance manoeuvres.
export function predictCPA(sim,t,report){
  const b=sim?.own;
  if(!b||!t||t.active===false||![b.x,b.z,t.x,t.z].every(Number.isFinite))return unavailable('missing');
  const own=groundVector(sim)??groundVector(b);
  if(!own)return unavailable('missing');
  const other=targetVector(sim,t,report);
  if(!other)return unavailable('missing');
  const x=t.x-b.x,z=t.z-b.z;
  const vx=other[0]-own[0],vz=other[1]-own[1];
  const vv=vx*vx+vz*vz;
  if(vv<1e-8)return unavailable('parallel');
  const tau=-(x*vx+z*vz)/vv;
  if(tau< -1e-6)return unavailable('opening');
  const seconds=tau>1e-6?tau:0;
  const distance=Math.hypot(x+seconds*vx,z+seconds*vz);
  if(!Number.isFinite(distance)||!Number.isFinite(tau))return unavailable('missing');
  const now=Number.isFinite(sim.epoch)&&Number.isFinite(sim.time)?sim.epoch+sim.time*1000:null;
  const end=now==null?null:now+seconds*1000;
  const at=end!=null&&Math.abs(end)<=8.64e15?end:null;
  return {state:seconds?'closing':'now',distance,seconds,at,now};
}

const labels={
  closing:['接近中','Closing'],now:['現在が最接近','At CPA now'],
  opening:['離反中','Opening range'],parallel:['相対停止','No relative motion'],
  missing:['船位・対地速度の欠測','Position or ground velocity unavailable']
};
const pad=n=>String(n).padStart(2,'0');
export function formatCPA(result,en=false){
  const {state,distance,seconds,at,now}=result;
  const status=labels[state][en?1:0];
  if(seconds==null)return {status,cpa:'—',tcpa:'—',jst:'—'};
  const cpa=formatDistance(distance);
  const s=Math.round(seconds);
  const tcpa=pad(Math.floor(s/60))+(en?'m ':'分')+pad(s%60)+(en?'s':'秒');
  let jst='—';
  if(at!=null){
    const day=dateFmt.format(at);
    jst=(day===dateFmt.format(now)?'':day+' ')+timeFmt.format(at)+' JST';
  }
  return {status,cpa,tcpa,jst};
}
