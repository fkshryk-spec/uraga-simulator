import {METRES_PER_YARD} from './units.js';
// Fictional examples in Etajima Bay, generated independently on the game
// coastline. No concession locations or individual raft data. See ETAJIMA.md.
import {project} from './coordinates.js';

export const oysterAreas=[
  [132.438,34.2457,240,116,12],
  [132.4435,34.2317,360,178,-18],
  [132.4503,34.2423,380,142,-9],
  [132.4552,34.2301,290,142,-10],
  [132.4631,34.2425,360,156,22],
  [132.4749,34.2358,344,174,46],
  [132.4675,34.2230,302,150,70],
  [132.4772,34.2260,336,126,84]
].map(([lon,lat,w,h,deg],i)=>{
  const {x,z}=project(lon,lat),angle=deg*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({
    x:x+(a*w*c-b*h*s)/2,z:z+(a*w*s+b*h*c)/2
  }));
  return {id:i+1,name:'かき筏（推定）',estimated:true,ring};
});

// Game-only wake warning. No local speed restriction is implied.
const warningRange=500*METRES_PER_YARD;
const range=2000;
const bounds=oysterAreas.map(({ring})=>{
  const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
  return [Math.min(...xs)-range,Math.max(...xs)+range,Math.min(...zs)-range,Math.max(...zs)+range];
});
export function oysterStatus({x,z}){
  let best=range*range,closest=null;
  for(let k=0;k<bounds.length;k++){
    const [left,right,top,bottom]=bounds[k];
    if(x<left||x>right||z<top||z>bottom)continue;
    const {ring,name}=oysterAreas[k];
    let inside=false,d2=Infinity;
    for(let j=ring.length-1,i=0;i<ring.length;j=i++){
      const a=ring[j], b=ring[i];
      const dx=b.x-a.x,dz=b.z-a.z;
      if((a.z>z)!==(b.z>z)&&x<a.x+(z-a.z)*dx/dz)inside=!inside;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
      d2=Math.min(d2,(x-a.x-t*dx)**2+(z-a.z-t*dz)**2);
    }
    if(inside||d2<1e-10)return {name,distance:0,inside:true,warning:true};
    if(d2<=best){best=d2; closest=name;}
  }
  if(closest===null)return null;
  const distance=Math.sqrt(best);
  return {name:closest,distance,inside:false,warning:distance<=warningRange+1e-6};
}
