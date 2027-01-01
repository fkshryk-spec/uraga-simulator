// A local dead-reckoning model for through traffic. Never place a contact
// directly on a guide line. Its reported position and COG are the initial state.
import {centre, entrance, entranceInfo, routes} from './zones.js';
import {KNOT} from './dynamics.js';
import {helmStep,limitedOrder} from './contact-helm.js';
import {steerVoyage} from './voyage.js';

const northAxis=[entrance[0], ...centre];
const southAxis=[...northAxis].reverse();
const nakAxis=routes.find(r=>r.id==='nakanose').axis;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function legs(points){
  return points.slice(1).map((b,i)=>{
    const a=points[i], dx=b.x-a.x,dz=b.z-a.z, length=Math.hypot(dx,dz);
    return {a,length,x:dx/length,z:dz/length};
  });
}
const along=(p,l)=>(p.x-l.a.x)*l.x+(p.z-l.a.z)*l.z;
const across=(p,l)=>(p.z-l.a.z)*l.x-(p.x-l.a.x)*l.z;
function nearest(p,path){
  let best=Infinity,index=0;
  for(const [i,l] of path.entries()){
    const d=clamp(along(p,l),0,l.length);
    const dd=(p.x-l.a.x-d*l.x)**2+(p.z-l.a.z-d*l.z)**2;
    if(dd<best){best=dd;index=i;}
  }
  return index;
}

// Intersect the parallel offsets of adjacent legs at every turning point.
function offsetAxis(points,axis,offset){
  return points.map((p,i)=>{
    const a=axis[i-1]??axis[i], b=axis[i]??a;
    const k=offset/(1+a.x*b.x+a.z*b.z);
    return {x:p.x-k*(a.z+b.z),z:p.z+k*(a.x+b.x)};
  });
}

export function updateTrack(t,previous){
  const z=t.zone;
  const old=t.track;
  if(!z.id){
    // After a southbound passage follow the west side of A–B up to E.
    if(old && !old.north && entranceInfo(t).section && (old.route==='approach'||previous?.index===3)){
      old.route='approach';
    }else t.track=null;
    return;
  }
  if(old?.route===z.id)return;
  t.track=null;
  if(z.crossing || z.wrong)return;
  // Do not divert ships that were heading across the side of the route.
  if(previous && (z.id==='uraga' ? z.index!==(z.north?3:6) : z.index!==2))return;
  const isNakanose=z.id==='nakanose';
  const points=isNakanose?nakAxis:z.north?northAxis:southAxis;
  const axis=legs(points), offset=across(t,axis[nearest(t,axis)]);
  // A fix taken at the bend may still have the incoming COG while the
  // closest leg has already changed. Check the actual adjacent tangent.
  if(Math.abs(z.along)<Math.cos(Math.PI/6) && !axis.some(l=>
    Math.hypot(t.x-l.a.x-l.x*l.length,t.z-l.a.z-l.z*l.length)<850 &&
    Math.sin(t.heading)*l.x-Math.cos(t.heading)*l.z>Math.cos(Math.PI/18)))return;
  const path=legs(offsetAxis(points,axis,isNakanose?clamp(offset,-220,220):clamp(offset,165,590)));
  t.track={route:z.id,north:z.north,path,i:nearest(t,path),
    look:clamp(t.spec.length*2.4,290,650), radius:Math.max(180,2.2*t.spec.length)};
}

export function initTrafficTrack(t){
  if(!['cargo','tanker','passenger'].includes(t.spec.model) || t.spec.length<50 || t.speed<2*KNOT)return;
  t.throughCandidate=true;
  updateTrack(t);
}

// Pure pursuit, bounded by the turning radius. On a straight reach keep
// the initial COG until the bend comes within sight or lateral drift builds.
export function advanceCourse(t,travel){
  const g=t.track,initial=t.heading;
  let tracking=false;
  if(t.giveWayHeading!=null&&(t.track||t.voyage)){
    t.heading+=limitedOrder(t,t.giveWayHeading,travel);
  }else if(steerVoyage(t,travel)){
    tracking=true;
  }else if(!g){
    t.baseHeading??=t.heading;
    if(t.giveWayHeading==null && t.heading===t.baseHeading&&!t.curvature)return;
    t.heading+=limitedOrder(t,t.giveWayHeading??t.baseHeading,travel);
  }else{
    const {path,look,radius}=g;
    let l=path[g.i];
    while(g.i+1<path.length && along(t,l)>=l.length)l=path[++g.i];
    let target=along(t,l)+look;
    const next=path[g.i+1];
    const bend=next && target>=l.length && l.x*next.x+l.z*next.z<Math.cos(Math.PI/180);
    if(!t.curvature && !g.steering && !bend && Math.abs(across(t,l))<80 &&
       Math.abs(Math.sin(t.heading)*l.z+Math.cos(t.heading)*l.x)<.14)return;
    g.steering=true;
    let j=g.i;
    while(target>l.length && j+1<path.length){target-=l.length;l=path[++j];}
    const dx=l.a.x+target*l.x-t.x, dz=l.a.z+target*l.z-t.z;
    const curvature=2*(Math.cos(t.heading)*dx+Math.sin(t.heading)*dz)/Math.max(1,dx*dx+dz*dz);
    if(dx*Math.sin(initial)-dz*Math.cos(initial)>0)t.heading+=travel*clamp(curvature,-1/radius,1/radius);
    tracking=true;
  }
  const delta=t.heading-initial;
  t.heading=initial;
  helmStep(t,travel,delta);
  if(tracking)t.baseHeading=t.heading;
  t.dx=Math.sin(t.heading)*t.speed;
  t.dz=-Math.cos(t.heading)*t.speed;
}
