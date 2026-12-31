// A local simulation aid, never an instruction to a real vessel. Only an
// unobstructed leg can be taken. All distances in metres and speeds in m/s.
import {zone} from './zones.js';
import {touch} from './contact-hull.js';
import {safeWater} from './traffic-water.js';
import {helmStep,limitedOrder} from './contact-helm.js';

function mobile(t){
  if(!t.active||t.moored||t.reference||t.ghost||t.fishingRun||t.restricted||
     t.line||t.wait>0||t.workDistance!=null||t.voyage?.arrived||t.noBearing||
     !Number.isFinite(t.heading)||t.navStatus!=null&&![0,15].includes(t.navStatus))return false;
  // Do not infer that a stationary report with no status can get under way.
  return t.speed>=.1||t.navStatus===0||t.routeHeld&&t.normal>=1;
}
function obstruction(own,t){
  const c=Math.cos(own.heading),s=Math.sin(own.heading),x=t.x-own.x,z=t.z-own.z;
  const along=x*s-z*c,cross=x*c+z*s,d=t.heading-own.heading;
  const halfWidth=(own.spec.beam+t.spec.beam*Math.abs(Math.cos(d))+t.spec.length*Math.abs(Math.sin(d)))/2;
  if(!(along>0&&along<Math.min(850,Math.max(300,4*own.spec.length+120)))||Math.abs(cross)>halfWidth+12)return null;
  return {along,cross,halfWidth};
}
export function queueResponse(sim,now,heard){
  let first=Infinity,boat=null,delay;
  for(const [t,lag] of heard){
    if(!mobile(t))continue;
    const gap=obstruction(sim.own,t);
    if(!gap||gap.along>=first)continue;
    first=gap.along;boat=t;delay=lag;
  }
  if(!boat)return;
  if(!boat.whistleLeg)boat.whistleDue=Math.min(boat.whistleDue??Infinity,now+delay*1000);
  if(sim.signal){
    sim.signal.respondent=boat.id;
    sim.signal.response=boat.whistleLeg?'moving':'waiting';
  }
}
function safe(sim,t,p,seconds){
  if(!safeWater(sim,t,p,1))return false;
  const a=t.zone??zone(t),q=zone(p);
  if(q.id!==a.id||q.id&&q.north!==a.north)return false;
  const envelope={...p,spec:{length:p.spec.length+6,beam:p.spec.beam+6}};
  const hits=(b,ux,uz)=>touch(envelope,{x:b.x+ux*seconds,z:b.z+uz*seconds,heading:b.heading,spec:b.spec});
  const o=sim.own;
  if(hits(o,Math.sin(o.heading)*o.speed+(sim.current?.vx||0),-Math.cos(o.heading)*o.speed+(sim.current?.vz||0)))return false;
  for(const b of sim.traffic){
    if(t===b||!b.active||b.reference)continue;
    const f=b.giveWayFactor??1;
    if(hits(b,(b.dx||0)*f,(b.dz||0)*f))return false;
  }
  return true;
}
function chooseLeg(sim,t){
  const own=sim.own,start=obstruction(own,t);
  if(!start)return;
  const creep=t.speed<.1;
  const speed=creep?1.2:t.speed;
  const base=t.heading;
  const max=Math.min(420,Math.max(125,t.spec.length*2.5,speed*48));
  const opposing=Math.cos(base-own.heading)<-.75;
  // A crossing boat already in the fairway can often clear it straight
  // ahead. Never propose turning to port in a head-on encounter.
  const offsets=Math.abs(Math.sin(base-own.heading))>.65?[0,32,-32]:
    opposing?[32,18,50]:[32,18,50,-32,-18,-50];
  for(const angle of offsets){
    const order=base+angle*Math.PI/180;
    const p={x:t.x,z:t.z,heading:base,curvature:t.curvature,spec:t.spec,speed};
    let cleared=0;
    for(let metres=2;metres<=max;metres+=2){
      const aim=cleared?base:order;
      helmStep(p,2,limitedOrder(p,aim,2));
      p.x+=Math.sin(p.heading)*2;p.z-=Math.cos(p.heading)*2;
      if(!safe(sim,t,p,metres/speed))break;
      const d=p.heading-own.heading;
      const cross=(p.x-own.x)*Math.cos(own.heading)+(p.z-own.z)*Math.sin(own.heading);
      const clearance=(own.spec.beam+t.spec.beam*Math.abs(Math.cos(d))+t.spec.length*Math.abs(Math.sin(d)))/2;
      if(!cleared&&Math.abs(cross)>clearance+8&&Math.abs(cross)>Math.abs(start.cross)+6)cleared=metres;
      if(cleared&&metres>=cleared+Math.max(creep?14:20,speed*6)&&Math.abs(cross)>clearance+6)
        return {order,base,creep,initial:t.speed,speed,straightAt:cleared,length:metres,
          start:sim.time,x:t.x,z:t.z,run:0};
    }
  }
}
function endLeg(t){
  const leg=t.whistleLeg;
  t.giveWayHeading=null;
  if(leg.creep){
    t.speed=leg.initial;t.dx=t.speed*Math.sin(t.heading);t.dz=-t.speed*Math.cos(t.heading);
    t.baseHeading=t.heading;t.curvature=0;
  }
  delete t.whistleLeg;
}
export function checkWhistle(sim,a,now){
  const t=a.boat;
  if(t.whistleDue!=null&&t.whistleDue<=now){
    delete t.whistleDue;
    t.watchOwnUntil=sim.time+180;
    if(!a.plan&&mobile(t))t.whistleLeg=chooseLeg(sim,t);
    if(sim.signal&&sim.signal.respondent===t.id)sim.signal.response=t.whistleLeg?'moving':'hold';
  }
  const m=t.whistleLeg;
  if(!m)return;
  m.run+=Math.hypot(t.x-m.x,t.z-m.z);m.x=t.x;m.z=t.z;
  const left=m.length-m.run;
  const next={...t,x:t.x+t.dx*2,z:t.z+t.dz*2};
  if(left<=0||sim.time-m.start>m.length/m.speed+35||!mobile(t)||a.plan||
    !safe(sim,t,next,2)){
    endLeg(t);
    if(sim.signal&&sim.signal.respondent===t.id)sim.signal.response=left<=0?'clear':'hold';
    return;
  }
  if(m.creep){
    t.speed=Math.min(t.speed+.15,m.speed,Math.sqrt(.3*left));
    t.dx=t.speed*Math.sin(t.heading);t.dz=-t.speed*Math.cos(t.heading);
  }
  return m.run>=m.straightAt?m.base:m.order;
}
