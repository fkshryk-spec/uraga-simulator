// Civil harbour assistance for the simulator only. Speed bands, timing,
// mass fallback and hydrodynamic coefficients below are modelling choices.
import {KNOT} from './dynamics.js';
import {zone} from './zones.js';

// Estimated reinforced stations on the parallel body, not the stem or
// transom. [key, transverse sign (+ stbd), forward arm/L, ja, en].
export const tugSlots=[
  ['pb',-1,.30,'左舷船首','Port bow'],['sb',1,.30,'右舷船首','Starboard bow'],
  ['pm',-1,0,'左舷中央','Port midships'],['sm',1,0,'右舷中央','Starboard midships'],
  ['pa',-1,-.30,'左舷船尾','Port quarter'],['sa',1,-.30,'右舷船尾','Starboard quarter'],
  ['aft',0,-.50,'船尾後方','Astern'],['fore',0,.50,'船首前方','Ahead']
];
export const tugMethods={
  head:['頭付け','Bow on',['pb','sb','pm','sm','pa','sa']],
  hook:['フック引き','Stern hook',['fore','aft']],
  along:['横だき','Alongside',['pm','sm']],
  rudder:['かじ船','Steering tug',['aft']]
};
export const tugMethod=t=>t.method??(t.side?'head':'hook');
export const tugLevels=['OMEGA','DEAD SLOW','HALF','79%','FULL','MAX FULL'];
// Approximate multipliers supplied with the simulator brief. Static tonnes-force.
const fraction=[.13,.27,.50,.79,1,1.08];
const maxSpeed=6*KNOT;
export function bollardPull(kind,mode,level=4){
  const rated=kind==='rudder'?53:kind==='along'?(mode==='push'?42:35):
    mode==='push'?57:53;
  return mode==='stop'?0:rated*fraction[level];
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function civilTugs(sim){
  return !sim?.own?.spec?.naval&&!sim?.own?.spec?.military&&!['historic132','kurofune'].includes(sim?.own?.spec?.appearance)&&['container','tanker','cargo','passenger'].includes(sim?.own?.spec?.model)
    &&sim.own.spec.length>=50;
}
export function tugState(sim){
  return sim.tugs??={boats:[],sway:0,level:0,remaining:4,sideForce:0,moment:0,axial:0,
    result:'',vectors:true,serial:0,check:0};
}
function inRoute(sim){
  return sim.west?!!sim.west.tide?.inRoute:!!(sim.zone?.id||zone(sim.own).id);
}
export function tugBlock(sim){
  if(!civilTugs(sim)||sim.ended)return 'type';
  if(sim.anchor)return 'anchor';
  if(inRoute(sim))return 'route';
  if(Math.abs(sim.own.speed)>4*KNOT)return 'speed';
  return '';
}
// Metres in own-ship axes (+x starboard, -z ahead). yaw is a Three.js
// rotation from the tug's -z bow. Shore checks and tow leads use this pose.
export function tugPoint(spec,t){
  const arm=t.arm*spec.length,sx=t.side*spec.beam*.5,sz=-arm;
  const method=tugMethod(t),angle=t.angle||0,stand=18+t.gap;
  if(method==='along'){
    // Slight toe-in. Leave room for the forward fender at the inner rail.
    const yaw=t.side*.095;
    return {sx,sz,x:sx+t.side*(6.45+t.gap),z:sz,arm,yaw};
  }
  if(method==='hook'){
    const ahead=arm>0;
    return {sx,sz,x:sx,z:sz+(ahead?-stand:stand),arm,yaw:ahead?0:Math.PI};
  }
  if(method==='rudder')return {sx,sz,x:sx+Math.sin(angle)*stand,z:sz+Math.cos(angle)*stand,arm,yaw:angle};
  return {sx,sz,x:sx+t.side*stand,z:sz,arm,yaw:t.side*Math.PI/2};
}
function overLand(sim,t){
  if(!sim.coast?.ground)return false;
  const b=sim.own,h=b.heading,c=Math.cos(h),s=Math.sin(h);
  const {x,z,yaw}=tugPoint(b.spec,t);
  const p={x:b.x+c*x-s*z,z:b.z+s*x+c*z,heading:h-yaw,spec:{length:36,beam:10}};
  return sim.coast.outside?.(p)||sim.coast.ground(p);
}
export function tugReleaseBlock(sim,t){
  const d=sim.departure;
  if(d&&d.phase!=='checks'&&d.phase!=='select'&&!d.clear&&t.side===-d.side&&t.arm)return 'departing';
  if(t.phase==='ready'&&(t.mode!=='stop'||Math.abs(t.force)>.25||t.tension>.25))return 'loaded';
  return '';
}
function pose(b,t){
  const {x,z,yaw}=tugPoint(b.spec,t),c=Math.cos(b.heading),s=Math.sin(b.heading);
  return {x:b.x+c*x-s*z,z:b.z+s*x+c*z,heading:b.heading-yaw};
}
// Include the mothership's advance, drift and local turning velocity
// in the 6 kt limit. If even tracking a fixed station is impossible,
// release rather than drawing a tug being dragged faster than it can go.
function travel(b,t,dt,gap=t.gap,angle=t.angle){
  const prev=t.pose??pose(b,t),limit=maxSpeed*dt;
  const distance=p=>Math.hypot(p.x-prev.x,p.z-prev.z);
  const from=t.gap,turn=t.angle||0;
  const at=f=>{
    t.gap=from+(gap-from)*f;
    t.angle=turn+((angle||0)-turn)*f;
    return pose(b,t);
  };
  let dest=at(1);
  if(distance(dest)>limit){
    if(distance(at(0))>limit+1e-8)return false;
    let lo=0,hi=1;
    for(let i=0;i<12;i++){
      const f=(lo+hi)*.5;
      if(distance(at(f))>limit)hi=f;else lo=f;
    }
    dest=at(lo);
  }
  t.speed=distance(dest)/dt;t.pose=dest;
  return true;
}
// Towline off. The tug leaves in world coordinates, never moving with
// its former charge. It no longer counts for force or departure checks.
function castOff(sim,t){
  const state=sim.tugs,b=sim.own;
  const p=t.pose??pose(b,t),c=Math.cos(b.heading),s=Math.sin(b.heading);
  const dx=t.side||0,dz=t.side?0:-Math.sign(t.arm);
  (state.leaving??=[]).push({...t,phase:'leaving',pose:p,force:0,tension:0,speed:0,
    vx:c*dx-s*dz,vz:s*dx+c*dz,travelled:0});
}
function withdraw(sim,dt){
  const st=sim.tugs;
  if(!st.leaving?.length)return;
  st.leaving=st.leaving.filter(t=>{
    t.speed=Math.min(2.75,t.speed+dt*.52);
    const step=dt*t.speed;
    t.travelled+=step;t.pose.x+=t.vx*step;t.pose.z+=t.vz*step;
    if(t.travelled>=62)return false;
    const p={...t.pose,spec:{length:36,beam:10}};
    return !sim.coast?.outside?.(p)&&!sim.coast?.ground?.(p);
  });
}
export function tugOrder(sim,slot,mode,level=2,method=slot==='aft'||slot==='fore'?'hook':'head'){
  const state=tugState(sim);
  const deny=msg=>{state.result=msg;return false;};
  const t=state.boats.find(b=>b.slot===slot);
  if(mode==='release'){
    if(!t)return false;
    const blocked=tugReleaseBlock(sim,t);
    if(blocked)return deny(blocked);
    castOff(sim,t);
    state.boats=state.boats.filter(item=>item!==t);
    state.result='released';return true;
  }
  if(mode==='stop'&&t){
    t.mode='stop';t.delay=0;t.checkBow=false;t.reply='stop';state.result='';return true;
  }
  const block=tugBlock(sim);
  if(block)return deny(block);
  if(mode==='call'){
    const loc=tugSlots.find(p=>p[0]===slot);
    if(t||!loc||state.boats.length>=3)return deny('limit');
    if(state.leaving?.some(q=>q.slot===slot))return deny('leaving');
    if(!tugMethods[method]?.[2]?.includes(slot))return deny('station');
    if(loc[1]&&state.boats.some(q=>q.side===loc[1]&&
      (method==='along'||tugMethod(q)==='along')&&Math.abs(loc[2]-q.arm)*sim.own.spec.length<24))return deny('crowded');
    const candidate={slot,method,angle:0,side:loc[1],arm:loc[2],level:2,mode:'stop',reply:'approach',
      gap:60,phase:'approach',rig:2,delay:0,force:0,tension:0,speed:0};
    for(let gap=candidate.gap;gap>=0;gap-=5)if(overLand(sim,{...candidate,gap}))return deny('shore');
    candidate.pose=pose(sim.own,candidate);
    candidate.id=[1,2,3].find(i=>!state.boats.some(a=>a.id===i)&&!state.leaving?.some(a=>a.id===i));
    if(!candidate.id)return deny('leaving');
    state.boats.push(candidate);state.result='';return true;
  }
  if(!t||!['push','pull','brake','check'].includes(mode)||!Number.isInteger(level)||level<0||level>=fraction.length)return false;
  const kind=tugMethod(t);
  if(kind==='head'&&!tugMethods.head[2].includes(t.slot))return deny('station');
  if(kind==='hook'&&mode!=='pull')return deny('brake');
  if(mode==='brake'&&kind!=='rudder')return deny('station');
  const checkBow=mode==='check';
  if(checkBow){
    if(kind!=='head'||slot!=='sb')return deny('station');
    mode='push';
  }
  if(t.mode!=='stop'&&t.mode!==mode)return deny('reverse');
  if(t.mode==='stop'&&Math.abs(t.force)>.25&&
    (kind==='rudder'||Math.sign(t.force)!==(mode==='push'?1:-1)))return deny('residual');
  if(t.mode!==mode||t.level!==level||!!t.checkBow!==checkBow){
    t.mode=mode;t.level=level;t.checkBow=checkBow;
    t.delay={head:1,hook:1.6,along:1.2,rudder:1.8}[kind];t.reply='ordered';
  }
  state.result='';return true;
}
// Optional assistance for an inbound port-side berth. No autonomous
// docking or engine orders. Leave the assisted bow on the open-water side.
export function checkPortBow(sim,level=2){
  if(sim.berthFace?.side===1){tugState(sim).result='otherSide';return false;}
  if(!tugState(sim).boats.some(t=>t.slot==='sb')&&!tugOrder(sim,'sb','call',level,'head'))return false;
  return tugOrder(sim,'sb','check',level);
}
// Send a coordinated pair of orders. Validate the entire pair on a copy
// first. No single tug changes mode when a STOP or a connection is missing.
export function turnWithTugs(sim,dir,level){
  const st=tugState(sim),pair=[st.boats.find(t=>t.arm>0&&t.side),st.boats.find(t=>t.arm<0&&t.side)];
  if(pair.some(t=>!t)||Math.abs(dir)!==1){st.result='pair';return false;}
  const orders=pair.map(t=>[t.slot,t.side*t.arm*dir<0?'push':'pull',level]);
  const trial={...sim,tugs:{...st,boats:st.boats.map(t=>({...t}))}};
  for(const op of orders)if(!tugOrder(trial,...op)){st.result=trial.tugs.result;return false;}
  for(const op of orders)tugOrder(sim,...op);
  return true;
}
function efficiency(kt){
  if(kt<=2)return 1;
  if(kt<3)return 1-.15*(kt-2);
  return clamp(.85-.2*(kt-3),0,1);
}
// The vector shown over the water must agree with the physical force.
export function tugForce(t){
  switch(tugMethod(t)){
    case 'hook':return {lateral:0,axial:t.arm>0?-t.force:t.force};
    case 'along':return {lateral:-t.side*t.force*Math.sin(.095),axial:t.force*Math.cos(.095)};
    case 'rudder':return {lateral:t.force*Math.sin(t.angle||0),axial:-t.force*Math.cos(t.angle||0)};
    default:return {lateral:-t.side*t.force,axial:0};
  }
}
export function tugStep(sim,dt){
  const state=sim.tugs;
  if(!state||!civilTugs(sim)||sim.ended||!(dt>0))return;
  const b=sim.own,spec=b.spec,kt=Math.abs(b.speed)/KNOT;
  const mass=spec.displacementTons??spec.length*spec.beam*(sim.draft??spec.draft??8)*.72*1.025;
  const inertia=1.45*mass*(.255*spec.length)**2;
  state.sideForce=0;state.moment=0;state.axial=0;
  withdraw(sim,dt);
  if(state.boats.length){
    state.level=kt>4?2:kt>2.5?1:0;
    state.remaining=state.level===2?Math.max(0,state.remaining-dt):4;
    state.check-=dt;
    let release='';
    if(kt>6||state.remaining<1e-8)release='automatic';
    else if(sim.anchor)release='anchor';
    else if(inRoute(sim))release='route';
    else if(state.check<=0){
      state.check=.25;
      if(state.boats.some(t=>overLand(sim,t)))release='shore';
    }
    if(release){
      for(const t of state.boats)castOff(sim,t);
      state.boats=[];state.result=release;state.level=0;state.remaining=4;
    }
  }else state.level=0;
  for(let i=state.boats.length-1;i>=0;i--){
    const t=state.boats[i];
    const advance=(gap,angle)=>{
      if(travel(b,t,dt,gap,angle))return true;
      castOff(sim,t);state.boats.splice(i,1);state.result='automatic';return false;
    };
    // A simulated approach along a single assigned station, not a tug
    // route planner. Orders can be queued while preparing the line.
    if(t.phase==='approach'){
      if(!advance(Math.max(12,t.gap-3*dt)))continue;
      if(t.gap<=12){t.phase='rig';if(t.mode==='stop')t.reply='rig';}
      continue;
    }
    if(t.phase==='rig'){
      if(!advance())continue;
      t.rig-=dt;
      if(t.rig<=0){t.phase='ready';if(t.mode==='stop')t.reply='ready';}
      continue;
    }
    t.delay=Math.max(0,t.delay-dt);
    const kind=tugMethod(t),idle=t.mode==='stop';
    const targetGap=idle?t.gap:kind==='hook'?36:kind==='rudder'?19:
      kind==='along'||t.mode==='push'?0:20;
    const angle=kind==='rudder'&&!idle?(t.mode==='brake'?0:t.mode==='push'?.78:-.78):t.angle||0;
    if(!advance(t.delay>0?t.gap:t.gap+clamp(targetGap-t.gap,-2.5*dt,2.5*dt),
      kind==='rudder'&&t.delay<=0?t.angle+clamp(angle-t.angle,-.22*dt,.22*dt):t.angle))continue;
    const ready=t.delay<=0&&Math.abs(t.gap-targetGap)<.001&&Math.abs((t.angle||0)-angle)<.001;
    const signed=kind==='rudder'||t.mode==='push'?1:-1;
    let requested=ready?signed*bollardPull(kind,t.mode,t.level)*efficiency(kt):t.delay>0?t.force:0;
    if(!idle&&!ready&&t.delay<=0)t.reply=t.mode==='pull'?'payOut':'closing';
    if(t.checkBow){
      // Limit the corrective moment to positive yaw already present under
      // reverse thrust. Gain and maximum TF are simulator settings.
      const astern=b.docking?b.docking.actual?.main<-.02:b.throttle<0;
      const counter=astern&&sim.berthFace?.side!==1?
        Math.max(0,b.yawRate)*inertia/(2.8*9.80665*t.arm*spec.length):0;
      requested=Math.min(requested,counter);
    }
    const tau=(idle||t.checkBow&&requested<t.force) ? .75 : 3;
    t.force+=(requested-t.force)*(-Math.expm1(-dt/tau));
    if(Math.abs(t.force)<.001)t.force=0;
    if(ready&&!idle)t.reply=t.checkBow?(requested?'checking':'waiting'):t.mode;
    t.tension=kind==='rudder'?Math.abs(t.force):kind==='along'?0:Math.max(0,-t.force);
    const {lateral,axial}=tugForce(t);
    state.sideForce+=lateral;
    state.moment+=lateral*t.arm*spec.length-axial*t.side*spec.beam*.5;
    state.axial+=axial;
  }
  // Approach and load the towline while secured. The mooring solver
  // receives the forces; the free-running integrator must not move twice.
  if(sim.mooring){state.sway=0;return;}
  const old=state.sway;
  state.sway+=(9.80665*state.sideForce/(1.75*mass)-old*(.009+.024*Math.abs(old)))*dt;
  if(!state.boats.length&&Math.abs(state.sway)<.00001)state.sway=0;
  const shift=(old+state.sway)*.5*dt;
  const yaw=9.80665*state.moment/inertia*dt;
  b.yawRate+=yaw;b.heading+=yaw*dt*.5;
  const dv=9.80665*state.axial/(mass*1.08)*dt;
  b.speed+=dv;
  b.x+=Math.cos(b.heading)*shift+Math.sin(b.heading)*dv*dt*.5;
  b.z+=Math.sin(b.heading)*shift-Math.cos(b.heading)*dv*dt*.5;
}
