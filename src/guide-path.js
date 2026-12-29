import {unproject} from './coordinates.js';
import {voyageProjection} from './offshore.js';

const RAD=Math.PI/180, E2=.00669437999;
const cache=new WeakMap();
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f});
const whole=d=>(Math.round(d)%360+360)%360;
const miss=d=>Math.abs(d-Math.round(d));

// Ratio of the lengths of a degree of longitude and latitude on WGS84.
function ratio(lat){
  const phi=lat*RAD;
  return Math.cos(phi)*(1-E2*Math.sin(phi)**2)/(1-E2);
}

// Convert physical travel after the log and COG have been measured.
// The constant chart scale would otherwise create apparent leeway even
// with a calm sea between Florida and the Cuban harbour entrances.
export function plotTravel(plane,boat,x,z){
  const lat=plane.lat-(z+boat.z)*.5/plane.kz;
  const north=6378137*RAD*(1-E2)/(1-E2*Math.sin(lat*RAD)**2)**1.5;
  boat.x=x+(boat.x-x)*plane.kx/(north*ratio(lat));
  boat.z=z+(boat.z-z)*plane.kz/north;
}
export function courseOf(a,b){
  const p=unproject(a),q=unproject(b);
  return (Math.atan2((q.lon-p.lon)*ratio((p.lat+q.lat)/2),q.lat-p.lat)/RAD+360)%360;
}
export const referenceDegree=(a,b)=>whole(courseOf(a,b));

// Chart planes have different east and north scales. Invert the same
// mean-latitude calculation as courseOf, including on the offshore charts.
function direction(a,b,deg){
  const p=unproject(a),q=unproject(b);
  const step=unproject({x:a.x+64,z:a.z+64});
  const k=(step.lon-p.lon)*ratio((p.lat+q.lat)/2)/(p.lat-step.lat);
  const x=Math.sin(deg*RAD)/k,z=-Math.cos(deg*RAD),len=Math.hypot(x,z);
  return {x:x/len,z:z/len};
}
function fitEnd(a,b,deg){
  let end=b;
  for(let n=0;n<6;n++){
    const u=direction(a,end,deg);
    const along=(b.x-a.x)*u.x+(b.z-a.z)*u.z;
    end={x:a.x+along*u.x,z:a.z+along*u.z};
    if(miss(courseOf(a,end))<1e-7)break;
  }
  return end;
}

// If a single line cannot stay close to both control points, intersect
// adjacent whole-degree courses. Do not drag a waypoint across a channel.
function elbow(a,b,first,last){
  // A polar leg can cross several display scales. Intersect the two true
  // bearings in geographic coordinates, then map the resulting single bend.
  if(a.z< -800000){
    const p=unproject(a),q=unproject(b);
    let lat=(p.lat+q.lat)/2;
    for(let n=0;n<14;n++){
      const x=Math.sin(first*RAD)/ratio((p.lat+lat)/2),y=Math.cos(first*RAD);
      const u=Math.sin(last*RAD)/ratio((q.lat+lat)/2),v=Math.cos(last*RAD);
      const t=((q.lon-p.lon)*v-(q.lat-p.lat)*u)/(x*v-y*u);
      if(!(t>0))break;
      lat=p.lat+t*y;
      const bend=voyageProjection('syowa').local(p.lon+t*x,lat);
      if(miss(courseOf(a,bend))<1e-6&&miss(courseOf(bend,b))<1e-6&&
        Math.min(distance(a,bend),distance(bend,b))>.001&&distance(a,bend)<distance(a,b))return bend;
    }
    return null;
  }
  let p=mix(a,b,.5);
  for(let n=0;n<10;n++){
    const u=direction(a,p,first),v=direction(b,p,last+180);
    const t=((b.x-a.x)*v.z-(b.z-a.z)*v.x)/(u.x*v.z-u.z*v.x);
    p={x:a.x+t*u.x,z:a.z+t*u.z};
    if(t<=0||t>=distance(a,b)||!Number.isFinite(p.x+p.z))return null;
    if(miss(courseOf(a,p))<1e-6&&miss(courseOf(p,b))<1e-6)return p;
  }
  return null;
}
function join(out,b,limit,depth=0,flip=false){
  const a=out.at(-1),d=courseOf(a,b),len=distance(a,b);
  if(miss(d)<1e-6||len<.02){out.push(b);return;}
  const first=whole(d),last=first+Math.sign(d-Math.round(d));
  // A long outer passage may need more than one correction for latitude.
  // Prefer the nearest course first and retain the original end point.
  const pairs=[[first,last],[last,first]];
  for(const [from,to] of flip?pairs.reverse():pairs){
    const p=elbow(a,b,from,to);
    if(!p)continue;
    const cross=Math.abs((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x))/len;
    if(cross<=limit){out.push(p,b);return;}
  }
  if(depth>=12){out.push(b);return;}
  join(out,mix(a,b,.5),limit,depth+1,flip);
  join(out,b,limit,depth+1,!flip);
}
function extend(points,pivot,step){
  const out=[points[pivot]];
  const loop=distance(points[0],points.at(-1))<.001;
  for(let i=pivot+step;points[i];i+=step){
    const a=out.at(-1),b=points[i],next=points[i+step];
    const deg=referenceDegree(points[i-step],b);
    let end=fitEnd(a,b,deg);
    // Keep short bends distinct. At an open end a small lateral extension
    // can avoid a spurious one-degree dogleg just before the mark.
    const limit=next?Math.min(8,.04*distance(b,next)):loop?0:Math.min(26,.006*distance(a,b));
    // A small displacement of the previous bend can put this target closer
    // to another degree. Prefer that straight leg over a very short jog.
    if(distance(b,end)>limit){
      const direct=referenceDegree(a,b);
      if(Math.abs((direct-deg+540)%360-180)===1)end=fitEnd(a,b,direct);
    }
    if(distance(b,end)<=limit&&miss(courseOf(a,end))<1e-5)out.push(end);
    else join(out,b,Math.max(12,Math.min(95,.003*distance(a,b))));
  }
  return out;
}

// Only the reference overlay is fitted. Surveyed features, traffic, gates,
// arrival tests and all source waypoints remain in their original positions.
export function integerPath(path){
  if(!path||path.length<2)return path;
  if(cache.has(path))return cache.get(path);
  const clean=path.filter((p,i)=>!i||distance(p,path[i-1])>.001);
  if(clean.length<2)return clean;
  const reverse=clean[0].x>clean.at(-1).x||clean[0].x===clean.at(-1).x&&clean[0].z>clean.at(-1).z;
  if(reverse)clean.reverse();
  // Pin the main turn, so both reciprocal passages meet at the same bend.
  let pivot=0,best=-1;
  for(let i=1;i<clean.length-1;i++){
    const turn=Math.abs(Math.sin((courseOf(clean[i-1],clean[i])-courseOf(clean[i],clean[i+1]))*RAD/2));
    if(turn>best){pivot=i;best=turn;}
  }
  const left=extend(clean,pivot,-1),right=extend(clean,pivot,1);
  const fitted=left.reverse().concat(right.slice(1));
  if(reverse)fitted.reverse();
  cache.set(path,fitted);
  return fitted;
}
