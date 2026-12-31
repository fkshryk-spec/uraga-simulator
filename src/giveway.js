import {METRES_PER_YARD} from './units.js';
import {routes,zone} from './zones.js';
import {oysterStatus} from './oysters.js';
import {queueResponse,checkWhistle} from './whistle-response.js';
import {whistleAt} from './whistle.js';
import {arrivalFactor,adjustKurushima} from './voyage.js';
import {helmStep,limitedOrder} from './contact-helm.js';
import {safeWater} from './traffic-water.js';
import {hopperCloses} from './harbour-works.js';
export const WATCH_RANGE=1000*METRES_PER_YARD; // advisory distance in metres, not a legal threshold

// A blast can draw a pleasure craft or exercise fishing boat's attention. It does not
// grant priority or command a manoeuvre. Propagation uses the same wall
// clock as the audible blast and chart wavefront, even at high time scales.
export function signalTraffic(sim,nowMs=performance.now()){
  const heard=[];
  let reach=0,small=0,fishing=0;
  for(const t of sim.traffic){
    if(!t.active)continue;
    const sound=whistleAt(sim.own,t);
    if(!sound.audible)continue;
    reach++;
    heard.push([t,sound.delay]);
    if(!t.fishingRun&&(sim.own.spec.length<50 || t.spec.model!=='pleasure' ||
       (t.aisType!=null && t.aisType!==37) || t.spec.length>=20 ||
       t.line || t.wait>0 || t.speed*(t.giveWayFactor??1)<.1))continue;
    t.hornArrivalMs=Math.min(t.hornArrivalMs??Infinity,nowMs+1000*sound.delay);
    if(t.fishingRun)fishing++;
    else small++;
  }
  queueResponse(sim,nowMs,heard);
  return {reach,small,fishing};
}

const R=Math.PI/180, aft=-Math.sin(22.5*R);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const sides=routes.map(route=>({
  id:route.id,shared:route.shared,
  edges:route.ring.map((a,i)=>{
    const b=route.ring[(i+1)%route.ring.length];
    const dx=b.x-a.x,dz=b.z-a.z;
    return {a,dx,dz,len:Math.hypot(dx,dz),gate:route.gates.includes(i),
      side:!route.gates.includes(i)&&route.shared!==i};
  })
}));
const uraga=sides.find(route=>route.id==='uraga');

// Distances along the projected track, in metres. The shared Uraga–Nakanose
// segment and the end gates are not transverse entry or exit edges.
function boundary(p,ux,uz,edges,after=0){
  let hit=null;
  for(const edge of edges){
    const {a,dx,dz}=edge,det=ux*dz-uz*dx;
    if(Math.abs(det)<1e-8)continue;
    const x=a.x-p.x,z=a.z-p.z;
    const along=(x*dz-z*dx)/det,f=(x*uz-z*ux)/det;
    if(along>=after&&f>=0&&f<=1&&(!hit||along<hit.d))hit={d:along,edge};
  }
  return hit;
}

