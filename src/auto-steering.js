// Opt-in simulator experiment. Angles in degrees, local distances in m.
// Never steer by overwriting the ship's position, heading or velocity.
import {KNOT} from './units.js';
import {turningRadius} from './dynamics.js';
import {commandSpeed,indicated} from './orders.js';
import {depthAt} from './depth.js';
import {unproject} from './coordinates.js';
import {safeWater} from './traffic-water.js';
import {centre,zone,entrance,entranceInfo} from './zones.js';
import {nearestLeg} from './passage.js';
import {courseOf} from './guide-path.js';
import {windLeg,adjustCanvas} from './wind-rig.js';
import {assessTraffic} from './auto-avoid.js';
import {autoBerth,canAutoBerth,berthResume} from './auto-berth.js';

const rad=Math.PI/180,wrap=x=>(x%360+360)%360,error=x=>wrap(x+180)-180;
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const north=['north','cargo','container364','container400','asev','encounter'];
const southbound=sim=>sim.mode==='south'||sim.mode==='outbound';
// The central buoy line is a lane boundary. Follow a parallel track in
// the right half, intersecting the normals at the bends, not the buoys.
function lane(points){
  const normals=points.slice(1).map((p,i)=>{
    const a=points[i],l=metres(p,a);
    return {x:(a.z-p.z)/l,z:(p.x-a.x)/l};
  });
  const path=points.map((p,i)=>{
    const a=normals[i-1]??normals[0],b=normals[i]??a;
    const k=395/(1+a.x*b.x+a.z*b.z);
    return {x:p.x+k*(a.x+b.x),z:p.z+k*(a.z+b.z)};
  });
  const last=path.at(-1),n=normals.at(-1);
  path.push({x:last.x+1300*n.z,z:last.z-1300*n.x});
  return path;
}
const up=lane(centre),down=lane([...centre].reverse());
const outer=lane([...entrance].reverse());
down.splice(-1,1,...outer.slice(1));
// The Line E exercise starts offshore. Extend the inbound leg beyond
// the line, on the same side of the entrance axis as the northbound lane.
const [lineE,gate]=lane(entrance);
const extension=2000/metres(lineE,gate);
const inbound=[{x:lineE.x+(lineE.x-gate.x)*extension,z:lineE.z+(lineE.z-gate.z)*extension},...up];
const boarded=new WeakMap();
function track(sim){
  const {trip,mode}=sim;
  if(sim.freeSailing||trip?.yokoLeaving||trip?.yokoExit)return null;
  if(sim.west)return sim.west.route.iseFerry||sim.west.route.sakura?sim.west.path:null;
  const inside=sim.zone?.id==='uraga';
  if(southbound(sim))return inside||trip?.exited?down:null;
  const approaching=!sim.zone?.id&&trip?.position?.southOfGate;
  if(mode==='inbound')return inside||(!trip?.entered&&approaching)?inbound:null;
  if(!north.includes(mode))return null;
  if(!inside&&!(approaching&&trip.pilotApproach&&trip.pilotLeg?.length===2))return null;
  // applyPilotBoarding moves merchant starts south of the fairway.
  // Keep a continuous leg through the gate, including on re-engagement.
  const start=trip?.pilotLeg?.[0];
  if(!start)return up;
  if(!boarded.has(start))boarded.set(start,[start,...up]);
  return boarded.get(start);
}
export function pilotOptions(sim){
  const b=sim.own,keys=['manual'];
  if(sim.anchor||sim.atPark||sim.ended||sim.rescue||sim.tender||sim.syowa||
    sim.departure||sim.west?.lock||sim.ocean?.pilot||b.pivot)return keys;
  if(!sim.mooring&&!b.docking&&b.throttle>=0){
    if(b.speed>=KNOT)keys.push('hold');
    if(track(sim)?.length>1)keys.push('route','avoid');
  }
  if(canAutoBerth(sim))keys.push('berth');
  return keys;
}
export function manualControl(sim,byPlayer=true){
  if(byPlayer&&sim.visit?.auto){sim.visit.auto=false;sim.visit.orders=[0,0];}
  const s=sim.automatic;
  delete sim.pilotRefusal;
  if(!s)return;
  if(byPlayer&&!s.done){
    s.interventions++;
    sim.pilotNotice={at:sim.time,danger:s.danger??s.standOn,targetHeading:s.targetHeading,targetKnots:s.targetKnots};
  }else delete sim.pilotNotice;
  // Drop only the controller. Preserve thrust, ordered and actual rudder,
  // residual swing, individual thrusters, tow, and any fast lines.
  const b=sim.own;
  b.steady=null;b.helm=b.rudder;
  if(s.mode==='berth'&&sim.mooring?.work)sim.mooring.work.pilotSecured=true;
  sim.lastPilot={interventions:s.interventions,aborted:s.aborted,log:s.log};
  delete sim.automatic;
}
export function setAutomatic(sim,mode){
  if(!pilotOptions(sim).includes(mode))return false;
  if(mode==='manual'){manualControl(sim);return true;}
  if(sim.automatic?.mode===mode&&!sim.automatic.hold)return true;
  const b=sim.own,heading=wrap(b.heading/rad),knots=b.spec.squareRig&&b.rig?.mode==='sail'?Math.max(0,b.speed/KNOT):indicated(b);
  delete sim.pilotNotice;
  const resume=mode==='berth'?berthResume(sim):null;
  if(resume&&!resume.ok){
    manualControl(sim,false);
    sim.pilotRefusal=resume;
    return false;
  }
  manualControl(sim,false);
  b.steady=b.counter=b.trial=b.result=null;b.routeSpeed=false;
  if(mode==='berth')sim.berthVisit=true;
  else if(mode==='route'||mode==='avoid')delete sim.berthVisit;
  sim.automatic={mode,stage:mode,course:heading,speed:knots,targetHeading:heading,targetKnots:knots,
    next:null,reason:['保針','Heading hold'],danger:null,due:0,aborted:0,interventions:0,log:[],
    ...sim.lastPilot,...resume,enteredAt:sim.time,
    start:{x:b.x,z:b.z,speed:b.speed,heading:b.heading,helm:b.helm,rudder:b.rudder,throttle:b.throttle}};
  delete sim.lastPilot;
  return true;
}
// Ease into the new orders without touching the physical blade or RPM.
// The normal actuator, shaft and hydrodynamic lags continue independently.
export function blendOrders(sim,dt){
  const s=sim.automatic,b=sim.own;
  if(!s||b.docking||sim.mooring||s.done||s.hold)return;
  const t=sim.time-s.enteredAt;
  const start=s.start;
  const last=s.blade??start.rudder;
  b.rudder=s.blade=clip(b.rudder,last-4*dt,last+4*dt);
  if(t>=4)return;
  if(s.mode!=='hold'){
    const mix=clip(t/4,0,1);
    b.throttle=start.throttle+(b.throttle-start.throttle)*mix;
  }
}
// Only rejoin downstream. Reject an intercept through dry land, outside
// the exercise bounds or across the divider. Check each hull footprint.
function rejoin(sim,b,point){
  const distance=metres(b,point),heading=Math.atan2(point.x-b.x,b.z-point.z);
  if(Math.abs(error((heading-b.heading)/rad))>80||distance>3200)return false;
  const steps=Math.max(1,Math.ceil(distance/35));
  for(let j=1;j<=steps;j++){
    const k=j/steps,p={x:b.x+(point.x-b.x)*k,z:b.z+(point.z-b.z)*k,heading,speed:b.speed};
    if(!safeWater(sim,b,p,4))return false;
    if(!sim.west){
      const area=zone(p);
      if(area.id){
        if(area.id!=='uraga'||area.north===southbound(sim)||sim.trip?.exited)return false;
      }else{
        const gate=entranceInfo(p);
        if(!gate.southOfGate)return false;
        if(!sim.trip?.pilotApproach&&sim.mode!=='inbound'&&!southbound(sim))return false;
        if(gate.section&&gate.east===southbound(sim))return false;
      }
    }
  }
  return true;
}
// Project onto the active leg, then walk the connected polyline to pick
// an aim point. Never jump to another arm of a hairpin when rejoining.
function aimPoint(b,path,i,lead){
  let a=path[i-1],q=path[i],len=metres(a,q)||1;
  const along=clip(((b.x-a.x)*(q.x-a.x)+(b.z-a.z)*(q.z-a.z))/len,0,len);
  const off=Math.hypot(b.x-a.x-(q.x-a.x)*along/len,b.z-a.z-(q.z-a.z)*along/len);
  let d=along+Math.max(lead,off*2.2);
  while(d>len&&i<path.length-1){
    d-=len;a=q;q=path[++i];len=metres(a,q)||1;
  }
  const f=Math.min(d/len,1);
  return {off,point:{x:a.x+(q.x-a.x)*f,z:a.z+(q.z-a.z)*f}};
}
function guide(sim,s,path){
  const b=sim.own,v=sim.west,i=clip(v?.nav.i??nearestLeg(b,path),1,path.length-1);
  const part=v?.route.iseFerry,leg=part===183?i:part===184?19-i:part===185?i+11:13-i;
  const approach=part&&(leg<=5||leg>=13);
  const lead=part?(leg<=5?120:leg>=13?185:245):v?150:460;
  const scale=clip(turningRadius(b.spec,b.speed)/(b.spec.length*1.8),.84,1.26);
  const {off,point}=aimPoint(b,path,i,lead*scale);
  const ref=courseOf(path[i-1],path[i]),dir=courseOf(b,point);
  // Measured motion relative to the commanded hull axis includes wind
  // drift, current and sideslip. Fade correction as steerage falls away.
  const sideways=(sim.groundVx||0)*Math.cos(b.heading)+(sim.groundVz||0)*Math.sin(b.heading);
  const drift=clip(Math.atan2(sideways,Math.max(2,b.speed))/rad,-14,14);
  const correction=clip(error(dir-ref),-29,29);
  s.course=wrap(ref+correction-drift-clip(b.yawRate/rad*1.2,-3,3));
  s.next=i;s.offset=off;s.distance=metres(b,path[i]);
  const out=off>(v?155:260);
  if(out||Math.abs(error(dir-b.heading/rad))>80){
    if(!rejoin(sim,b,point)){
      s.blocked=true;s.speed=0;s.stage='wait';s.course=wrap(b.heading/rad);
      s.reason=['合流経路を確保できず・停止指令','No clear intercept · stop ordered'];
      return;
    }
    s.intercept={...point};
  }else s.intercept=null;
  s.blocked=false;
  const cruise=!v?11.7:part?(leg===1||leg===18?5:leg<=4||leg>=14?8:leg<=6||leg===13?11:part>=185?13:16.3):
    (i===1||i>=path.length-2?4:9);
  const under=depthAt(unproject(b));
  s.speed=Math.min(cruise,b.spec.maxKnots,v?.speedLimit??Infinity,
    sim.crossing?.stop?0:sim.crossing?.reason||(under!=null&&under<b.spec.draft*1.35)?5:Infinity,out?6:Infinity);
  s.stage=out?'rejoin':approach?'approach':'route';
  s.reason=out?['横偏位大・減速して合流','Off track · slow to rejoin']:
    !v&&sim.trip?.pilotApproach?['水先人乗船地点から浦賀南口へ','Pilot station to south entrance']:
    !v&&sim.mode==='inbound'&&!sim.trip?.entered?['E線から浦賀南口へ','Line E to south entrance']:
    !v&&sim.trip?.exited?['浦賀南口からE線へ','South entrance to Line E']:
    approach?['港口・減速','Harbour approach']:['航路に追従','Following track'];
}
export function stepAutomatic(sim,dt){
  const s=sim.automatic,b=sim.own;
  if(!s)return;
  if(sim.departure||sim.mooring?.work?.release!=null){manualControl(sim,false);return;}
  if(s.done)return;
  if(sim.anchor||sim.tender||sim.rescue||sim.ocean?.pilot||sim.crossing?.stop||
    (s.mode!=='berth'&&(sim.mooring||b.docking||sim.west?.arrived))){
    manualControl(sim,false);return;
  }
  if(sim.time>=s.due){
    s.due=sim.time+1;
    if(s.mode!=='hold'&&s.mode!=='berth'){
      const path=track(sim);
      if(!path){commandSpeed(b,0);manualControl(sim,false);return;}
      guide(sim,s,path);
    }
    if(s.mode==='berth'){s.course=s.targetHeading;s.speed=s.targetKnots;}
    s.danger=s.mode==='avoid'||s.mode==='berth'?assessTraffic(sim,s):null;
    const d=s.danger??s.standOn;
    if(s.mode!=='berth'){
      s.targetHeading=wrap(d?.heading??s.course);
      s.targetKnots=clip(d?.knots??s.speed,0,s.speed);
      if(d)s.reason=d.reason;

      if(b.spec.squareRig&&b.rig){
        if(s.mode==='hold')s.windCourse??=s.targetHeading;
        const aimed=s.mode==='hold'?s.windCourse:s.targetHeading;
        s.targetHeading=wrap(windLeg(sim,aimed*rad,null,b.speed)/rad);
        if(b.rig.mode!=='steam'){
          b.routeSpeed=false;
          const drive=adjustCanvas(sim,s.targetKnots);
          s.engineKnots=drive;
          s.reason=b.rig.assist?['機走補助','Engine assist']:b.rig.tack?['間切り','Tacking']:['帆走・風向追従','Sailing'];
          if(s.mode==='hold')commandSpeed(b,drive);
        }else delete s.engineKnots;
      }
      b.steady={target:s.targetHeading,holding:false};
    }
    if(d){
      const prev=s.log.at(-1);
      if(!prev||prev.target!==d.target||sim.time-prev.at>=5||prev.emergency!==d.emergency||prev.phase!==d.phase||prev.role!==d.role){
        const abort=s.mode==='berth';
        s.log.push({at:sim.time,...d,turn:abort?0:d.turn,knots:abort?0:s.targetKnots,
          reduction:abort?s.speed:s.speed-s.targetKnots,action:abort?'hold':d.role==='stand-on'?'keep':'avoid'});
        if(s.log.length>720)s.log.shift();
      }
    }
  }
  if(s.mode==='berth'){
    autoBerth(sim,s,dt);
    if(sim.mooring?.work)sim.mooring.work.pilotSecured=true;
  }
  else if(s.mode!=='hold'){
    // Large ships can coast past a slower vessel even on a small
    // ahead order. Brake below the cap before resuming ahead power.
    const d=s.danger,brake=s.targetKnots===0?b.speed>KNOT:
      !!d&&d.reduction>0&&!d.through&&b.speed/KNOT>s.targetKnots+1.2;
    commandSpeed(b,brake?-Math.min(3,b.spec.reverseKnots):(s.engineKnots??s.targetKnots));
  }
}
