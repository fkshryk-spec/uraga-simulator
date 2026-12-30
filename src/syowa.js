// Expedition exercise. Dates and counts follow JARE reports. The intervening
// track, ice distribution, sea states, response and time budget are estimates.
import {KNOT} from './units.js';
import {unproject} from './coordinates.js';
import {courseOf} from './guide-path.js';
import {iceControlAvailable,iceAdvance,manualIce,inRunway} from './manual-ice.js';
const rad=Math.PI/180;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export const syowaPart=part=>part===128?3:part===129?4:part;
export const polarTimes=[
  ['2026-11-11',1,0],['2026-12-01',2,0],['2026-12-06',11,30],
  ['2025-12-21',6,0],['2026-12-22',5,15]
];
export function syowaEpoch(part){
  const [day,h,m]=polarTimes[syowaPart(part)]??polarTimes[0];
  return Date.parse(day+'T00:00:00Z')+(h*60+m)*60000;
}
export function iceYear(year){
  // Other years use an explicitly labelled model rather than a claim of
  // measured annual thickness. A winter date can be used to see polar night.
  const recorded=({2024:645,2025:20,2026:0})[year];
  const count=recorded??(24+Math.abs(year*37)%121);
  return {year,recorded:recorded!==undefined,ramTotal:count,
    peak:count===0?1.32:count>200?2.48:1.82,increment:count>200?24:38};
}
const ramp=(a,b,t)=>a+(b-a)*clamp(t);
function lengths(path){
  const lengths=[0];
  for(let i=1;i<path.length;i++){
    const a=unproject(path[i-1]),b=unproject(path[i]);
    const dy=(a.lat-b.lat)*rad,dx=(a.lon-b.lon)*rad;
    // Mean-latitude rhumb-line length, independent of display chart bands.
    const d=Math.hypot(dy,dx*Math.cos((a.lat+b.lat)*.5*rad))*6371008.8;
    lengths.push(lengths.at(-1)+d);
  }
  return lengths;
}
function useLeg(sim,leg,j=0){
  const s=sim.syowa,v=sim.west,port=v.route.chart.starts[1];
  s.leg=leg;
  v.path=leg?v.main.slice(port):v.main.slice(0,port+1);
  s.m=lengths(v.path);
  s.at=s.m[j];
  s.i=j+1;
  s.iceStart=s.m[v.route.chart.starts[3]-port];
  // Starting at the ice edge assumes 200 m of cleared approach aft. A ship
  // arriving under way has already made its own track through the pack.
  s.channelFrom=leg?s.iceStart-(s.part===3?200:300):null;
  s.berg=s.m[v.route.chart.starts[2]-port];
  s.remaining=s.m.at(-1)-s.at;
}
function phase(s){
  if(s.moored)return 'moored';
  if(s.portUntil!=null)return 'port';
  if(!s.leg)return 'sea';
  if(s.ramState)return 'ramming';
  if(s.remaining<2000)return 'arrival';
  if(s.remaining<140000)return 'ice';
  return s.at>=s.berg?'iceberg':'sea';
}
function refresh(s){
  s.remaining=Math.max(0,s.m.at(-1)-s.at);
  s.phase=phase(s);
  const cover=s.leg?clamp((140000-s.remaining)/115000):0;
  const thick=s.manualRam?s.ramCount<s.ramTotal&&s.manualRam.gap<1200:s.ramState;
  s.thickness=thick?s.peak:cover*Math.min(1.5,s.peak);
}
export function initSyowa(sim,epoch){
  const {ocean:o,own:b,west:v}=sim,part=syowaPart(o.part),starts=v.route.chart.starts;
  const s=sim.syowa={...iceYear(new Date(epoch).getUTCFullYear()),part,ramCount:0,ramState:'',ramProgress:0,
    slam:0,slamCount:0,slamCycle:0,warning:'',danger:0,moored:false,hose:0,blizzard:false,windMS:0,
    crewAboard:part!==0,order:b.throttle};
  useLeg(sim,part?1:0,part?starts[part]-starts[1]:0);
  if(part===4)s.ramCount=s.ramTotal;
  refresh(s);o.pilot=true;
}
// This route has always been a solo reconstruction. Keep the same policy for
// captured reports, unplaced AIS references and restored checkpoints, without
// assuming anything about the real vessel's position or length of stay.
export function soloSyowa(sim){
  if(!sim.syowa)return false;
  sim.traffic=[];sim.contactAlert=null;
  const {weather,weatherMissing}=sim.feed??{};
  sim.feed={weather,weatherMissing,real:false,localSample:true,presetTime:true,
    received:0,placed:0,references:[],snapshot:{type:'FeatureCollection',features:[]}};
  return true;
}
// The point and bearing on each physical leg. Blend the heading at a bend,
// without moving the coast or drawing a new shortcut across a breakwater.
function follow(sim){
  const {own:b,syowa:s,west:v}=sim;
  while(s.i<s.m.length-1&&s.at>=s.m[s.i])s.i++;
  while(s.i>1&&s.at<s.m[s.i-1])s.i--;
  const i=s.i,a=v.path[i-1],q=v.path[i],d=s.m[i]-s.m[i-1],p=clamp((s.at-s.m[i-1])/d);
  const x=ramp(a.x,q.x,p),z=ramp(a.z,q.z,p);
  const hdg=courseOf(a,q)*rad;
  let h=hdg;
  if(i>1)h+=turn(hdg,courseOf(v.path[i-2],a)*rad)*.5*clamp(1-p*d/Math.min(d/2,150));
  if(i<v.path.length-1)h+=turn(hdg,courseOf(q,v.path[i+1])*rad)*.5*clamp(1-(1-p)*d/Math.min(d/2,150));
  b.x=x;b.z=z;b.heading=h;
  v.nav={i,off:0,bearing:hdg/rad,distance:(1-p)*d};
}
function drive(sim,speed){
  const {own:b,syowa:s}=sim;
  b.speed=speed;b.yawRate=b.actualRudder=b.rudder=b.helm=0;
  b.throttle=s.order=speed/(KNOT*(speed<0?b.spec.reverseKnots:b.spec.maxKnots));
  b.thrust=b.throttle*Math.abs(b.throttle);b.shaft=Math.sign(speed);
  b.steady=null;
}
export function setManualRam(sim,on){
  const {own:b,syowa:s,ocean:o}=sim;
  if(!s||sim.ended||sim.anchor||s.moored||!!s.manualRam===on||s.ramState==='crush')return false;
  if(on){
    if(!iceControlAvailable(s))return false;
    s.manualRam=manualIce(sim);
    if(o.pilot)b.throttle=0; // coast on handover, keep actual speed and thrust
    polarPilot(sim,false);
    s.join=false;
  }else{
    if(sim.west.nav.off>1852)return false;
    s.manualRam=null;
  }
  s.ramState='';s.autoRam=null;s.ramTime=s.ramProgress=0;
  refresh(s);
  return on||polarPilot(sim,true);
}
export function polarPilot(sim,on){
  const {own:b,ocean:o,syowa:s}=sim;
  if(!on||sim.anchor||s.moored||s.manualRam){
    o.pilot=o.fast=false;
    return false;
  }
  if(!o.pilot){
    // No position resets on re-engagement: sail back to the guide first.
    if(s.ramState||sim.west.nav.off>1852)return false;
    s.order=b.throttle;
    b.steady=null;b.helm=b.rudder=0;
    s.join=true;
  }
  o.pilot=true;
  return true;
}
function join(sim,dt){
  const {own:b,west:v,syowa:s}=sim,{path,nav}=v;
  const i=nav.i,a=path[i-1],q=path[i],d=dist(a,q);
  const t=clamp(((b.x-a.x)*(q.x-a.x)+(b.z-a.z)*(q.z-a.z))/(d*d));
  s.i=i;s.at=ramp(s.m[i-1],s.m[i],t);
  const x=ramp(a.x,q.x,t),z=ramp(a.z,q.z,t),offset=Math.hypot(x-b.x,z-b.z);
  if(offset<.02){s.join=false;return false;}
  const aim=clamp(t+Math.min(120,offset)/d),u=ramp(a.x,q.x,aim)-b.x,w=ramp(a.z,q.z,aim)-b.z;
  const r=Math.hypot(u,w),f=clamp(dt*3*KNOT/r);
  b.heading=Math.atan2(u,-w);b.x+=f*u;b.z+=f*w;
  drive(sim,r*f/dt);
  v.nav.off=offset;
  if(f===1){s.at=ramp(s.m[i-1],s.m[i],aim);s.join=false;}
  return true;
}
// Planning coefficients are estimates, not measurements. Denser ice needs a
// longer run; allow for approach speed, but stay within the opened channel.
export function ramSetback(thickness,cleared,speed){
  const demand=200+90*clamp((thickness-1.5)/.98)+15*clamp(Math.abs(speed)/(3*KNOT));
  return Math.floor(clamp(Math.min(demand,cleared),200,300));
}
function ramPlan(s,b){
  const start=s.iceStart+s.ramCount*s.increment;
  const cleared=clamp(start-s.channelFrom,200,300);
  const setback=ramSetback(s.peak,cleared,b.speed);
  const back=setback*.55,run=Math.sqrt(2*setback/.048),impact=2*setback/run;
  const reach=iceAdvance(b.spec,s.peak,setback,impact);
  return {start,cleared,setback,back,run,impact,reach};
}
// Work in metres along the track. The phase boundaries are integrated in
// simulation seconds, including the remainder after a fast-forward tick.
const crush=18;
function ram(sim,dt){
  const {syowa:s,own:b}=sim;
  const {start,setback,back,run,impact,reach}=s.autoRam??=ramPlan(s,b);
  const cycle=back+run+crush,elapsed=(s.ramTime??0)+dt;
  s.ramTime=Math.min(cycle,elapsed);
  let p,d,v;
  if(s.ramTime<back){
    p=s.ramTime/back;s.ramState='back';
    d=-setback*.5*(1-Math.cos(Math.PI*p));v=-setback*.5*Math.PI/back*Math.sin(Math.PI*p);
  }else if(s.ramTime<back+run){
    p=(s.ramTime-back)/run;s.ramState='charge';
    d=setback*(p*p-1);v=impact*p;
  }else{
    // Fractional powers must not see a negative base from a rounded tick.
    p=clamp((s.ramTime-back-run)/crush);s.ramState='crush';
    const n=impact*crush/reach;
    d=reach*(1-(1-p)**n);v=impact*(1-p)**(n-1);
  }
  s.ramProgress=p;s.at=start+d;
  drive(sim,v);follow(sim);
  if(s.ramState==='charge')b.throttle=s.order=b.thrust=b.shaft=1;
  if(s.ramTime>=cycle){
    s.lastRam={setback,impact:impact/KNOT,reach};
    s.ramCount++;s.ramTime=0;s.ramState='';s.ramProgress=0;
    s.iceStart=s.at-s.ramCount*s.increment;
    s.autoRam=null;
    if(elapsed>cycle+1e-8&&s.ramCount<s.ramTotal)ram(sim,elapsed-cycle);
  }
}
function seaState(sim,dt){
  const {own:b,syowa:s,feed}=sim,w=feed.weather??{};
  const lat=unproject(b).lat;
  const snow=lat< -65&&w.preset==='rough';
  s.blizzard=snow;s.windMS=snow?42+8*Math.sin(sim.time*.28):w.wind??2;
  if(snow||w.polarSnow){
    feed.weather=snow?{...w,polarSnow:true,wind:s.windMS,code:75,visibility:500,wave:0}:
      {...w,polarSnow:false,wind:16,code:65,visibility:2400,wave:2.4};
  }
  // A head sea is measured against the bow. The rough-sea preset on the
  // Southern Ocean leg represents an oncoming southerly swell.
  const from=(w.waveFrom??(w.preset==='rough'&&lat< -34?185:w.from??0))*rad;
  const head=Math.max(0,Math.cos(from-b.heading));
  const knots=Math.max(0,b.speed/KNOT);
  const impact=s.thickness||snow?0:head*clamp(((w.wave??0)-1)/1.4)*clamp((knots-3)/14);
  s.slamCycle+=dt*impact/11;
  s.slam=Math.max(0,s.slam-dt*.65);
  if(s.slamCycle>=1){s.slamCycle--;s.slamCount++;s.slam=impact;}
  const risk=!(s.manualRam?inRunway(sim):s.ramState)&&s.thickness>1&&knots>5||impact>.82;
  s.danger=clamp(s.danger+(risk?dt:-dt*2),0,90);
  s.warning=risk?(impact>.82?'slam':'ice'):'';
  if(s.warning)sim.ocean.fast=false;
  if(s.danger>=90)sim.ended='polar';
}
function target(s){
  if(!s.leg)return s.at<36000?6:s.remaining<12000?5:13.3;
  if(s.at<12000)return 5;
  if(s.at<s.berg)return 11.4;
  if(s.remaining>140000)return 6.65;
  return Math.min(3,Math.max(.4,Math.sqrt(s.remaining/42)));
}
export function polarStep(sim,dt){
  const {own:b,syowa:s,ocean:o,west:v}=sim;
  seaState(sim,dt);
  if(sim.ended)return true;
  if(o.pilot&&(b.throttle!==s.order||b.steady||b.helm||sim.anchor))polarPilot(sim,false);
  if(!o.pilot){
    if(s.ramState&&!s.manualRam){
      // Interruption releases the helm immediately. A later return must
      // first reach the unbroken edge, never jump to the old cycle phase.
      s.ramState='';s.autoRam=null;s.ramTime=0;s.ramProgress=0;
    }
    if(s.moored&&b.throttle===0){s.hose=clamp(s.hose+dt/60);return true;}
    s.moored=false;s.hose=0;
    // Manual control uses normal engine / helm dynamics. A ship which has
    // left the channel must rejoin; never draw it through land to catch up.
    const i=v.nav.i,a=v.path[i-1],q=v.path[i],d=dist(a,q);
    s.at=ramp(s.m[i-1],s.m[i],((b.x-a.x)*(q.x-a.x)+(b.z-a.z)*(q.z-a.z))/(d*d));
    refresh(s);
    if(s.portUntil!=null&&dist(b,v.path.at(-1))>=60){
      s.portUntil=null;s.portAt=null;s.crewAboard=false;
      refresh(s);
    }else if(!s.leg&&dist(b,v.path.at(-1))<60&&Math.abs(b.speed)<KNOT){
      polarPilot(sim,true);
    }else if(!s.manualRam&&s.leg&&s.ramCount<s.ramTotal&&s.at>=s.iceStart+s.ramCount*s.increment&&s.at<s.iceStart+s.increment*s.ramTotal&&v.nav.off<25&&b.speed>0&&b.speed<=3.2*KNOT){
      polarPilot(sim,true);
    }else if(s.leg&&dist(b,v.path.at(-1))<20&&Math.abs(b.speed)<KNOT){
      s.moored=true;s.manualRam=null;drive(sim,0);refresh(s);return true;
    }
    if(!o.pilot)return false;
  }
  if(s.join&&join(sim,dt))return true;
  if(s.portUntil!=null){
    const elapsed=sim.time-s.portAt,arrival=v.path.at(-1);
    if(s.portUntil-sim.time>0){
      const h=courseOf(arrival,v.main[v.route.chart.starts[1]+1])*rad;
      b.heading+=clamp(turn(b.heading,h),-.007*dt,.007*dt);
      s.crewAboard=elapsed>=300;
      drive(sim,0);return true;
    }
    useLeg(sim,1);s.crewAboard=true;s.portUntil=null;
  }
  if(s.leg&&s.ramCount<s.ramTotal&&!s.ramState&&s.at>s.iceStart+s.ramCount*s.increment){
    // A hand-steered approach can cross the estimated ice edge between
    // ticks. Start where the ship actually is. Count only completed cycles,
    // never credit a ram for simply crossing a coordinate.
    if(s.remaining<(s.ramTotal-s.ramCount)*s.increment){
      s.ramTotal=s.ramCount+Math.floor(s.remaining/s.increment);
      s.recorded=false;
    }
    s.iceStart=s.at-s.ramCount*s.increment;
  }
  if(s.leg&&s.ramCount<s.ramTotal&&(s.ramState||s.at>=s.iceStart+s.ramCount*s.increment)){
    ram(sim,dt);refresh(s);return true;
  }
  const stopping=!s.leg?Math.sqrt(.09*s.remaining):Infinity;
  const goal=Math.min(stopping,target(s)*KNOT);
  const speed=b.speed+clamp(goal-b.speed,-.056*dt,.035*dt);
  const cap=s.leg&&s.ramCount<s.ramTotal?s.iceStart+s.ramCount*s.increment:s.m.at(-1);
  s.at=Math.min(cap,s.at+Math.max(0,speed)*dt);
  follow(sim);drive(sim,speed);
  if(s.at>=s.m.at(-1)){
    drive(sim,0);
    if(!s.leg){
      // Keep the recorded layover only for its November departure. A
      // user-selected winter start must not wait until December in port.
      const historical=sim.epoch>=Date.UTC(s.year,10,11)&&sim.epoch<Date.UTC(s.year,10,12);
      const departure=(Date.UTC(s.year,11,1,2)-sim.epoch)/1000;
      s.portAt=sim.time;s.portUntil=Math.max(sim.time+600,historical?departure:0);
    }else{
      s.moored=true;o.fast=o.pilot=false;
    }
  }
  refresh(s);
  return true;
}
