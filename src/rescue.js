// An isolated, traffic-free exercise. Positions are metres, heading is clockwise.
// Distances and scoring thresholds below belong to this exercise alone.
import {createBoat,setCruise,KNOT} from './dynamics.js';
import {project,unproject} from './coordinates.js';
import {patrolIds} from './patrol-register.js';
import plan from '../data/rescue-turns.json' with {type:'json'};
import {isPeriodVessel} from './carrier-register.js';
import registeredShips from '../data/ships.json' with {type:'json'};
export const deg=Math.PI/180;
export const norm=a=>(a%360+360)%360;
// Scharnow exercise: reverse at the first angle, centre that many
// degrees short of reciprocal, begin this far past the drop (metres).
// The last two columns correct the lead for counter-rudder on the
// helm panel (Scharnow, Williamson). The trials matched on both sides.
const turnCorrections={
  pleasure:[221,34,50,-1,-2],
  escort:[227,46,640,2,8],
  escort190:[225,44,790,8,11],
  container:[251,14,1040,3,3],
  container400:[242,22,2070,10,11],
  container364:[241,24,1710,11,12],
  ferry73:[237,24,390,2,2],
  ropax:[235,26,390,4,2],
  pctc:[251,14,1010,3,4],
  roro:[251,14,810,3,2],
  bunker95:[237,24,460,4,3],
  cable:[246,18,630,2,4],
  cargoFerry121:[233,28,620,5,3],
  ferry144:[237,24,710,5,4],
  ferry145:[239,24,720,5,4],
  ferry199:[247,18,960,3,5],
  cruise230:[253,12,1080,2,1],
  ferry224:[249,16,1080,3,2],
  coastal499:[233,28,390,6,5],
  box499:[237,26,410,5,5],
  oil499:[231,30,330,5,3],
  cement499:[237,26,400,5,5],
  bulk190:[247,18,960,5,6],
  cape290:[247,18,1370,7,4],
  lng:[247,18,1370,7,6],
  tanker:[244,20,910,6,6],
  vlcc:[251,16,1530,6,5],
  escort248:[229,40,1000,10,11],
  escort150:[229,48,630,4,8],
  escort161:[227,46,680,5,10],
  escort133:[229,48,570,0,4]
};
export function entrySpeed(p){
  const ferry=/ferry|ropax/i.test(p.appearance||'')||p.model==='ferry';
  return Math.min(p.maxKnots,p.serviceKnots||Infinity,p.coastal499||p.length<80?10:ferry?15:12);
}
export function eligible(key){
  if(registeredShips[key]?.cutter||patrolIds.includes(key)||isPeriodVessel(key))return false;
  return !/^(historic132|kurofune|historic263|destroyer129|destroyer118a|destroyer118b|usCruiser|usCarrier|lha257|carrier337|liner1912|icebreaker|jetfoil|jetfoil30)$/.test(key);
}
export function station(p){
  return p.model==='escort'?project(139.89,34.814):project(139.473,35.136);
}
export function startRecovery(sim,cfg){
  const spec=sim.ships[cfg.ship],origin=station(spec);
  const speed=entrySpeed(spec),sign=cfg.side===-1?-1:1;
  const b=sim.own=setCruise(createBoat(spec,origin.x,origin.z,0),speed);
  const here=unproject(origin);
  const current={source:'模擬 / Simulation',station:here,time:cfg.epoch,vx:.23,vz:-.08,gradient:0,speed:Math.hypot(.23,.08),direction:Math.atan2(.23,.08)/deg};
  const air={wind:cfg.wind??4,from:sign>0?270:90};
  sim.traffic=[];sim.trail=[{...origin}];sim.driftOff=false;sim.freeSailing=true;
  sim.current=current;sim.currentAt=()=>current;sim.refreshAt=0;sim.epoch=cfg.epoch;
  sim.feed={...sim.feed,weather:{...sim.feed?.weather,...air,...here,code:1,wave:.19},failed:false,simulated:true,received:0};
  sim.groundVx=current.vx;sim.groundVz=current.vz-b.speed;sim.groundSpeed=Math.hypot(sim.groundVx,sim.groundVz);
  const calibration=plan[cfg.ship]?.[sign>0?0:1]??[60,20,250,225];
  const [reverse,mid,single,slow]=calibration;
  const [change,lead,delay,trim,wTrim]=turnCorrections[cfg.ship]??[240,20,5*spec.length,0,0];
  const method=cfg.method==='S'?'S':cfg.method==='W'?'W':'A';
  sim.rescue={cfg,sign,origin,entry:speed,started:sim.time,dropAt:sim.time+4,track:[],events:{},age:0,
    step:stepRecovery,reverse:method==='S'?change:reverse,mid:method==='S'?lead-trim:mid-wTrim,
    delay:method==='S'?delay:0,single,slow,turn:0,peak:0,min:speed,last:0,hold:0,nextMark:0,closest:Infinity,
    method,done:false};
  return sim.rescue;
}
function deploy(r,b,t){
  r.drop=t;r.heading=b.heading;r.last=b.heading;
  r.release={x:b.x,z:b.z};
  const x=Math.cos(b.heading)*r.sign,z=Math.sin(b.heading)*r.sign;
  const off=d=>({x:b.x+x*d,z:b.z+z*d});
  r.mark=off(b.spec.beam/2+3.2);
  r.dummy={...r.mark};r.ring=off(b.spec.beam/2+4.7);
  r.marker=off(b.spec.beam/2+6.1);
  r.hold=0;r.separated=false;
}
function drift(p,dt,c,w,k){
  const a=w.from*deg;
  p.vx=c.vx-k*w.wind*Math.sin(a);p.vz=c.vz+k*w.wind*Math.cos(a);
  p.x+=dt*p.vx;p.z+=dt*p.vz;
}
export function relative(b,d,vx,vz){
  const {length:L,beam:B}=b.spec,sn=Math.sin(b.heading),cs=Math.cos(b.heading);
  const x=d.x-b.x,z=d.z-b.z;
  const along=x*sn-z*cs,side=x*cs+z*sn,gap=Math.abs(side)-B/2;
  const rel=((d.vx-vx)*sn-(d.vz-vz)*cs+(b.yawRate||0)*Math.sign(side)*B*.5)/KNOT;
  const speed=Math.hypot(vx-d.vx,vz-d.vz)/KNOT;
  const prop=Math.hypot(along+.448*L,Math.max(0,Math.abs(side)-B*.255));
  const half=B*.5*Math.sqrt(Math.max(0,1-(Math.abs(along)/(.5*L))**6));
  const hit=Math.abs(along)<=L*.5&&Math.abs(side)<=half;
  const danger=prop<Math.max(.9,B*.265);
  const power=k=>Math.max(Math.abs(b.docking?.order?.[k]||0),Math.abs(b.docking?.actual?.[k]||0));
  const neutral=Math.max(power('main'),power('port'),power('starboard'),power('pod'),power('bow'),power('stern'),
    Math.abs(b.throttle),Math.abs(b.pivot||0),b.spec.twinShaft?Math.abs(b.portThrust||0):0,b.spec.twinShaft?Math.abs(b.starboardThrust||0):0,Math.abs(b.thrust||0))<.012;
  return {along,side,gap,rel,speed,prop,hit,danger,neutral,distance:Math.hypot(x,z),nearScrew:prop<B*.85+2,
    atLadder:Math.abs(along)<Math.max(1,Math.min(7,.052*L))&&gap>=2&&gap<=5&&Math.abs(rel)<.5&&neutral};
}
export function finishRecovery(sim,reason){
  const r=sim.rescue;
  if(!r||r.done)return;
  r.done=reason;r.end=sim.time;
  r.track.push({x:sim.own.x,z:sim.own.z});
  r.match=r.peak>180&&r.peak-r.turn>35?'S':r.peak>24&&r.peak-r.turn>35?'W':r.peak>92?'A':'';
}
export function stepRecovery(sim,dt){
  const {own:b,rescue:r,current:c,feed:{weather:w},time:t}=sim;
  if(r.done||t<r.dropAt)return;
  if(!r.mark)deploy(r,b,t);
  r.age=t-r.drop;
  for(const [p,k] of [[r.dummy,.006],[r.ring,.017],[r.marker,.012]])drift(p,dt,c,w,k);
  if(r.delay>0&&!r.order){
    const travel=(b.x-r.release.x)*Math.sin(r.heading)-(b.z-r.release.z)*Math.cos(r.heading);
    r.runIn=Math.max(0,r.delay-travel);
  }
  // A crosswind can produce a small yaw rate before the first helm order.
  if(!r.order&&(b.rudder||b.helm||b.actualRudder||b.pivot||b.docking?.powered)){
    r.order={x:b.x,z:b.z,heading:b.heading};
    r.turn=0;r.last=r.heading=b.heading;
  }
  const prev=r.turn;
  r.turn+=r.sign*Math.atan2(Math.sin(b.heading-r.last),Math.cos(b.heading-r.last))/deg;
  r.last=b.heading;r.peak=Math.max(r.turn,r.peak);
  const m=r.metrics=relative(b,r.dummy,sim.groundVx,sim.groundVz);
  const point={x:b.x,z:b.z};
  if(t>=r.nextMark){r.track.push(point);r.nextMark=t+.5;}
  const dx=b.x-(r.order||r.release).x,dz=b.z-(r.order||r.release).z;
  if(Math.abs(prev)<90&&Math.abs(r.turn)>=90&&r.advance==null){
    r.advance=dx*Math.sin(r.heading)-dz*Math.cos(r.heading);
    r.transfer=Math.abs(dx*Math.cos(r.heading)+dz*Math.sin(r.heading));
  }
  if(Math.abs(prev)<180&&Math.abs(r.turn)>=180&&r.diameter==null)r.diameter=Math.abs(dx*Math.cos(r.heading)+dz*Math.sin(r.heading));
  if(r.method==='S'?r.peak>=r.reverse&&r.turn<=180+r.mid:r.turn<=-90||r.turn>=200)r.returning=true;
  if(!r.returning)r.min=Math.min(r.min,Math.abs(b.speed)/KNOT);
  if(!r.braking&&r.returning&&(b.throttle<=0||b.speed<6*KNOT))r.braking=point;
  if(r.braking&&r.stop==null&&Math.abs(b.speed)<.5*KNOT)r.stop=Math.hypot(b.x-r.braking.x,b.z-r.braking.z);
  const L=b.spec.length;
  if(m.distance>L*.6)r.separated=true;
  if(r.returning&&m.distance<500&&m.distance<r.closest){
    r.closest=m.distance;r.approach=m.speed;
    if(m.speed>3)r.events.fast??=point;
    if(m.gap<2&&Math.abs(m.along)<L*.5)r.events.close??=point;
    if(m.speed<.5&&m.neutral)r.events.stop??=point;
  }
  if(r.separated&&m.nearScrew)r.events.screw??=point;
  if(m.danger){finishRecovery(sim,'screw');return;}
  if(m.hit){
    r.events.contact??=point;
    if(m.speed>3){finishRecovery(sim,'contact');return;}
  }
  // The initial release is also abeam. Require separation and a return.
  r.hold=m.atLadder&&r.separated?r.hold+dt:0;
  if(r.hold+1e-8>=5){r.events.stop=point;finishRecovery(sim,'recovered');}
  if(r.age>3600||Math.hypot(dx,dz)>8000)finishRecovery(sim,'limit');
}
export function nextOrder(r){
  if(!r.mark)return null;
  if(r.runIn>0&&!r.order)return {runIn:r.runIn,heading:norm(r.heading/deg)};
  const second=r.method!=='A'&&r.peak>=r.reverse;
  const angle=r.method==='A'?r.single:second?(r.method==='S'?180:-180)+r.mid:r.reverse;
  const left=second?r.turn-angle:angle-r.turn;
  return {heading:norm(r.heading/deg+r.sign*angle),left:Math.max(0,left),opposite:r.method!=='A'&&!second,center:left<=0,second};
}
