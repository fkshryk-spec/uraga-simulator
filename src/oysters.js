// Static locations of mapped aquaculture concessions, not individual floats.
import data from '../data/oysters.json' with {type:'json'};
import {project} from './coordinates.js';

export const oysterAreas=data.areas.map(({id,sheet,points})=>({
  id,sheet,name:'かき筏 No.'+id,ring:points.map(p=>project(...p))
}));

// These ranges are for the training HUD, independent of any statutory limits.
const warningRange=300*.9144;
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
