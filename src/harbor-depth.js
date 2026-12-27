import coast from '../data/coast.json' with {type:'json'};
import plan from '../data/harbor-depth.json' with {type:'json'};
import tokyoPlan from '../data/tokyo-port-depth.json' with {type:'json'};
import {project} from './coordinates.js';

// The basin outline describes game coverage only. Coastline islands, piers
// and walls still obstruct hulls. A 10 m interval is not survey accuracy.
function makePort(plan){
const harborPaths=plan.lanes.map(l=>({...l,depth:l.depth+(plan.datumShift??0),points:l.points.map(p=>project(...p))}));
const basins=plan.basins.map(b=>({...b,ring:b.ring.map(p=>project(...p))}));
const step=plan.cellMeters;
const all=harborPaths.flatMap(l=>l.points).concat(basins.flatMap(b=>b.ring));
const pad=Math.max(220,...harborPaths.map(p=>p.width/2+65));
const edge=(axis,sign)=>Math.floor((Math.min(...all.map(p=>sign*p[axis]))-pad)/step)*step*sign;
const left=edge('x',1),top=edge('z',1),right=edge('x',-1),bottom=edge('z',-1);
const cols=(right-left)/step+1,rows=(bottom-top)/step+1;
const portBox={left,right,top,bottom,step,cols,rows};
let grid;
function raster(){
  const model=new Float32Array(cols*rows);
  for(const {ring,depth} of basins){
    for(let j=0;j<rows;j++){
      const z=top+j*step,cuts=[];
      let a=ring.at(-1);
      for(const b of ring){
        if((a.z>z)!==(b.z>z))cuts.push(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z));
        a=b;
      }
      cuts.sort((a,b)=>a-b);
      for(let n=1;n<cuts.length;n+=2){
        const end=Math.ceil((cuts[n]-left)/step);
        for(let i=Math.ceil((cuts[n-1]-left)/step);i<end;i++){
          const k=j*cols+i;
          model[k]=Math.max(model[k],depth);
        }
      }
    }
  }
  for(const {points,width,depth} of harborPaths){
    const r=width/2;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
      const len=Math.hypot(dx,dz),start=i===1?-42/len:0,end=i===points.length-1?1+42/len:1;
      const imin=Math.floor((Math.min(a.x,b.x)-r-42-left)/step),imax=Math.ceil((Math.max(a.x,b.x)+r+42-left)/step);
      const jmin=Math.floor((Math.min(a.z,b.z)-r-42-top)/step),jmax=Math.ceil((Math.max(a.z,b.z)+r+42-top)/step);
      for(let j=jmin;j<=jmax;j++)for(let k=imin;k<=imax;k++){
        const u=left+k*step-a.x,v=top+j*step-a.z;
        const f=Math.max(start,Math.min(end,(u*dx+v*dz)/(dx*dx+dz*dz)));
        const dist=Math.hypot(u-f*dx,v-f*dz);
        if(dist>=r)continue;
        const n=j*cols+k;
        model[n]=Math.max(model[n],depth);
      }
    }
  }
  const cuts=Array.from({length:rows},()=>[]);
  for(const ring of coast.polygons){
    let [x,y]=ring.at(-1);
    for(const [xx,yy] of ring){
      const lo=Math.max(0,Math.ceil((Math.min(y,yy)-top)/step));
      const hi=Math.min(rows,Math.ceil((Math.max(y,yy)-top)/step));
      for(let j=lo;j<hi;j++)cuts[j].push(x+(xx-x)*(top+j*step-y)/(yy-y));
      x=xx;y=yy;
    }
  }
  for(let j=0;j<rows;j++){
    const c=cuts[j].sort((a,b)=>a-b);
    for(let k=1;k<c.length;k+=2){
      const from=Math.max(0,Math.ceil((c[k-1]-left)/step)),end=Math.min(cols,Math.ceil((c[k]-left)/step));
      if(from<end)model.fill(0,j*cols+from,j*cols+end);
    }
  }
  return model;
}
function read({lon,lat}){
  const {x,z}=project(lon,lat);
  if(x<left||x>=right||z<top||z>=bottom)return null;
  grid??=raster();
  const i=(x-left)/step,j=(z-top)/step,a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b;
  const k=b*cols+a;
  // Missing cells at dry edges must not be interpolated as zero depth.
  const a0=grid[k],a1=grid[k+1],b0=grid[k+cols],b1=grid[k+cols+1];
  const weight=((a0>0)*(1-u)+(a1>0)*u)*(1-v)+((b0>0)*(1-u)+(b1>0)*u)*v;
  return weight?((a0*(1-u)+a1*u)*(1-v)+(b0*(1-u)+b1*u)*v)/weight:null;
}
return {harborPaths,portBox,read};
}
// Keep separate harbour grids. A single ten-metre raster spanning Tokyo Bay
// would waste memory, including a large area of unrelated open water.
const yokosuka=makePort(plan),tokyo=makePort(tokyoPlan);
export const {harborPaths,portBox}=yokosuka;
export const portBoxes=[portBox,tokyo.portBox];
export function dredgedDepth(p){
  if(p.lon>139.63&&p.lon<139.72&&p.lat>35.285&&p.lat<35.32)return yokosuka.read(p);
  if(p.lon>139.75&&p.lon<139.81&&p.lat>35.57&&p.lat<35.65)return tokyo.read(p);
  return null;
}
