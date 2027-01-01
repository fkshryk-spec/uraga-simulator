// Display-only relative coordinates. The thresholds and choreography are fictional.
// They are not aircraft limits, approach instructions or an airspace database.
import {KNOT} from './units.js';
import {regions} from './world.js';
import {availableSpace} from './limits.js';
export const decks={
  escort:[.32,5.58,60.72],escort133:[0,5.35,51.24],escort161:[.32,5.80,65.48],
  escort197:[-5.905,14.50,68.315],escort248:[-4.68,14.50,92],escort190:[0,8.60,78.4],
  // Derived from scripts/guard_large.py afterdeck(), deck-air.js and the
  // game LHA mesh. These are scene coordinates, not landing spot data.
  jplh150:[0,6.21,56.87],jplh140:[0,6.31,53.62],
  usCarrier:[-22,20.015,85],carrier337:[-22,20.015,85],lha257:[-7.5,20,90]
};
export const americanDeck=key=>key==='usCarrier'||key==='carrier337'||key==='lha257';
export const patrolDeck=key=>key==='jplh150'||key==='jplh140';
export const civilianPrep=spec=>!!spec&&spec.length>=100&&!spec.naval&&!spec.military&&!spec.patrol&&
  !(spec.carrierPeriod||spec.periodExtra)&&!spec.steam&&!spec.squareRig&&!spec.cadet&&
  ['container','cargo','tanker','passenger'].includes(spec.model)&&
  !['kurofune','historic132','liner1912','historic263','icebreaker'].includes(spec.appearance);