function crossing(a){
  const {boat:b,area,ux,uz,speed}=a;
  if(b.track||speed<.1)return null;
  if(area.id){
    // Once committed, continue across instead of waiting in the fairway.
    if(b.crossingPlan?.route===area.id)return {...b.crossingPlan,inside:true};
    if(area.crossing||Math.abs(area.along)<Math.sin(15*R))
      return {route:area.id,inside:true};
    return null;
  }
  let plan=null;
  for(const {id,edges} of sides){
    const hit=boundary(b,ux,uz,edges);
    if(!hit||!hit.edge.side||hit.d>Math.max(300,speed*55)||(plan&&hit.d>=plan.entry))continue;
    // A timetable bend before the edge invalidates straight-line extrapolation.
    if(b.line&&b.line.some(p=>(p.d-b.d)*b.dir>0&&(p.d-b.d)*b.dir<hit.d))continue;
    const {dx,dz,len}=hit.edge;
    const across=(ux*dz-uz*dx)/len;
    const oblique=Math.abs(across)<Math.cos(15*R);
    let heading=null;
    // A clear crossing intention can be squared up before entering. A fixed
    // route or a shallow-angle incursion must wait outside instead.
    if(!b.line&&Math.abs(across)>=Math.cos(45*R)&&Math.abs(across)<Math.cos(2*R))
      heading=Math.atan2(dz*Math.sign(across),dx*Math.sign(across));
    const x=heading==null?ux:Math.sin(heading),z=heading==null?uz:-Math.cos(heading);
    const entry=heading==null?hit:boundary(b,x,z,edges);
    const exit=entry&&boundary(b,x,z,edges,entry.d+.1);
    const blocked=(oblique&&heading==null)||!entry?.edge.side||!exit?.edge.side;
    plan={route:id,entry:entry?.d??hit.d,exit:exit?.d,heading,blocked,inside:false};
  }
  return plan;
}

function contact(boat,sim){
  const player=boat===sim.own;
  const area=player?sim.zone??zone(boat):boat.line?zone(boat):boat.zone??zone(boat);
  const h=player?boat.heading:(boat.baseHeading??boat.heading);
  const speed=boat.wait>0?0:boat.speed;
  const vx=Math.sin(h)*speed+(player?sim.current?.vx||0:0);
  const vz=-Math.cos(h)*speed+(player?sim.current?.vz||0:0);
  const s=Math.hypot(vx,vz);
  const a={boat,area,speed:s,ux:s?vx/s:Math.sin(h),uz:s?vz/s:-Math.cos(h)};
  const plan=crossing(a);
  a.player=player;
  if(!player&&plan?.heading!=null){
    a.ux=Math.sin(plan.heading);a.uz=-Math.cos(plan.heading);
  }
  a.plan=plan;
  const v=boat.voyage,route=v?.path[v.i].edge.route;
  a.narrow=sim.west&&(route||player&&sim.west.tide?.inRoute&&'kurushima');
  a.follows=area.wrong||plan?null:(area.id&&!area.crossing&&Math.abs(area.along)>.70?area.id:null);
  if(!player&&v?.id==='yokosuka'&&v.path[v.i].edge.id==='yos'&&area.id==='uraga'){
    a.follows=null;
    a.plan={route:area.id,inside:true,leaving:true};
  }
  // Include an approaching end-gate arrival when deciding whether there
  // will be a safe gap on the far side of the route.
  if(!area.id&&!plan&&!a.follows&&s>.1){
    for(const route of sides){
      const hit=boundary(boat,a.ux,a.uz,route.edges);
      if(hit?.edge.gate&&hit.d<=120*s&&
        Math.abs(a.ux*hit.edge.dz-a.uz*hit.edge.dx)>.7*hit.edge.len){
        a.follows=route.id;
        break;
      }
    }
  }
  if(area.id==='uraga'&&boat.spec.length>=200&&area.north&&(area.index===uraga.shared||a.follows==='uraga')){
    const hit=boundary(boat,a.ux,a.uz,uraga.edges);
    a.joining=hit?.edge===uraga.edges[uraga.shared]&&hit.d<=120*s;
  }
  const factor=boat.giveWayFactor??1;
  a.stopped=s<.1||boat.voyage?.arrived;
  a.factor=factor;
  a.vx=a.ux*s*factor;a.vz=a.uz*s*factor;
  return a;
}

