// Local WGS84 scale for short offsets from the three statutory marks.
// Reference points and edges: 海上交通安全法施行令 別表第一・第二.
const R=Math.PI/180, deg=(d,m,s)=>d+m/60+s/3600;
import marks from '../data/marks.json' with {type:'json'};
import {project} from './coordinates.js';
export {project};
export function offset([lon,lat],bearing,length){
  const w=Math.sqrt(1-.00669437999*Math.sin(lat*R)**2);
  return [lon+Math.sin(bearing*R)*length*w/(6378137*R*Math.cos(lat*R)),
    lat+Math.cos(bearing*R)*length*w**3/(6335439.327*R)];
}
const D=[deg(139,44,29),deg(35,18,42)],K=[deg(139,44,43),deg(35,15,22)],A=[deg(139,44,7),deg(35,12,43)];
const P=[offset(D,320,2600),offset(D,280,320),offset(K,90,3700),offset(A,90,4650),offset(A,90,2900),offset(K,90,1950),offset(D,300,3900)];
const east=offset(D,10,3820),west=offset(D,0,4030);
const Q=[offset(east,21,7200),east,P[1],P[0],west,offset(west,21,7200)];
const xy=p=>project(...p);
// Tokyo Bay entrance, JCG Notice 138/2019. The reference for B in this
// notice differs slightly from the statutory mark used for vertices 4/5.
const tsurugi=[deg(139,40,37),deg(35,8,29)];
const ashika=[deg(139,44,6),deg(35,12,44)];
export const eLine=[xy(tsurugi),xy(offset(tsurugi,130,17750))];
export const entrance=[xy(offset(tsurugi,130,7590)),xy(offset(ashika,90,3770))];
export const projectedMarks=marks.map(m=>({...m,...project(m.lon,m.lat)}));
export const aisMarks=[...projectedMarks.filter(m=>m.type==='virtual'),projectedMarks.find(m=>m.ais==='URAGA-CENTER-NO1LB')];
function lateral(p,[a,b]){
  const dx=b.x-a.x,dz=b.z-a.z;
  return (dx*(p.z-a.z)-dz*(p.x-a.x))/Math.hypot(dx,dz);
}
export function entranceInfo(p){
  const fromE=lateral(p,eLine);
  const southOfGate=p.z>=uraga[3].z;
  const section=southOfGate&&fromE<=0;
  const fromAB=lateral(p,entrance);
  return {fromE,fromAB,section,southOfGate,east:fromAB>=0};
}
export const uraga=P.map(xy), nakanose=Q.map(xy);
// Maritime Traffic Safety Act implementing regulations, table 1 row 3.
// From the SW extremity of Dai-Ichi Kaiho, true bearing 235 degrees.
const fort=[deg(139,46,3),deg(35,18,51)];
export const firstFort=xy(fort);
const ruleLine=[firstFort,xy(offset(fort,235,6000))];
export const fromYokosukaLine=p=>lateral(p,ruleLine);
function cut(p,q){
  const a=fromYokosukaLine(p),b=fromYokosukaLine(q),f=a/(a-b);
  return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f};
}
export const yokosukaLine=[cut(uraga[5],uraga[6]),cut(uraga[2],uraga[1])];
export const westExit=[yokosukaLine[0],uraga[6]];
// Northbound exercises can continue to the north gate OR leave for Yokosuka.
// An inbound passage must still enter through the south gate first.
export const offersWestExit=mode=>['north','escort190','cargo','container364','container400','encounter','inbound','yokosuka'].includes(mode);
export function routeToYokosuka(previous,current,p,trip){
  if(trip.yokoExit)return current.id?'departed':null;
  const past=fromYokosukaLine(p)>=0;
  // Use the course relative to the local axis, not absolute west: the
  // northbound lane itself already runs towards the northwest.
  if(!past){
    if(current.id!=='uraga'||!current.north)return 'earlyExit';
    if(current.wrong && p.speed>.3)return 'lane';
    return null;
  }
  if(current.id==='uraga'){
    // Leaving a route through the side is distinct from a transverse crossing.
    // Stay subject to STW 12 until completely outside the route reference line.
    // A beam component to port distinguishes leaving from steering back
    // along either lane. Ignore roundoff for an exactly parallel course.
    const westward=current.dir<0 && Math.abs(current.along)<1-1e-12;
    if((!current.north || current.wrong) && !westward && p.speed>.3)return 'lane';
    trip.yokoLeaving=!current.north;
    return null;
  }
  if(previous?.id==='uraga'&&previous.index===5&&previous.distance<2&&!current.id){
    trip.yokoExit=true;
    trip.yokoLeaving=false;
    return null;
  }
  return 'departed';
}
const mid=(p,q)=>({x:(p.x+q.x)/2,z:(p.z+q.z)/2});
export const centre=projectedMarks.filter(m=>m.name.startsWith('浦賀水道航路中央'));
const axisN=[mid(nakanose[2],nakanose[3]),mid(nakanose[1],nakanose[4]),mid(nakanose[0],nakanose[5])];
export const routes=[{id:'uraga',ring:uraga,axis:centre,gates:[3,6],shared:0},
  {id:'nakanose',ring:nakanose,axis:axisN,gates:[5],shared:2}];
