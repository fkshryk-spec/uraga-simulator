// Display-only relative coordinates. The thresholds and choreography are fictional.
// They are not aircraft limits, approach instructions or an airspace database.
import {KNOT} from './units.js';
export const decks={
  escort:[.32,5.58,60.72],escort133:[0,5.35,51.24],escort161:[.32,5.80,65.48],
  escort248:[-4.68,14.50,92],asev:[0,8.60,78.4]
};
const D=Math.PI/180,TAU=Math.PI*2,R=560,ringHeight=300*.3048;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const coastCache=new WeakMap();
// Only recognised domestic ocean scenarios and charted open channels qualify.
// A chart with no shoreline or an inland port whose edge is far away is not an exemption.
const offshore=new Set(['north','south','inbound','outbound','asev','encounter','pivot']);
export function openWater(s){
  const b=s.own,c=s.coast;
  if(s.west||!offshore.has(s.mode)||!c?.nearbyEdges||!c.bounds||!b||s.berthFace||s.mooring||s.anchor||s.atPark||s.tender||s.rescue||s.ended||
    b.docking||b.navStatus===1||b.navStatus===5)return 0;
  let r=coastCache.get(c);
  if(r&&Math.hypot(r.x-b.x,r.z-b.z)<25)return r.radius-Math.hypot(r.x-b.x,r.z-b.z);
  const [l,t,right,bot]=c.bounds;
  let radius=Math.min(5600,b.x-l,right-b.x,b.z-t,bot-b.z);
  if(!(radius>0)||c.ground?.(b))return 0;
  for(const e of c.nearbyEdges(b,radius)){
    const x=b.x-e.x,z=b.z-e.z,u=e.u-e.x,v=e.v-e.z;
    const k=clamp((x*u+z*v)/(u*u+v*v||1));
    radius=Math.min(radius,Math.hypot(x-u*k,z-v*k));
  }
  coastCache.set(c,{x:b.x,z:b.z,radius});
  return radius;
}
// A fictional altitude cap for the whole western harbour backdrop. Use the
// existing scenery centre and include the orbit radius, not real airspace data.
export function harbourCeiling({x,z}){
  const distance=Math.hypot(x+9250,z+4550);
  return 60+(ringHeight-60)*smooth((distance-10400)/1800);
}
export function flightLimits({sceneryHeight=ringHeight,range,wind,from,heading,vx,vz,roll,pitch,wave,day,visibility}){
  const x=wind*Math.sin(from*D)+vx,z=-wind*Math.cos(from*D)+vz;
  const speed=Math.hypot(x,z);
  const relative=Math.atan2(x,-z)-heading;
  const bearing=speed<.1?0:Math.atan2(Math.sin(relative),Math.cos(relative))/D;
  const aft=day<.5||visibility<4000;
  const block=!(range>=2400)?'coast':!(visibility>=1200)?'fog':
    !(Math.abs(roll)<=.053&&Math.abs(pitch)<=.035&&wave<=2.2)?'motion':
    !(speed<=20&&(speed<=6||Math.abs(bearing)<=120))?'wind':'';
  return {block,aft,speed,bearing,roll:roll/D,pitch:pitch/D,range,
    ceiling:block==='coast'?0:Math.min(sceneryHeight,60+(ringHeight-60)*smooth((range-3900)/600))};
}
export const parked=()=>({phase:'park',t:0,x:0,y:0,z:0,yaw:0,angle:0,knots:0,returning:false,bank:0,task:'orbit',suspended:false});
function enter(q,phase){
  q.phase=phase;q.t=0;q.knots=0;q.bank=0;
}
export function order(q,limits,task){
  if(q.phase==='park'){
    if(limits.block)return false;
    Object.assign(q,parked(),{task,phase:'prepare'});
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
  if(q.phase==='prepare'){
    if(block){Object.assign(q,parked());return;}
    if(q.t>=8)enter(q,'rise');
  }else if(q.phase==='rise'){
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
  }else if(q.phase==='secure'&&q.t>=8)Object.assign(q,parked());
}
export function stepFlight(q,limits,seconds){
  if(q.phase==='park'||!Number.isFinite(seconds)||seconds<=0)return;
  if(!(limits.range>=1700)){Object.assign(q,parked(),{suspended:true});return;}
  if(limits.range<3300)q.returning=true;
  for(let left=Math.min(seconds,300);left>0&&q.phase!=='park';left-=.1){
    advance(q,limits,Math.min(left,.1));
    if(limits.ceiling>0)q.y=Math.min(q.y,limits.ceiling);
  }
}
