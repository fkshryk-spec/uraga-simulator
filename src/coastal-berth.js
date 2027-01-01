// The joystick mixer here is for coasters only. All actuator gains, quay recognition
// tolerances and fender response here are simulator estimates.
import {KNOT} from './units.js';
import {unproject} from './coordinates.js';
import {soundings} from './depth.js';
import {nearbyQuays,ikiRestriction} from './quay-edges.js';
import {isUlcv} from './ulcv.js';
import {fenderLift} from './fender-contact.js';
import {hostFaces} from './alongside.js';
import {ferryCpp} from './ferry-cpp.js';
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
  const quays=nearbyQuays(sim,Math.max(300,b.spec.length+200));
  const faces=hostFaces(sim,quays);
  return nearestFace(b,faces.length?[...faces,...quays]:quays);
}
export function berthAt(sim){
  return sim.own.spec.coastal499?landingAt(sim):null;
}
export function releaseLines(sim,linesClear=false){
  const work=sim.mooring?.work;
  if(work?.manual)return;
  // Before the first spring is fast the approach can still be aborted.
  if(!linesClear&&work?.pilotSecured&&work.release==null)return;
  if(!linesClear&&(work?.single||work?.guardTugs&&!sim.anchor&&sim.time-work.start>=5))return;
  if(!sim.mooring)return;
  if(sim.mooring.edge.key===(sim.west?.route?.chart?.viaAshibe?'ashibe':'gonoura'))sim.west?.departGonoura?.(sim);
  sim.mooring=null;sim.castOff=true;sim.tieSince=null;
}
// Share the existing cast-off inhibit: it clears naturally as the ship
// leaves the quay. A tap cannot release a fast spring, a pilot's lines,
// an active service or another player's raft.
export function canAdjustAlongside(sim){
  const f=sim.berthFace,w=sim.mooring?.work;
  if(sim.ended||sim.anchor||sim.automatic||sim.departure||sim.noLanding||
     sim.ghostRaft||w?.service!=null||!f||f.edge.raftId!=null||f.gap>6)return false;
  if(sim.mooring)return !!w&&!w.manual&&!w.single&&!w.pilotSecured&&w.release==null&&
    sim.mooring.edge.raftId==null&&sim.time-w.start<5;
  return !!sim.castOff||f.parallel&&Math.abs(sim.own.speed)<2*KNOT;
}
export function adjustAlongside(sim){
  if(!canAdjustAlongside(sim))return false;
  if(sim.mooring)releaseLines(sim);
  else sim.castOff=!sim.castOff;
  sim.tieSince=null;
  return true;
}
export function updateLines(sim){
  const b=sim.own,f=sim.berthFace,h=sim.berthing;
  if(sim.tieKey!==f?.edge.key){sim.tieSince=null;sim.tieKey=f?.edge.key;}
  sim.noLanding=sim.west?.route?.nagoya?.key==='R2'&&f?.edge.key==='nagoya-R2'?'work':ikiRestriction(sim);
  if(!f||f.gap>6)sim.castOff=false;
  if(isUlcv(b)&&(!sim.ulcv?.assisted||sim.ulcv.blocked)){sim.tieSince=null;return;}
  // Keep auto take-up for an intentional, steady push with both jets.
  // A single jet, unequal or reversed orders, release, or loss of contact
  // disarms it. Neutral still requests the usual immediate settling check.
  const d=b.docking,o=d?.order;
  const pressing=ferryCpp(b.spec)&&f?.parallel&&!sim.castOff&&!sim.noLanding&&
    h?.contactUntil>sim.time+2.75&&o?.bow*f.side>0&&o.bow===o.stern&&
    !o.main&&!o.port&&!o.starboard&&sim.groundSpeed<.1*KNOT;
  if(pressing)h.pushStart??=sim.time;
  else if(h?.pushStart!=null)delete h.pushStart;
  const stopped=f&&f.gap<=3.8&&f.parallel&&f.across<.14&&
    Math.min(f.along,f.len-f.along)>=b.spec.length*.4&&
    !sim.noLanding&&!sim.castOff&&!sim.anchor&&
    (!d?.powered||pressing&&sim.time-h.pushStart>=10)&&Math.abs(d?.sway??b.harbourSway??0)<.10&&
    !b.throttle&&!h?.x&&!h?.twist&&!(h?.warningUntil>sim.time)&&
    Math.abs(b.speed)<.3*KNOT&&Math.abs(h?.sway||0)<.10&&sim.groundSpeed<.35*KNOT;
  if(!stopped||f.gap<1&&fenderLift(b,f)>.001){sim.tieSince=null;return;}
  sim.tieSince??=sim.time;
  if(sim.time-sim.tieSince<1.5)return;
  const offset=sim.level?.offset??0;
  sim.mooring={edge:f.edge,side:f.side,work:{start:sim.time,offset,
    pose:{x:b.x,z:b.z,h:b.heading,speed:Math.max(0,b.speed),travel:Math.max(0,Math.min(2.7,f.gap-.94))},
    drop:Math.max(1.12,.057*b.spec.length)-(f.edge.height??3)-.42+offset}};
  if(!f.edge.raftId&&b.spec.length>=165&&['passenger','cargo','container','tanker'].includes(b.spec.model)&&!b.spec.military&&!b.spec.naval&&!['historic132','kurofune','icebreaker'].includes(b.spec.appearance))sim.mooring.work.guardTugs=true;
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
  if((sim.mooring??sim.berthFace)?.edge.raftId!=null)return '';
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
  const active=!sim.anchor&&!sim.ended&&effect(b.speed)>0&&(berthAt(sim)||sim.ghostRaft?.phase==='approach');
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
  if(!gain||sim.anchor||!berthAt(sim)&&sim.ghostRaft?.phase!=='approach'){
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
  if(h.braking&&(b.throttle||!gain||!sim.berthFace&&!sim.ghostRaft||Math.abs(b.speed)<.002))h.braking=false;
  if(pair&&(h.assisted||h.braking)){
    // The vectoring mixer works independently of the main shaft lag.
    const v=follow(b.speed,h.y*(h.y<0?1.1:1.5)*KNOT,4.5,dt);
    b.x+=Math.sin(b.heading)*(v-b.speed)*dt;
    b.z-=Math.cos(b.heading)*(v-b.speed)*dt;
    b.speed=v;
    b.thrust=b.throttle*Math.abs(b.throttle);
  }
}

// Only a hard hit asks the caller to reset the entire docking panel.
// Otherwise let a live propeller keep driving along the face. Reduce
// inward jet demand on contact, allowing the crew to take up the lines.
function settleAgainstPad(b,h,side,closing){
  const rebound=-side*Math.min(.035,closing*.095);
  if(h.x*side>0)h.x=0;
  if(h.sway*side>0)h.sway=rebound;
  if(b.harbourSway*side>0)b.harbourSway=rebound;
  const d=b.docking;
  if(!d)return;
  if(d.sway*side>0)d.sway=rebound;
  // Stop penetration, not the active thrusters. Otherwise a gentle
  // fender touch cancels only the shoreward command and arms auto lines.
  if(!ferryCpp(b.spec))for(const key of ['bow','stern']){
    if(d.order[key]*side>0)d.order[key]=0;
    if(d.jet[key]*side>0)d.jet[key]=d.actual[key]=0;
  }
  // A pod aimed athwartships serves as a stern jet. Only unload that
  // direction, never a shaft with a longitudinal order.
  for(const key of ['port','starboard','pod']){
    const angle=d.order[key==='pod'?'podAngle':key+'PodAngle'];
    if(Math.abs(angle)===90&&d.order[key]*angle*side<0)d.order[key]=0;
  }
  d.powered=!!(d.order.bow||d.order.stern||d.order.main||d.order.pod||d.order.port||d.order.starboard);
}

// At a berth only. A pad pushes normal to the quay, without displacing
// the ship along it. Never pull a ship through land to reach the pad.
export function fender(sim,x,z,heading,dt){
  const b=sim.own,face=sim.berthFace;
  if(!face||face.gap>2)return;
  const lift=face.parallel?fenderLift(b,face):0;
  if(!lift&&!sim.coast.ground(b))return;
  const rotation=Math.abs(Math.atan2(Math.sin(heading-b.heading),Math.cos(heading-b.heading)));
  const closing=Math.max(0,((x-b.x)*face.nx+(z-b.z)*face.nz)/dt)+rotation*b.spec.length/(2*dt);
  const hard=closing>1.4*KNOT;
  const h=sim.berthing??={x:0,y:0,twist:0};
  h.warningUntil=hard?sim.time+7:h.warningUntil;
  h.contactUntil=sim.time+3;
  if(lift){
    // Correct this tick's penetration. For a save made inside a pad
    // ease the previous overlap out at 8 cm/s instead of snapping.
    const push=Math.min(lift+.00001,(closing+.08)*dt);
    b.x+=face.nx*push;b.z+=face.nz*push;
  }
  if(!lift||sim.coast.ground(b)){
    b.heading=heading;b.x=x;b.z=z;
  }
  if(!hard){
    settleAgainstPad(b,h,face.side,closing);
    return false;
  }
  h.x=h.y=h.twist=h.sway=h.turn=0;
  demand(sim);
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
