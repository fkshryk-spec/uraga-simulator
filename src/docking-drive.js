import {shaftFit,coupled,propFlow,brakeForces,helmForce} from './shaft-flow.js';
import {ferryCpp,ferryBlade} from './ferry-cpp.js';
import {KNOT,rudderRange} from './dynamics.js';
import {localThrusters,releaseLines} from './coastal-berth.js';
import {screwProfile,walkFactor,washFactor} from './harbour-force.js';

// Independent low-speed port controls. RPM, torque arms, motor lag and hull
// response are simulation estimates; these values do not alter sea trials.
const pi180=Math.PI/180;
const clip=(x,b=1)=>Math.min(b,Math.max(-b,x));
const follow=(x,target,dt,tau)=>x+(target-x)*(-Math.expm1(-dt/tau));
const slew=(x,target,dt,rate)=>x+clip(target-x,dt*rate);
const square=x=>x*Math.abs(x);
const groups={
  cadetGinga:['single',150],cadetSeiun:['single',150],
  jetfoil30:['jet',2060],
  transport120:['twin',170],ferry73:['twin',195],ferry:['twin',210],ferry144:['twin',150],bunker95:['twin',190],patrol428:['twin',275],roro:['twin',135],cable:['twin',165],
  ferry145:['singleDual',145],ferry224:['pod',120,130],izu118:['pod',155,165],
  cargoFerry121:['single',170],container:['single',100],container364:['single',80],container400:['single',76],
  tanker:['single',100],lng:['single',85],bulk190:['single',100],cape290:['single',80],pctc:['single',95]
};
// Trial fits only. Neither two shafts nor a military hull implies two
// independent rudders. Leave single-rudder and pod vessels on their own gear.
const unassistedTwins={
  cadetNippon:170,cadetKaiwo:170,
  escort:180,escort197:150,escort248:135,escort150:180,escort161:165,escort133:185,transport80:180,opv90:180,lha257:130,escort190:150,usCruiser:155,icebreaker:110
};
export const DOCK_ENTRY_KT=6;
export function dockingGear(spec){
  if(!spec||spec.cutter||spec.coastal499)return null;
  const id=spec.appearance??spec.model;
  if(spec.guardType){
    const jet=spec.pitch==='jet';
    return {...screwProfile(spec),jetGroups:jet,kind:jet?'jet':'twin',linked:!jet,brakes:false,bow:spec.bowJet,stern:false,
      rpm:jet?1850:spec.length>90?155:320,podRpm:0,maxRudder:rudderRange(spec)};
  }
  if(id==='ferry199'||id==='cruise230'){
    const fit=screwProfile(spec);
    return {...fit,bow:true,stern:fit.kind==='twin',maxRudder:fit.pitch==='pod'?0:rudderRange(spec)};
  }
  if(Object.hasOwn(unassistedTwins,id)){
    return {kind:'twin',linked:spec.squareRig||coupled(spec),brakes:shaftFit(spec),bow:false,stern:false,maxRudder:rudderRange(spec),
      ...screwProfile(spec),rpm:unassistedTwins[id],podRpm:0};
  }
  if(!Object.hasOwn(groups,id)){
    // Historic twins with fixed-pitch screws: independent shafts, common
    // helm. No extra jets, brakes or independent rudder fittings inferred.
    const fit=screwProfile(spec);
    if(!spec.twinShaft||fit?.pitch!=='FPP')return null;
    return {...fit,kind:'twin',linked:true,brakes:false,bow:false,stern:false,
      maxRudder:rudderRange(spec),rpm:spec.maxKnots>25?250:125,podRpm:0};
  }
  const [kind,rpm,podRpm=0]=groups[id];
  return {kind,bow:true,stern:id!=='patrol428'&&id!=='bunker95'&&id!=='ferry73'&&id!=='transport120'&&(kind==='twin'||kind==='singleDual'),maxRudder:kind==='pod'?0:rudderRange(spec),
    ...screwProfile(spec),
    rpm:id==='tanker'&&spec.length>300?75:rpm,podRpm};
}
export const dockingActive=sim=>!!sim?.own?.docking;
const controls={
  jet:['port','starboard','rudder','bow'],
  twin:['bow','stern','port','starboard','portRudder','starboardRudder'],
  pod:['bow','main','pod','podAngle'],
  electric:['bow','port','starboard','portPodAngle','starboardPodAngle'],
  singleDual:['bow','stern','main','rudder'],
  single:['bow','main','rudder']
};
const podAngle=key=>key==='podAngle'||key.endsWith('PodAngle');
const isAngle=key=>key==='rudder'||key.endsWith('Rudder')||podAngle(key);
function blank(gear){
  return Object.fromEntries(controls[gear.kind].filter(key=>gear[key]!==false).map(key=>[key,0]));
}
export function stopActuators(b){
  b.throttle=b.thrust=b.portThrust=b.starboardThrust=b.shaft=b.starboardShaft=0;
  b.pivot=b.neutralTime=b.starboardNeutralTime=b.helm=b.rudder=b.rudderVelocity=0;
  b.counter=b.steady=null;b.routeSpeed=false;
}
export function resetDocking(b){
  const d=b.docking;
  if(!d)return;
  stopActuators(b);
  delete d.target;
  d.order=blank(d);d.actual=blank(d);
  d.jet={bow:0,stern:0};
  d.sway=b.harbourSway=b.actualRudder=0;d.powered=false;
}
export function setDocking(sim,on){
  const b=sim.own;
  if(!on){
    if(b.docking){b.harbourSway=b.docking.sway;stopActuators(b);delete b.docking;}
    return true;
  }
  const gear=dockingGear(b.spec);
  if(!gear||sim.anchor||sim.ended||sim.atPark||sim.west?.lock||
     !(Math.abs(b.speed)<=DOCK_ENTRY_KT*KNOT))return false;
  if(b.docking)return true;
  if(sim.ocean)sim.ocean.pilot=sim.ocean.fast=false;
  stopActuators(b);
  const {kind}=gear,order=blank(gear),actual=blank(gear);
  if(kind==='twin')actual.portRudder=actual.starboardRudder=b.actualRudder;
  if(kind==='single'||kind==='singleDual'||kind==='jet')actual.rudder=b.actualRudder;
  if(kind==='pod'||kind==='electric')b.actualRudder=0;
  b.docking={...gear,order,actual,sway:b.harbourSway||0,powered:false,jet:{bow:0,stern:0},...localThrusters(b,sim)};
  return true;
}
// Motor orders are signed fractions. Positive thrusters push their end of
// the ship to starboard. Positive helm/pod angles turn the bow to starboard.
export function dockingOrder(sim,changes){
  const d=sim.own.docking;
  if(!d||sim.anchor||sim.ended||sim.west?.lock||!changes)return false;
  const entries=Object.entries(changes);
  if(!entries.length||entries.some(([k,v])=>!Number.isFinite(v)||
    !(Object.hasOwn(d.order,k)||k==='rudder'&&d.kind==='twin')))return false;
  if(d.linked&&changes.portRudder!=null&&changes.starboardRudder!=null&&changes.portRudder!==changes.starboardRudder)return false;
  if(['port','starboard'].some(k=>sim.own[k+'Locked']&&changes[k]))return false;
  if(sim.berthing?.pushStart!=null&&entries.some(([k,v])=>v!==d.order[k])){
    delete sim.berthing.pushStart;sim.tieSince=null;
  }
  delete d.target;
  for(const [key,value] of entries){
    const x=clip(value,podAngle(key)?180:isAngle(key)?d.maxRudder:1);
    if((key==='rudder'||d.linked&&key.endsWith('Rudder'))&&d.kind==='twin')d.order.portRudder=d.order.starboardRudder=x;
    else d.order[key]=x;
  }
  d.powered=Object.keys(d.order).some(key=>!isAngle(key)&&d.order[key]!==0);
  if(d.powered&&sim.mooring)releaseLines(sim);
  return true;
}
// Looking down with the bow up, + is a trailing edge toward starboard.
// Presets only move the helm orders. Each blade still has to slew.
export function rudderPreset(sim,mode){
  const d=sim?.own?.docking;
  if(d?.kind!=='twin'||d.linked&&mode!=='parallel'||!['v','open','parallel'].includes(mode))return false;
  const angle=Math.min(35,d.maxRudder);
  const port=mode==='v'?angle:mode==='open'?-angle:0;
  return dockingOrder(sim,{portRudder:port,starboardRudder:port===0?0:-port});
}
function motors(d,p,dt){
  const a=d.actual,o=d.order;
  for(const key of controls[d.kind]){
    if(!Object.hasOwn(o,key))continue;
    if(podAngle(key)){
      const diff=(o[key]-a[key]+540)%360-180,travel=dt*(d.podRate??9);
      let angle=a[key]+clip(diff===-180&&o[key]>a[key]?180:diff,travel);
      if(angle>180)angle-=360;
      if(angle< -180)angle+=360;
      a[key]=Math.abs(diff)<=travel?o[key]:angle;
    }else if(isAngle(key))a[key]=slew(a[key],o[key],dt,p.rudderRate||3);
    else if(key==='bow'||key==='stern'){
      // Motor lag is independent of the reduction in force on the hull.
      d.jet[key]=follow(d.jet[key],o[key],dt,d.jetLag??1.25);
      if(Math.abs(d.jet[key])<1e-6&&o[key]===0)d.jet[key]=0;
      a[key]=d.jet[key]*d.gain;
    }else{
      const tau=key==='pod'?(d.podLag??1.8):(d.motorLag??Math.max(1.8,Math.min(8,p.thrustLag*.42)));
      a[key]=follow(a[key],o[key],dt,tau);
    }
    if(Math.abs(a[key])<1e-6&&o[key]===0)a[key]=0;
  }
}
// Body axes in metres: ahead along -Z, starboard along +X, yaw clockwise.
// Forces per unit mass and moments about the hull centre. No yaw impulse
// for equal transverse jets, or surge for opposed equal shaft settings.
export function dockingStep(b,dt,waveDrag=0,currentGradient=0,sim){
  const d=b.docking,p=b.spec,L=p.length,v=b.speed;
  Object.assign(d,localThrusters(b,sim));
  if(d.target)stationKeeping(b,sim,dt);
  motors(d,p,dt);
  const a=d.actual,pair=d.kind==='twin',pod=d.kind==='pod';
  const scale=Math.sqrt(145/L),drive=.058*scale*(d.driveScale??1);
  // For a published transverse rating use tf/t × g at rest. The 25% added mass is an estimate.
  const jet=p.bowThrusterTf&&p.displacementTons?p.bowThrusterTf*9.80665/(1.25*p.displacementTons):.018*scale*(d.jetScale??1);
  const arm=.4*L;
  const span=p.twinShaft?.spacingM??p.beam*.44;
  let lateral=jet*((a.bow??0)+(a.stern??0));
  let moment=jet*arm*(d.jet.bow-d.jet.stern)*d.yawGain;
  let surge=0;
  if(d.kind==='jet'){
    // Bucket direction reverses thrust without reversing the pump.
    // Both deflectors follow the common helm. No screw walk or prop wash.
    const angle=a.rudder*pi180,port=.5*square(a.port),stbd=.5*square(a.starboard);
    const side=-drive*(port+stbd)*Math.sin(angle);
    surge=(port+stbd)*Math.cos(angle);
    lateral+=side;
    moment+=drive*(port-stbd)*Math.cos(angle)*span*.5-.44*L*side;
    b.actualRudder=a.rudder;
    b.helm=b.rudder=d.order.rudder;
  }else if(d.kind==='electric'){
    // Each pod supplies half the rated thrust. Its lateral component acts
    // aft of centre, its axial component at half the shaft spacing.
    const left=a.portPodAngle*pi180,right=a.starboardPodAngle*pi180;
    const port=.5*square(a.port),stbd=.5*square(a.starboard);
    const fp=port*Math.cos(left),fs=stbd*Math.cos(right);
    const side=-drive*(port*Math.sin(left)+stbd*Math.sin(right));
    surge=fp+fs;
    lateral+=side;
    moment+=drive*(fp-fs)*span*.5-.44*L*side;
    b.actualRudder=0;
  }else if(pod){
    const angle=a.podAngle*pi180,forward=.6*square(a.main),aft=.4*square(a.pod);
    const side=-drive*aft*Math.sin(angle);
    surge=forward+aft*Math.cos(angle);
    lateral+=side;moment-=.44*L*side;
    b.actualRudder=0;
  }else{
    const port=square(pair?a.port:a.main),stbd=pair?square(a.starboard):port;
    const left=pair?a.portRudder:a.rudder,right=pair?a.starboardRudder:a.rudder;
    b.actualRudder=(left+right)*.5;
    b.helm=b.rudder=pair?(d.order.portRudder+d.order.starboardRudder)*.5:d.order.rudder;
    surge=(port+stbd)*.5;
    moment+=drive*(port-stbd)*span*.25;
    const u=Math.sin(left*pi180),w=Math.sin(right*pi180);
    // Resolve the common ahead component separately. With opposed shafts
    // only the ahead blade gets wash, retaining the calibrated V-helm model.
    const ahead=Math.min(Math.max(0,port),Math.max(0,stbd));
    const wash=(Math.max(0,port)-ahead)*u+(Math.max(0,stbd)-ahead)*w;
    const normal=.5*washFactor(d)*ahead;
    surge-=normal*(u*u+w*w);
    const inflow=square(v/(5*KNOT))*(u+w);
    let side=-drive*(normal*(u*Math.cos(left*pi180)+w*Math.cos(right*pi180))+.24*wash+.085*inflow);
    if(ferryCpp(p)){
      // Per-rudder share of the equivalent area. Only the corresponding
      // propeller supplies an ahead race, even with the rudders linked.
      const force=pair?(ferryBlade(b,'port',dt,a.port,left)+
        ferryBlade(b,'starboard',dt,a.starboard,right))/2:ferryBlade(b,'main',dt,a.main,left);
      // Opposed screws interact across the stern. Retain the 144 m
      // split-power trial fit as an estimated reduction in lateral force.
      side=-force*(pair&&port*stbd<0?.615:1);
    }else if(d.brakes){
      const brake=brakeForces(b);
      surge+=brake.surge/drive;moment+=brake.moment;
      side=-(helmForce(p,propFlow(b,'port',dt,a.port),left,d.sway)+
        helmForce(p,propFlow(b,'starboard',dt,a.starboard),right,d.sway))*.55;
    }
    lateral+=side;moment-=.42*L*side;
    if(pair&&port*stbd<0){
      // In a crab away from the backing side, that propeller's side jet
      // interacts with crossflow at the hull. Estimate the extra stern
      // force, not a prescribed sway or yaw. Use through-water motion.
      const backing=Math.max(0,-port)-Math.max(0,-stbd);
      const cross=Math.max(0,clip((d.sway+(b.windSway||0))*Math.sign(backing)/.12));
      const assists=(d.pitch==='CPP')===(d.rotation==='inward');
      const slip=drive*backing*cross*(assists?.031:-.031);
      lateral+=slip;moment-=.4*L*slip;
    }
    if(!pair){
      const walk=drive*port*walkFactor(d,port<0);
      lateral+=walk;moment-=.4*L*walk;
    }
  }
  const drag=v/(KNOT*(v<0?3.5:5));
  b.thrust=surge;
  b.speed+=dt*drive*(surge-(.29*drag+.71*square(drag))*(1+waveDrag));
  const oldYaw=b.yawRate,prev=d.sway;
  const tau=14/scale,inertia=(L*.25)**2;
  b.yawRate=follow(oldYaw,currentGradient+tau*moment/inertia,dt,tau);
  d.sway=follow(prev,13*lateral,dt,13);
  const turn=.5*(oldYaw+b.yawRate)*dt,course=b.heading+.5*turn;
  const forward=.5*(b.speed+v)*dt,side=.5*(prev+d.sway)*dt;
  b.x+=Math.sin(course)*forward+Math.cos(course)*side;
  b.z+=-Math.cos(course)*forward+Math.sin(course)*side;
  b.heading+=turn;
}

