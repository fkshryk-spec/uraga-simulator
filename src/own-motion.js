import {groundVector} from './cpa.js';
import {METRES_PER_NM} from './units.js';

// Styles shared with the two reduced renderers. World X is east, Z is south.
export const trackInk=[[104,255,202],[255,204,89],[76,227,255]];
export const vectorSeconds=180;

// Keep one ground track. The chart and the log own the history, while the
// conning overlay needs only the last two miles near the moving camera.
export function ownMotion(sim,b,emit){
  if(sim.hideOwnMotion||sim.cover||sim.atPark)return;
  const {x,z,heading}=b;
  const history=sim.trail;
  let last=b,left=2*METRES_PER_NM;
  for(let i=(history?.length??0)-1;i>=0&&left>0;i--){
    const p=history[i],dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz);
    // Normal samples are 10 m apart. Never bridge a relocation or a lock skip.
    if(!Number.isFinite(d)||d>50)break;
    if(d>0){
      const f=Math.min(left/d,1);
      emit(last.x,last.z,last.x+dx*f,last.z+dz*f,0);
      left-=d;
    }
    last=p;
  }
  const velocity=groundVector(sim);
  const range=velocity?Math.hypot(...velocity)*vectorSeconds:0;
  const reach=Math.max(170,b.spec.length*1.35,Math.min(900,range*.65));
  // Sample the wave field finely around the hull. Further out it is flat.
  function ray(ux,uz,from,to,kind){
    for(let a=from;a<to;){
      const end=a<110?Math.min(to,a+4):to;
      emit(x+a*ux,z+a*uz,x+end*ux,z+end*uz,kind);
      a=end;
    }
  }
  ray(Math.sin(heading),-Math.cos(heading),0,reach,1);
  if(!range)return;
  const u=velocity[0]*vectorSeconds/range,v=velocity[1]*vectorSeconds/range;
  // The arrow is the actual 3-minute ground displacement, including sternway.
  // Fit a whole number of dashes without shifting the tip off that position.
  const step=range/Math.max(2,Math.round(range/48));
  for(let a=range;a>0;a-=step)ray(u,v,Math.max(0,a-step*.64),a,2);
  const tip=Math.min(35,range*.085),tx=x+range*u,tz=z+range*v;
  for(const side of [-1,1])emit(tx,tz,tx-tip*(u+side*v*.48),tz-tip*(v-side*u*.48),2);
}