// Relative motion on the ground plane, distances in metres. Evaluate a
// proposed speed, including the free-running speed before resuming a voyage.
function closest(x,z,vx,vz){
  const vv=vx*vx+vz*vz;
  const seconds=vv<1e-8?0:Math.max(0,-(x*vx+z*vz)/vv);
  return {range:Math.hypot(x,z),distance:Math.hypot(x+seconds*vx,z+seconds*vz),seconds};
}
function encounter(a,b,alerted=false){
  const x=b.boat.x-a.boat.x,z=b.boat.z-a.boat.z;
  const d2=x*x+z*z,near=d2<=WATCH_RANGE*WATCH_RANGE+1e-5;
  const lane=!!a.plan&&a.plan.route===b.follows;
  const joining=b.joining&&a.boat.spec.length<200||
    !!a.boat.voyage?.joiningLane&&!b.boat.voyage?.joiningLane&&
    (b.player||b.boat.voyage?.path[b.boat.voyage.i]?.edge.id===a.boat.voyage.joiningLane);
  const lengths=a.boat.spec.length+b.boat.spec.length;
  const ahead=x*a.ux+z*a.uz,starboard=z*a.ux-x*a.uz;
  const alignment=a.ux*b.ux+a.uz*b.uz;
  const usual=lane&&!a.plan.inside?Math.min(720,a.plan.exit/a.speed+30):
    a.boat.spec.length>=200?205:a.boat.spec.length>=80?145:120;
  const horizon=near?Math.max(usual,alignment>.8?600:235):alerted&&!a.plan?.inside?Math.max(usual,180):usual;
  const clearance=lane||joining?.72*lengths+75:.5*lengths+(near?Math.min(110,24+.21*lengths):15);
  if(!near&&d2>((a.speed+b.speed)*horizon+clearance)**2)return null;
  const c=closest(x,z,b.vx-a.ux*a.speed,b.vz-a.uz*a.speed);
  const actual=closest(x,z,b.vx-a.vx,b.vz-a.vz);
  const risk=(rule,target)=>({rule,target,b,actual,projected:c});
  const d=c.range;
  const forward=-(x*b.ux+z*b.uz);
  const stopDist=.5*lengths+Math.max(30,a.speed*(a.boat.spec.length>120?18:9));
  // Risk of imminent collision takes priority even for a stand-on vessel.
  // Do not brake in front of an overtaker or for an already yielding ship.
  const emergency=near&&actual.seconds>0&&actual.seconds<Math.min(42,7+.09*lengths)&&
    actual.distance<.5*lengths+8&&ahead>0&&b.factor>.82&&
    b.boat!==a.boat&&alignment<.8;
  if(b.player&&a.boat.voyage&&ahead<aft*d&&alignment>.95&&actual.seconds>0&&actual.seconds<85&&actual.distance<.37*lengths&&d<WATCH_RANGE)return risk('emergency',1);
  if(!near&&d<WATCH_RANGE+Math.min(520,a.speed*48)&&alignment>.96&&ahead>0&&!b.stopped&&
    a.boat.voyage&&Math.abs(starboard)<Math.max(60,.4*lengths)&&b.vx*a.ux+b.vz*a.uz<a.speed-.2)
    return risk('following',Math.min(.99,Math.max(0,(b.vx*a.ux+b.vz*a.uz)/a.speed+(d-WATCH_RANGE)/800)));
  if(near&&ahead>0&&Math.abs(starboard)<Math.max(32,.65*(a.boat.spec.beam+b.boat.spec.beam)+18)
     &&(b.stopped||alignment>.94&&forward<aft*d)&&!lane&&!joining){
    const forwardSpeed=Math.max(0,b.vx*a.ux+b.vz*a.uz);
    if(b.stopped)return risk('stopped',clamp((ahead-stopDist)/Math.max(150,a.speed*55),0,.85));
    if(forwardSpeed<a.speed-.001){
      const allowed=clamp((ahead-.5*lengths-34)/Math.max(55,a.speed*14),0,1);
      const spacing=a.boat.voyage?clamp(1-(WATCH_RANGE-d)/2000,.57,1):1;
      return risk('overtaking',spacing*allowed*forwardSpeed/a.speed);
    }
  }
  if(c.seconds<=0||c.seconds>horizon||c.distance>clearance)return emergency?risk('emergency',0):null;
  if(joining)return risk('junction',0);
  if(lane)return risk('route',0);
  if(b.stopped)return ahead>0?risk('stopped',0):null;
  if(a.joining&&b.boat.spec.length<200)return emergency?risk('emergency',0):null;
  if(a.follows&&(b.plan?.route===a.follows||
    (b.area.id===a.follows&&!b.follows)))return emergency?risk('emergency',0):null;
  if(forward<aft*d){
    const follow=Math.max(0,(b.vx*a.ux+b.vz*a.uz)/a.speed);
    return risk('overtaking',Math.min(.98,follow));
  }
  if(ahead<aft*d)return null;
  if(alignment<-Math.cos(15*R)&&ahead>Math.cos(10*R)*d)
    return risk('head-on',near?.65:.85);
  if(starboard>0){
    // Seek a passing-astern speed, falling back to stop when no slower
    // speed leaves adequate clearance. Relative velocity uses this snapshot.
    let target=0;
    if(near&&!a.plan){
      for(const f of [.75,.55,.35,.15]){
        const trial=closest(x,z,b.vx-a.ux*a.speed*f,b.vz-a.uz*a.speed*f);
        if(trial.distance>clearance+20){target=f;break;}
      }
    }
    return risk('crossing',target);
  }
  return emergency?risk('emergency',0):null;
}