// Position and heading feedback, with bounded motor outputs. There is no
// position reset. A strong cross-current can exceed the available authority.
export function toggleDps(sim){
  const b=sim?.own,d=b?.docking;
  if(!d?.dpsCapable||sim.mooring||sim.anchor||sim.ended)return false;
  if(d.target){resetDocking(b);return true;}
  if(Math.abs(b.speed)>KNOT)return false;
  d.target={x:b.x,z:b.z,heading:b.heading};return true;
}
function stationKeeping(b,sim,dt){
  const d=b.docking,p=d.target,a=d.actual,o=d.order;
  const dx=p.x-b.x,dz=p.z-b.z,c=Math.cos(b.heading),s=Math.sin(b.heading);
  const h=p.heading-b.heading,angle=Math.atan2(Math.sin(h),Math.cos(h));
  const flow=sim?.driftOff?null:sim?.current;
  const fx=flow?.vx||0,fz=flow?.vz||0;
  // Desired accelerations in the vessel frame and desired yaw moment / LOA.
  const surge=.094*(clip((dx*s-dz*c)*.045,.65)-b.speed-fx*s+fz*c);
  const across=clip((dx*c+dz*s)*.043,.52)-(b.windSway||0)-fx*c-fz*s;
  const sway=across/13+.11*(across-d.sway);
  const moment=230/16*(.005*angle-.112*b.yawRate);
  const jet=.018*Math.sqrt(145/230)*d.jetScale;
  const bow=clip((moment+.44*sway)/.84/jet/Math.max(.1,d.yawGain));
  const aft=clip(sway-jet*bow*d.gain,.044);
  const f=clip(surge,.048);
  const magnitude=Math.hypot(f,aft);
  const sign=f<0?-1:1;
  const set=magnitude<.00012?a.portPodAngle:Math.atan2(-aft*sign,f*sign)/pi180;
  const align=Math.max(0,Math.cos((a.portPodAngle-set)*pi180));
  o.port=o.starboard=sign*Math.sqrt(clip(magnitude/(.058*Math.sqrt(145/230)*d.driveScale)))*align;
  o.bow=bow;o.portPodAngle=o.starboardPodAngle=set;
  d.powered=true;
}
