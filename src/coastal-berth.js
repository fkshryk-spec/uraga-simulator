// The joystick mixer here is for coasters only. All actuator gains, quay recognition
// tolerances and fender response here are simulator estimates.
import {KNOT} from './units.js';
import {unproject} from './coordinates.js';
import {soundings} from './depth.js';
import {nearbyQuays,ikiRestriction} from './quay-edges.js';
export {nearbyQuays};
const rad=Math.PI/180,clamp=x=>Math.min(1,Math.max(-1,x));
const follow=(v,target,t,dt)=>v+(target-v)*(1-Math.exp(-dt/t));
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
    if(edge.nx!=null&&nx*edge.nx+nz*edge.nz<0)continue;
    const across=Math.abs(s*nx-c*nz),beam=Math.abs(c*nx+s*nz);
    const lateral=Math.abs(side)-(across*b.spec.length+beam*b.spec.beam)*.5;
    const beyond=ex-(beam*b.spec.length+across*b.spec.beam)*.5;
    // Project onto hull axes as well. The nearest point on a short quay
    // must lie on the ship, not on a distant extension of its side.
    const rx=(x+u)/2-b.x,rz=(z+v)/2-b.z;
    const fore=Math.abs(rx*s-rz*c)-(b.spec.length+Math.abs(dx*s-dz*c))*.5;
    const sideGap=Math.abs(rx*c+rz*s)-(b.spec.beam+Math.abs(dx*c+dz*s))*.5;
    const gap=Math.max(lateral,beyond,fore,sideGap,0);
    if(gap>185||best&&gap>=best.gap)continue;
    best={gap,nx,nz,edge,along,len,side:c*nx+s*nz<0?1:-1,
      end:s*nx-c*nz<0?'bow':'stern',parallel:across<.43&&ex<1,across};
  }
  return best;
}

export function landingAt(sim){
  const b=sim.own;
  return nearestFace(b,nearbyQuays(sim,Math.max(300,b.spec.length+200)));
}
export function berthAt(sim){
  return sim.own.spec.coastal499?landingAt(sim):null;
}
export function releaseLines(sim){
  if(!sim.mooring)return;
  if(sim.mooring.edge.key===(sim.west?.route?.chart?.viaAshibe?'ashibe':'gonoura'))sim.west?.departGonoura?.(sim);
  sim.mooring=null;sim.castOff=true;sim.tieSince=null;
}
export function updateLines(sim){
  const b=sim.own,f=sim.berthFace,h=sim.berthing;
  sim.noLanding=ikiRestriction(sim);
  if(!f||f.gap>6)sim.castOff=false;
  const stopped=f&&f.gap<=3.8&&f.parallel&&f.across<.14&&
    Math.min(f.along,f.len-f.along)>=b.spec.length*.4&&
    !sim.noLanding&&!sim.castOff&&!sim.anchor&&
    !b.docking?.powered&&Math.abs(b.docking?.sway??b.harbourSway??0)<.10&&
    !b.throttle&&!h?.x&&!h?.twist&&!(h?.warningUntil>sim.time)&&
    Math.abs(b.speed)<.3*KNOT&&Math.abs(h?.sway||0)<.10&&sim.groundSpeed<.35*KNOT;
  if(!stopped){sim.tieSince=null;return;}
  sim.tieSince??=sim.time;
  if(sim.time-sim.tieSince<1.5)return;
  const offset=sim.level?.offset??0;
  sim.mooring={edge:f.edge,side:f.side,work:{start:sim.time,offset,
    pose:{x:b.x,z:b.z,h:b.heading,speed:Math.max(0,b.speed),travel:Math.max(0,Math.min(2.7,f.gap-.94))},
    drop:Math.max(1.12,.057*b.spec.length)-(f.edge.height??3)-.42+offset}};
  if(sim.tugs){
    sim.tugs.sway=sim.tugs.moment=sim.tugs.sideForce=sim.tugs.axial=0;
    for(const tug of sim.tugs.boats){
      tug.mode='stop';tug.force=tug.tension=tug.delay=0;tug.checkBow=false;
    }
  }
  b.speed=b.harbourSway=b.yawRate=b.thrust=b.rudder=b.helm=0;
  b.counter=b.steady=null;b.routeSpeed=false;
  if(h)h.sway=h.turn=0;
}
export function cargoStatus(sim){
  if(sim.own.spec.appearance!=='cargoFerry121')return '';
  if(sim.noLanding)return sim.noLanding;
  const face=sim.berthFace;
  if(!face||face.gap>100)return '';
  if(!face.parallel)return face.end;
  if(face.side<0)return 'port';
  return sim.mooring?.side===1?'ready':'pending';
}