// 12 NM is the requested game exclusion radius, not territorial airspace.
// Reserve the complete orbit plus ship/deck offset within the mapped area.
const overseasBuffer=12*1852+1550;
const D=Math.PI/180,TAU=Math.PI*2,R=560,ringHeight=300*.3048;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const coastCache=new WeakMap();
const offshore=new Set(['north','south','inbound','outbound','escort190','encounter','pivot','free','cargo','container364']);
export function openWater(s,overseas=false){
  const b=s.own,c=s.coast;
  const area=regions[s.mode];
  if(!c?.nearbyEdges||!c.bounds||!b||s.berthFace||s.mooring||s.anchor||s.atPark||s.tender||s.rescue||s.ended||
    s.departure||s.ghostRaft||s.automatic?.mode==='berth'||b.docking||b.navStatus===1||b.navStatus===5)return 0;
  if(s.west){
    const geo=s.west.geography;
    if(!area||area.port||!!area.domestic===overseas||!geo?.polygons?.some(r=>r.length>=3)||
       !s.west.route?.chart?.bounds||!geo.toLocal||!c.ground||s.west.lock||s.west.arrived||
       (!overseas&&!area.long))return 0;
    if(overseas&&!patrolDeck(b.spec?.appearance)&&!civilianPrep(b.spec))return 0;
  }else if(overseas||!offshore.has(s.mode))return 0;
  let r=coastCache.get(c);
  if(r&&r.overseas===overseas&&Math.hypot(r.x-b.x,r.z-b.z)<25)return r.radius-Math.hypot(r.x-b.x,r.z-b.z);
  // Long equirectangular charts can stretch east-west distances. Use the
  // smaller map-to-metre scale at the most poleward edge, with a margin.
  let scale=1;
  if(overseas){
    const [w,south,e,n]=s.west.route.chart.bounds;
    const map=s.west.geography.toLocal,a=map(w,n),p=map(e,south);
    scale=Math.min(1,(e-w)*110000*Math.cos(Math.max(Math.abs(south),Math.abs(n))*D)/(p.x-a.x),(n-south)*110000/(p.z-a.z));
    if(!(scale>.25)||!Number.isFinite(scale))return 0;
  }
  let radius=Math.min((overseas?30000:5600)/scale,availableSpace(b,c.bounds,c.closed));
  if(!(radius>0)||c.ground?.(b))return 0;
  for(const e of c.nearbyEdges(b,radius)){
    const x=b.x-e.x,z=b.z-e.z,u=e.u-e.x,v=e.v-e.z;
    const k=clamp((x*u+z*v)/(u*u+v*v||1));
    radius=Math.min(radius,Math.hypot(x-u*k,z-v*k));
  }
  radius*=scale;
  coastCache.set(c,{x:b.x,z:b.z,radius,overseas});
  return radius;
}
// A fictional altitude cap for the whole western harbour backdrop. Use the
// existing scenery centre and include the orbit radius, not real airspace data.
export function harbourCeiling({x,z}){
  const distance=Math.hypot(x+9250,z+4550);
  return 60+(ringHeight-60)*smooth((distance-10400)/1800);
}
// Game-only wind bands supplied for this simulator, not SHOL data. Public
// research describes the *dependence* on relative direction, airwake and
// deck motion, not the values below. A single fictional helicopter is loaded.
// https://livrepository.liverpool.ac.uk/3006056/1/RAeS%20VE%20Ship%20DI%20final.pdf#page=2
// https://www.usna.edu/MNEDept/_files/documents/brownell_files/NEJ%202013.pdf#page=6
const wrap=angle=>((angle%360)+360)%360;
function gameWindLimit(angle,platform){
  const a=Math.abs(angle)-1e-8;
  const band=a<=10?25:a<=20?15:a<=45?10:a<=90?5:0;
  // Simulated narrower margin on the smallest deck, no real flight data.
  return band*(platform==='escort133'?.90:1);
}
export function flightLimits({sceneryHeight=ringHeight,range,wind,from,heading,vx,vz,roll,pitch,wave,day,visibility,platform,overseas=false}){
  // Wind inputs identify the source direction, so add the ground velocity
  // to the vector pointing back into the wind. Heading is in radians.
  const x=wind*Math.sin(from*D)+vx,z=-wind*Math.cos(from*D)+vz;
  const speed=Math.hypot(x,z);
  const relative=Math.atan2(x,-z)-heading;
  const known=[wind,from,heading,vx,vz].every(Number.isFinite)&&wind>=0;
  const bearing=speed<1e-8?0:Math.atan2(Math.sin(relative),Math.cos(relative))/D;
  const limitKt=known?gameWindLimit(bearing,platform):0;
  const windKt=speed/KNOT;
  // A visual cue for the player only. Do not turn the ship or override
  // manual orders, route guidance, collision avoidance or speed settings.
  const minRange=overseas?overseasBuffer:2400;
  const offshoreOK=Number.isFinite(range)&&range>=minRange;
  const suggested=known&&wind>=.1&&offshoreOK?wrap(from-5):null;
  // The requested visual track for escorts stays on the port side even
  // at dusk. Other platforms retain the existing alternate aft track.
  const escort=platform==='escort190'||/^escort\d*$/.test(platform);
  const aft=!escort&&(day<.5||visibility<4000);
  const block=!offshoreOK?'coast':!(visibility>=1200)?'fog':
    !(Math.abs(roll)<=.053&&Math.abs(pitch)<=.035&&wave>=0&&wave<=2.2)?'motion':
    !known||windKt>limitKt+1e-8?'wind':'';
  return {block,aft,speed,bearing,roll:roll/D,pitch:pitch/D,range,known,minRange,overseas,
    windKt,limitKt,suggested,canLaunch:!block,canLand:!block,
    ceiling:block==='coast'?0:Math.min(sceneryHeight,60+(ringHeight-60)*smooth((range-3900)/600))};
}
export const parked=()=>({phase:'park',t:0,x:0,y:0,z:0,yaw:0,angle:0,knots:0,returning:false,bank:0,task:'orbit',suspended:false,prepSeconds:0,civil:false,variant:''});
// User-specified game times. The intermediate milestones are illustrative.
export function preparation(q){
  if(q.phase!=='prepare')return null;
  const remaining=Math.max(0,q.prepSeconds-q.t);
  const stage=q.civil?(remaining>1200?'clean':remaining>600?'loose':remaining>300?'fire':remaining>120?'weather':remaining>0?'radio':'done'):
    remaining>1800?'tow':remaining>600?'unfold':remaining>300?'check':remaining>0?'align':'ready';
  return {remaining,stage};
}
function enter(q,phase){
  q.phase=phase;q.t=0;q.knots=0;q.bank=0;
}
export function order(q,limits,task,source='hangar',variant=''){
  if(q.phase==='park'){
    if(limits.block||!(limits.range>=limits.minRange))return false;
    Object.assign(q,parked(),{task,phase:'prepare',prepSeconds:source==='deck'||source==='civil'?1800:3600,civil:source==='civil',variant});
  }else if(q.phase==='prepare'){
    Object.assign(q,parked());
  }else if(['orbit','depart','rise'].includes(q.phase))q.returning=true;
  else return false;
  return true;
}
function line(q,p,t){
  const u=1-t,coeff=[u**3,3*u*u*t,3*t*t*u,t**3];
  q.x=q.z=0;
  for(let i=0;i<4;i++){q.x+=coeff[i]*p[i][0];q.z+=coeff[i]*p[i][1];}
}
const pace={orbit:80,cruise:115,search:35};
const radiusX=260+R;
function circle(q){
  q.x=R*Math.cos(q.angle)-radiusX;q.z=-R*Math.sin(q.angle);
  q.yaw=q.angle;q.bank=Math.atan((q.knots*KNOT)**2/(R*9.81));
}
function advance(q,limits,dt){
  const {block,aft,ceiling}=limits;
  const wasX=q.x,wasZ=q.z;
  q.t+=dt;
  if(q.phase==='rise'){
    q.y=13*smooth(q.t/7);
    if(q.t>=7)enter(q,'depart');
  }else if(q.phase==='depart'){
    const f=smooth(q.t/19);
    line(q,[[0,0],[-140,-10],[-260,120],[-260,0]],f);
    q.y=13+((ceiling||60)-13)*f;q.yaw=.95*Math.sin(f*Math.PI);
    q.knots=Math.hypot(q.x-wasX,q.z-wasZ)/dt/KNOT;
    if(q.t>=19)enter(q,'orbit');
  }else if(q.phase==='orbit'){
    const goal=q.returning?80:pace[q.task]??80;
    q.knots+=Math.max(-6*dt,Math.min(6*dt,goal-q.knots));
    const step=dt*q.knots*KNOT/R,entry=aft?1.5*Math.PI:1.75*Math.PI;
    q.y+=Math.max(-dt*4,Math.min(dt*4,(ceiling||60)-q.y));
    if(q.returning&&!block&&q.angle<=entry&&q.angle+step>=entry){
      q.angle=entry;circle(q);q.aft=aft;q.initial=[q.x,q.z,q.y,q.yaw];enter(q,'final');
    }else{q.angle=(q.angle+step)%TAU;circle(q);}
  }else if(q.phase==='final'){
    const [x,z,y,yaw]=q.initial;
    const f=1-(1-clamp(q.t/(q.aft?43:31)))**1.4;
    line(q,[[x,z],q.aft?[-250,560]:[-170,270],q.aft?[0,155]:[-125,0],[0,0]],f);
    q.y=Math.min(q.y,y+(13-y)*smooth(f));q.yaw=(yaw-TAU)*(1-smooth(f));
    q.knots=Math.hypot(q.x-wasX,q.z-wasZ)/dt/KNOT;
    if(q.t>=(q.aft?43:31))enter(q,'hover');
  }else if(q.phase==='hover'){
    if(block)q.t=0;
    else if(q.t>=5)enter(q,'land');
  }else if(q.phase==='land'){
    if(block){q.y=13;enter(q,'hover');}
    else{
      q.y=13*(1-smooth(q.t/8));
      if(q.t>=8)enter(q,'secure');
    }
  }else if(q.phase==='secure'&&q.t>=4)enter(q,'stow');
  else if(q.phase==='stow'&&q.t>=4)Object.assign(q,parked());
}
export function stepFlight(q,limits,seconds){
  if(q.phase==='park'||limits.danger?.(q))return;
  if(!(limits.range>=limits.minRange)||limits.block==='coast'){Object.assign(q,parked(),{suspended:true});return;}
  if(!Number.isFinite(seconds)||seconds<=0)return;
  // Simulated time already includes the player's multiplier. Count the whole
  // interval before applying the airborne integrator's catch-up cap.
  if(q.phase==='prepare'){
    const used=Math.min(seconds,Math.max(0,q.prepSeconds-q.t));
    q.t+=used;seconds-=used;
    if(q.t<q.prepSeconds-1e-7)return;
    q.t=q.prepSeconds;
    if(limits.block||q.civil)return;
    enter(q,'rise');
  }
  if(limits.range<limits.minRange+900)q.returning=true;
  for(let left=Math.min(seconds,300);left>0&&q.phase!=='park';left-=.1){
    advance(q,limits,Math.min(left,.1));
    if(limits.ceiling>0)q.y=Math.min(q.y,limits.ceiling);
    if(limits.danger?.(q))return;
  }
}