export function closest(p,line,closed){
  let best=Infinity,index=0,angle=0,side=0;
  for(let i=0;i<line.length-(closed?0:1);++i){
    const a=line[i],b=line[(i+1)%line.length];
    const dx=b.x-a.x,dz=b.z-a.z,x=p.x-a.x,z=p.z-a.z;
    const f=Math.min(1,Math.max(0,(dx*x+dz*z)/(dx*dx+dz*dz)));
    const d=(x-dx*f)**2+(z-dz*f)**2;
    if(d<best){best=d;index=i;angle=Math.atan2(dx,-dz);side=Math.sign(dx*z-dz*x);}
  }
  return {distance:Math.sqrt(best),index,angle,side};
}
export function inside(p,ring){
  let yes=false,a=ring.at(-1);
  for(const b of ring){
    if((a.z>p.z)!==(b.z>p.z) && p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x) yes=!yes;
    a=b;
  }
  return yes;
}
export function zone(p,previous){
  let nearest=null;
  for(const r of routes){
    const edge=closest(p,r.ring,true);
    if(!nearest||edge.distance<nearest.distance)nearest=edge;
    if(edge.distance>.00001&&!inside(p,r.ring))continue;
    const a=closest(p,r.axis,false), course=p.heading+(p.speed<0?Math.PI:0);
    const along=Math.cos(course-a.angle);
    const north=r.id==='nakanose'||a.side>0;
    // A crossing must start through a side, retain its transverse direction
    // and keep making way. The tolerance is a simulation aid, not statutory.
    const dir=Math.sign(Math.sin(course-a.angle));
    const sideEntry=previous?.id===null && edge.distance<2 && !r.gates.includes(edge.index)&&edge.index!==r.shared;
    const crossing=Math.abs(along)<Math.sin(15*R) && Math.abs(p.speed)>.1 &&
      (sideEntry || (previous?.id===r.id && previous.crossing && previous.dir===dir));
    return {id:r.id,north,along,dir,crossing:!!crossing,wrong:!crossing&&(north?along<0:along>0),limit:!crossing,...edge};
  }
  return {id:null,limit:false,wrong:false,crossing:false,...nearest};
}
export function trainingResult(mode,previous,current,p,trip){
  // The small foil's west-side trip does not require entry at a fairway gate.
  // zone() still evaluates crossings, lane and speed on every physics step.
  if(trip.foilWest){
    trip.position=entranceInfo(p);
    const sign=mode==='north'?-1:1;
    const gate=uraga[sign<0?6:4];
    if(!current.id&&p.x<gate.x&&p.x>=gate.x-1750&&(p.z-gate.z)*sign>=0)return 'passed';
    return null;
  }
  // Boarded inbound exercises now begin south of the Uraga gate. The
  // separate E-line exercise still checks its original offshore crossing.
  if(trip.pilotApproach){
    trip.position=entranceInfo(p);
    if(!current.id)return trip.position.southOfGate?null:'missedGate';
    if(current.id!=='uraga'||current.index!==3)return 'missedGate';
    trip.pilotApproach=false;
  }
  if(mode==='yokosuka')return routeToYokosuka(previous,current,p,trip);
  if(mode==='outside' && current.id)return 'entered';
  // Section 25: flag an off-side passage on a through voyage. There is no
  // speed zone in this section, nor automatic failure for crossing A–B.
  const inbound=mode==='inbound',outbound=mode==='outbound'||mode==='south';
  if(inbound||outbound){
    const now=entranceInfo(p);
    const before=trip.position;
    trip.position=now;
    trip.advisory=now.section && now.east!==inbound;
    if(trip.advisory)trip.offSide=true;
    if(inbound&&!trip.entered){
      if(before.fromE>0&&now.fromE<=0)trip.crossedE=true;
      if(!current.id){
        if(!now.southOfGate)return 'missedGate';
        return null;
      }
      if(!trip.crossedE || current.id!=='uraga'||current.index!==3)return 'missedGate';
      trip.entered=true;
    }
    if(outbound){
      if(previous.id==='uraga'&&!current.id&&previous.index===3&&previous.distance<2)trip.exited=true;
      if(trip.exited){
        if(current.id||!now.southOfGate)return 'departed';
        if(before.fromE<=0&&now.fromE>0){trip.crossedE=true;return 'passed';}
        return null;
      }
    }
    mode=inbound?'north':'south';
  }
  if(!['north','south','cargo','container364','container400','encounter','escort190'].includes(mode))return null;
  const north=mode!=='south';
  // Do not score crossing the centre during a westward departure as
  // wrong-way traffic. Keep the normal north-gate completion below.
  if(north){
    if(trip.yokoExit)return routeToYokosuka(previous,current,p,trip);
    if(current.id==='uraga' || (previous?.id==='uraga'&&previous.index===5)){
      if(fromYokosukaLine(p)>=0 || trip.yokoLeaving)
        return routeToYokosuka(previous,current,p,trip);
      if(current.id==='uraga' && !current.north && previous?.north && current.dir<0)
        return 'earlyExit';
    }
  }
  if(current.id!=='uraga'){
    // The northbound fairway also connects directly to Naka-no-Se along edge 0.
    if(north&&current.id==='nakanose'&&previous?.id==='uraga'&&previous.index===0&&previous.distance<2&&current.along>0)return 'passed';
    const gate=north?6:3;
    if(previous?.id==='uraga'&&previous.index===gate&&previous.distance<2)return 'passed';
    return 'departed';
  }
  // Sternway during stopping or backing is a direction warning, not a
  // change of assigned lane. Still enforce the geographic boundaries.
  if(current.north!==north || (p.speed>.3 && current.wrong))return 'lane';
  return null;
}