// Close to the Oshima-maru study's exp(-0.3 V), using V in knots.
// Only the 499 GT berth controls retain their 4 kt interlock.
const jetSpeed=speed=>2**(-Math.abs(speed/KNOT)/2.25);
export const effect=speed=>Math.abs(speed)<4*KNOT?jetSpeed(speed):0;
export function thrusterGains(speed,depth,draft){
  const ratio=Number.isFinite(depth)&&depth>=0&&Number.isFinite(draft)&&draft>0?depth/draft:null;
  // Interpolate in draft/depth between H/d = 6 and 1.2. Missing depth
  // cannot justify a shallow-water penalty.
  const shoal=ratio==null?0:Math.max(0,Math.min(1,1.5/Math.max(1.2,ratio)-.25));
  const factor=jetSpeed(speed);
  return {depthRatio:ratio,gain:factor*(1-.3*shoal),yawGain:factor*(1-.5*shoal)};
}
export function localThrusters(b,sim){
  const draft=sim?.draft??b.spec.draft;
  const now=sim?.epoch+1000*sim?.time;
  const water=Number.isFinite(now)&&sim.mode!=='irago'?soundings(unproject(b),now,draft):null;
  const depth=sim?.mode==='ondoKure'&&!water?.ondo?null:water?.depth;
  return thrusterGains(b.speed,depth,draft);
}
// Only a fore/aft stick command owns the engine. A telegraph order during
// creep must survive both the next integration step and pointer release.
function checkTelegraph(b,h){
  if(h.assisted&&b.throttle!==h.creepOrder){
    h.y=0;h.assisted=h.braking=false;
  }
}
export function demand(sim,x=0,y=0,yaw=0){
  const b=sim.own;
  if(!b.spec.coastal499)return;
  const state=sim.berthing??={};
  checkTelegraph(b,state);
  const active=!sim.anchor&&!sim.ended&&effect(b.speed)>0&&berthAt(sim);
  state.x=active?clamp(x):0;
  state.y=active&&b.spec.joystick?clamp(y):0;
  state.twist=active&&b.spec.joystick?clamp(yaw):0;
  if(state.x||state.y||state.twist){
    releaseLines(sim);
    // Disengage heading hold but let an active MID counter-rudder finish.
    b.steady=null;
  }
  if(state.y){
    b.routeSpeed=false;
    b.throttle=state.creepOrder=state.y*(state.y<0?1.1/b.spec.reverseKnots:1.5/b.spec.maxKnots);
    state.braking=false;
    state.assisted=true;
  }else if(state.assisted){
    b.throttle=0;
    state.braking=true;
    state.assisted=false;
  }
}

export function lowSpeedStep(sim,dt){
  const b=sim.own,h=sim.berthing;
  if(!h)return;
  checkTelegraph(b,h);
  const {gain,yawGain}=effect(b.speed)?localThrusters(b,sim):{gain:0,yawGain:0};
  if(!gain||sim.anchor||!berthAt(sim)){
    demand(sim);
  }
  // The twin-rudder mixer can balance the bow jet to crab without yaw,
  // or oppose the jet to pivot. A bow jet alone also turns the bow.
  const pair=b.spec.joystick;
  h.sway=follow(h.sway??0,h.x*gain*(pair?.41:.18),1.85,dt);
  h.turn=follow(h.turn??0,(pair?h.twist*.95:h.x*.58)*yawGain*rad,1.55,dt);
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
  h.x=h.y=h.twist=h.sway=h.turn=0;
  demand(sim);
  b.heading=heading;
  b.x=x+face.nx*.28;b.z=z+face.nz*.28;
  if(sim.coast.ground(b)){b.x=x;b.z=z;}
  b.throttle=b.speed=b.harbourSway=b.yawRate=b.thrust=0;
  b.steady=null;b.routeSpeed=false;
  return true;
}

export function berthStatus(sim){
  const h=sim.berthing;
  if(h?.warningUntil>sim.time)return 'hard';
  if(h?.contactUntil>sim.time)return 'touch';
  if(sim.berthFace?.parallel&&sim.berthFace.gap<4&&sim.groundSpeed<.3*KNOT&&Math.abs(sim.own.speed)<.4*KNOT)return 'rest';
  return 'close';
}