// A temporary starboard leg must fit inside water and the assigned side.
// Fixed ferry routes do not move sideways.
function turnRight(a,sim){
  if(a.plan||a.boat.line)return null;
  const heading=Math.atan2(a.ux,-a.uz)+(a.area.id||a.narrow?16:25)*R;
  // Probe the achievable turn instead of a ray at the final heading.
  // The prediction runs on a copy, preserving measured course and yaw.
  const {x,z,spec,curvature}=a.boat;
  const p={x,z,spec,curvature,speed:a.speed,heading:a.boat.heading};
  const step=Math.max(35,a.speed*10)/10;
  for(let i=1;i<=6;i++){
    for(let j=0;j<10;j++){
      helmStep(p,step,limitedOrder(p,heading,step));
      p.x+=step*Math.sin(p.heading);p.z-=step*Math.cos(p.heading);
    }
    if(!safeWater(sim,a.boat,p))return null;
    const at=zone(p);
    if(at.id!==a.area.id||at.id&&at.north!==a.area.north)return null;
  }
  return heading;
}
function shoreline(t,sim){
  const {coast}=sim;
  if(!coast?.ground||t.line||t.speed<.1)return 1;
  // Follow the short tangent of the present turn; look farther ahead only
  // on a straight leg. Never move a report to a different initial position.
  const seconds=Math.max(12,Math.min(42,t.spec.length*.20));
  const reach=Math.max(32,t.speed*seconds);
  for(const f of [.25,.5,.75,1]){
    const p={x:t.x+t.dx*seconds*f,z:t.z+t.dz*seconds*f,heading:t.heading,spec:t.spec};
    if(!safeWater(sim,t,p))return f*reach<Math.max(20,t.speed*7)?0:Math.max(0,f-.3);
  }
  return 1;
}
function alertPlayer(sim,own,other){
  const x=other.boat.x-own.boat.x,z=other.boat.z-own.boat.z;
  if(x*x+z*z>WATCH_RANGE*WATCH_RANGE+1e-5)return;
  const cpa=closest(x,z,other.vx-own.vx,other.vz-own.vz);
  // Leave a wider berth for fishing gear. This is an exercise prompt only.
  const gear=other.boat.fishingRun&&cpa.range<460&&cpa.seconds>0;
  if(!gear&&(cpa.seconds<=0||cpa.seconds>400||cpa.distance>.75*(own.boat.spec.length+other.boat.spec.length)+65))return;
  if(sim.contactAlert?.seconds<=cpa.seconds)return;
  const role=encounter(own,other);
  sim.contactAlert={...cpa,id:other.boat.id,name:other.boat.name,rule:role?.rule??'stand-on'};
}
export function planTraffic(sim,dt,nowMs){
  sim.giveWayIn=(sim.giveWayIn??0)-dt;
  if(sim.giveWayIn>0)return;
  sim.giveWayIn+=1;
  sim.contactAlert=null;
  if(!sim.traffic.length)return;
  const own=contact(sim.own,sim),contacts=[own];
  for(const t of sim.traffic)if(t.active){
    if(sim.west&&t.voyage?.kura)adjustKurushima(t,sim);
    if(t.voyage?.joiningLane&&!t.voyage.merge)t.voyage.joiningLane=null;
    const b=contact(t,sim);contacts.push(b);
    alertPlayer(sim,own,b);
  }
  // Same read-only velocity snapshot for every pair. No update to own ship.
  for(let i=1;i<contacts.length;i++){
    const a=contacts[i],t=a.boat,plan=a.plan;
    t.giveWayTo=null;t.closestApproach=null;
    if(t.hornArrivalMs!=null && (nowMs??performance.now())>=t.hornArrivalMs){
      t.watchOwnUntil=sim.time+180;
      delete t.hornArrivalMs;
    }
    const diversion=t.whistleLeg||t.whistleDue!=null?checkWhistle(sim,a,nowMs??performance.now()):null;
    if(t.speed<.1){t.giveWayRule=null;continue;}
    t.crossingPlan=plan;
    t.giveWayHeading=plan?.heading??null;
    let target=arrivalFactor(t),rule=target<1?'arrival':null,chosen=null;
    if(plan?.blocked){target=0;rule='oblique';}
    else for(const b of contacts){
      if(a===b)continue;
      const risk=encounter(a,b,b.player && sim.time<t.watchOwnUntil);
      if(!risk||risk.target>target||risk.target===target&&chosen&&risk.projected.seconds>=chosen.projected.seconds)continue;
      if(t.workDistance!=null&&sim.trafficScene==='works'&&risk.rule==='stopped'&&
         b.speed===0&&!hopperCloses(t,b.boat))continue;
      if(risk.rule==='head-on'||risk.rule==='emergency'&&risk.target===1){
        const heading=turnRight(a,sim);
        if(heading!=null)t.giveWayHeading=heading;
        else if(risk.rule==='head-on')risk.target=0;
      }
      target=risk.target;rule=risk.rule;chosen=risk;
    }
    if(plan?.inside&&rule!=='emergency'&&!plan.leaving)target=Math.max(.65,target);
    if(sim.west&&t.speed>3.09&&oysterStatus(t)?.warning){
      const wake=3.08666/t.speed;
      if(wake<target){target=wake;rule='wake';chosen=null;}
    }
    const land=shoreline(t,sim);
    if(land<target){rule='coast';target=land;chosen=null;}
    if(chosen){
      const b=chosen.b;
      t.giveWayTo=b.player?'自船':b.boat.name||String(b.boat.id);
      t.closestApproach=chosen.actual;
    }
    if(diversion!=null&&!plan&&(!rule||chosen?.b.player&&rule!=='emergency')){
      t.giveWayHeading=diversion;t.giveWayTo='自船';rule='whistle';
      target=Math.min(land,arrivalFactor(t));
    }
    const current=t.giveWayFactor??1;
    const braking=rule==='emergency'||rule==='coast'?.18:plan?.inside?.035:
      plan?Math.max(.09,a.speed/Math.max(1,plan.entry-t.spec.length/2-20)):
      clamp(2.1/Math.max(t.spec.length,1),.014,.10);
    t.giveWayFactor=t.voyage?.arrived?0:clamp(target,current-braking,current+Math.min(.05,1.7/Math.max(1,t.spec.length)));
    t.giveWayRule=rule;
  }
}
