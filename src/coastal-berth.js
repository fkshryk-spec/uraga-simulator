// Domestic 499 GT coasters only. All actuator gains, quay recognition
// tolerances and fender response here are simulator estimates.
import {KNOT} from './units.js';
import {project,unproject} from './coordinates.js';
import {kimitsuBasin} from './kisarazu.js';
import places from '../data/places.json' with {type:'json'};

const rad=Math.PI/180,clamp=x=>Math.min(1,Math.max(-1,x));
const follow=(v,target,t,dt)=>v+(target-v)*(1-Math.exp(-dt/t));
const portNames=/港|ふ頭|埠頭|桟橋|岸壁|船着場/;
const ports=places.filter(p=>portNames.test(p.ja)).map(p=>project(p.lon,p.lat));
const portsFor=new WeakMap();
const edgeCache=new WeakMap();
function portVicinity(sim){
  if(kimitsuBasin(unproject(sim.own)))return true;
  const chart=sim.west?.route?.chart;
  if(!portsFor.has(sim)){
    const points=[...ports];
    for(const p of chart?.ports??[])if(portNames.test(p.name)&&Number.isFinite(p.lon)&&Number.isFinite(p.lat))points.push(project(p.lon,p.lat));
    for(const [p] of chart?.wharfEdges??[])points.push(project(...p));
    portsFor.set(sim,points);
  }
  return portsFor.get(sim).some(p=>Math.hypot(p.x-sim.own.x,p.z-sim.own.z)<4000);
}

// Distance to the closest sufficiently straight section of the local
// shoreline in a port. Distances are to the oriented hull, not the GPS fix.
export function nearestFace(b,segments){
  let best=null;
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  for(const edge of segments){
    const {x,z,u,v}=edge,dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(len<30)continue;
    const along=((b.x-x)*dx+(b.z-z)*dz)/len;
    const ex=Math.max(0,-along,along-len);
    const side=((b.x-x)*dz-(b.z-z)*dx)/len;
    const sign=side<0?-1:1,nx=dz/len*sign,nz=-dx/len*sign;
    const across=Math.abs(s*nx-c*nz),beam=Math.abs(c*nx+s*nz);
    const lateral=Math.abs(side)-(across*b.spec.length+beam*b.spec.beam)*.5;
    const beyond=ex-(beam*b.spec.length+across*b.spec.beam)*.5;
    const gap=Math.max(lateral,beyond,0);
    if(gap>185||best&&gap>=best.gap)continue;
    best={gap,nx,nz,parallel:across<.43&&ex<1};
  }
  return best;
}

export function berthAt(sim){
  const b=sim.own;
  if(!b.spec.coastal499||!sim.coast.nearbyEdges)return null;
  let dock=edgeCache.get(sim);
  if(!dock||sim.time>=dock.expires||Math.hypot(dock.x-b.x,dock.z-b.z)>35){
    const edges=portVicinity(sim)?sim.coast.nearbyEdges(b,250):[];
    // Refresh the subset rather than walking every polygon on every tick.
    dock={x:b.x,z:b.z,expires:sim.time+2,edges};
    edgeCache.set(sim,dock);
  }
  return nearestFace(b,dock.edges);
}

export const effect=speed=>Math.max(0,1-(Math.abs(speed)/(4*KNOT))**2);
export function demand(sim,x=0,y=0,yaw=0){
  const b=sim.own;
  if(!b.spec.coastal499)return;
  const state=sim.berthing??={};
  const active=!sim.anchor&&!sim.ended&&effect(b.speed)>0&&berthAt(sim);
  state.x=active?clamp(x):0;
  state.y=active&&b.spec.joystick?clamp(y):0;
  state.twist=active&&b.spec.joystick?clamp(yaw):0;
  if(state.x||state.y||state.twist){
    b.counter=b.steady=null;
    if(b.spec.joystick){
      b.routeSpeed=false;
      b.helm=b.rudder=0;
      b.throttle=state.y*(state.y<0?1.1/b.spec.reverseKnots:1.5/b.spec.maxKnots);
      state.braking=false;
      state.assisted=true;
    }
  }else if(state.assisted){
    b.throttle=0;
    state.braking=true;
    state.assisted=false;
  }
}

export function lowSpeedStep(sim,dt){
  const b=sim.own,h=sim.berthing;
  if(!h)return;
  const gain=effect(b.speed);
  if(!gain||sim.anchor||!berthAt(sim)){
    demand(sim);
  }
  // The twin-rudder mixer can balance the bow jet to crab without yaw,
  // or oppose the jet to pivot. A bow jet alone also turns the bow.
  const pair=b.spec.joystick;
  h.sway=follow(h.sway??0,h.x*gain*(pair?.41:.18),1.85,dt);
  h.turn=follow(h.turn??0,(pair?h.twist*.95:h.x*.58)*gain*rad,1.55,dt);
  b.heading+=h.turn*dt;
  b.x+=Math.cos(b.heading)*h.sway*dt;
  b.z+=Math.sin(b.heading)*h.sway*dt;
  if(h.braking&&(b.throttle||!gain||!sim.berthFace||Math.abs(b.speed)<.002))h.braking=false;
  if(pair&&(h.assisted||h.braking)){
    // The vectoring mixer works independently of the main shaft lag.
    const v=follow(b.speed,h.y*(h.y<0?1.1:1.5)*KNOT,4.5,dt);
    b.x+=Math.sin(b.heading)*(v-b.speed)*dt;
    b.z-=Math.cos(b.heading)*(v-b.speed)*dt;
    b.speed=v;
    b.thrust=b.throttle*Math.abs(b.throttle);
  }
}

// At a berth only: cancel penetration at the last wet pose. Do not make
// rocks, shoals or other vessels passable. Leave the helm available.
export function fender(sim,x,z,heading,dt){
  const b=sim.own,face=sim.berthFace;
  if(!face||face.gap>2||!sim.coast.ground(b))return;
  const closing=Math.max(0,((x-b.x)*face.nx+(z-b.z)*face.nz)/dt)+Math.abs(heading-b.heading)*b.spec.length/(2*dt);
  const hard=closing>1.4*KNOT;
  const h=sim.berthing??={};
  h.warningUntil=hard?sim.time+7:h.warningUntil;
  h.contactUntil=sim.time+3;
  h.sway=h.turn=0;
  demand(sim);
  b.heading=heading;
  b.x=x+face.nx*.28;b.z=z+face.nz*.28;
  if(sim.coast.ground(b)){b.x=x;b.z=z;}
  b.throttle=b.speed=b.yawRate=b.thrust=0;
  b.steady=null;b.routeSpeed=false;
}

export function berthStatus(sim){
  const h=sim.berthing;
  if(h?.warningUntil>sim.time)return 'hard';
  if(h?.contactUntil>sim.time)return 'touch';
  if(sim.berthFace?.parallel&&sim.berthFace.gap<4&&sim.groundSpeed<.3*KNOT&&Math.abs(sim.own.speed)<.4*KNOT)return 'rest';
  return 'close';
}
