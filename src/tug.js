// Civil harbour assistance for the simulator only. Speed bands, timing,
// mass fallback and hydrodynamic coefficients below are modelling choices.
import {KNOT} from './dynamics.js';
import {zone} from './zones.js';

// [key, transverse sign (starboard positive), forward arm/L, ja, en]
export const tugSlots=[
  ['pb',-1,.40,'左舷船首','Port bow'],['sb',1,.40,'右舷船首','Starboard bow'],
  ['pm',-1,0,'左舷中央','Port midships'],['sm',1,0,'右舷中央','Starboard midships'],
  ['pa',-1,-.40,'左舷船尾','Port quarter'],['sa',1,-.40,'右舷船尾','Starboard quarter'],
  ['aft',0,-.50,'船尾後方','Astern']
];
export const tugLevels=['OMEGA','DEAD SLOW','SLOW','HALF','FULL','MAX FULL'];
// Approximate multipliers supplied with the simulator brief. Static tonnes-force.
const fraction=[.13,.27,.54,.79,1,1.08];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function civilTugs(sim){
  return !['mikasa','kurofune'].includes(sim?.own?.spec?.appearance)&&['container','tanker','cargo','passenger'].includes(sim?.own?.spec?.model)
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
// Offsets in ship coordinates. The tug's bow points at the assisted hull.
// The aft tug can only pull along the centreline.
export function tugPoint(spec,t){
  const side=t.side,arm=t.arm*spec.length;
  const sx=side*spec.beam*.5,sz=-arm;
  const stand=18+t.gap;
  return {sx,sz,x:sx+side*stand,z:sz+(side?0:stand),arm};
}
function overLand(sim,t){
  if(!sim.coast?.ground)return false;
  const b=sim.own,h=b.heading,c=Math.cos(h),s=Math.sin(h);
  const {x,z}=tugPoint(b.spec,t);
  const p={x:b.x+c*x-s*z,z:b.z+s*x+c*z,heading:h-t.side*Math.PI/2,spec:{length:36,beam:10}};
  return sim.coast.outside?.(p)||sim.coast.ground(p);
}
export function tugOrder(sim,slot,mode,level=2){
  const state=tugState(sim);
  const deny=msg=>{state.result=msg;return false;};
  const t=state.boats.find(b=>b.slot===slot);
  if(mode==='release'){
    if(!t)return false;
    state.boats=state.boats.filter(item=>item!==t);
    state.result='released';return true;
  }
  if(mode==='stop'&&t){
    t.mode='stop';t.delay=0;t.reply='stop';state.result='';return true;
  }
  const block=tugBlock(sim);
  if(block)return deny(block);
  if(mode==='call'){
    const loc=tugSlots.find(p=>p[0]===slot);
    if(t||!loc||state.boats.length>=3)return deny('limit');
    const candidate={slot,side:loc[1],arm:loc[2],level:2,mode:'stop',reply:'approach',
      gap:65,phase:'approach',rig:2,delay:0,force:0,tension:0};
    if(overLand(sim,candidate)||overLand(sim,{...candidate,gap:30})||overLand(sim,{...candidate,gap:0}))return deny('shore');
    candidate.id=[1,2,3].find(i=>!state.boats.some(a=>a.id===i));
    state.boats.push(candidate);state.result='';return true;
  }
  if(!t||!['push','pull'].includes(mode)||!Number.isInteger(level)||level<0||level>=fraction.length)return false;
  if(!t.side&&mode==='push')return deny('brake');
  if(t.mode!=='stop'&&t.mode!==mode)return deny('reverse');
  if(t.mode==='stop'&&Math.abs(t.force)>.25&&Math.sign(t.force)!==(mode==='push'?1:-1))return deny('residual');
  t.mode=mode;t.level=level;t.delay=1;t.reply='ordered';state.result='';return true;
}
// Send a coordinated pair of orders. Validate the entire pair on a copy
// first. No single tug changes mode when a STOP or a connection is missing.
export function turnWithTugs(sim,dir,level){
  const st=tugState(sim),pair=[st.boats.find(t=>t.arm>0),st.boats.find(t=>t.arm<0&&t.side)];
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
export function tugStep(sim,dt){
  const state=sim.tugs;
  if(!state||!civilTugs(sim)||sim.ended||!(dt>0))return;
  const b=sim.own,spec=b.spec,kt=Math.abs(b.speed)/KNOT;
  state.sideForce=0;state.moment=0;state.axial=0;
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
    if(release){state.boats=[];state.result=release;state.level=0;state.remaining=4;}
  }else state.level=0;
  for(const t of state.boats){
    // A simulated approach along a single assigned station, not a tug
    // route planner. Orders can be queued while preparing the line.
    if(t.phase==='approach'){
      t.gap=Math.max(12,t.gap-3.5*dt);
      if(t.gap<=12){t.phase='rig';if(t.mode==='stop')t.reply='rig';}
      continue;
    }
    if(t.phase==='rig'){
      t.rig-=dt;
      if(t.rig<=0){t.phase='ready';if(t.mode==='stop')t.reply='ready';}
      continue;
    }
    t.delay=Math.max(0,t.delay-dt);
    const targetGap=t.mode==='push'?0:t.mode==='pull'?20:t.gap;
    if(t.delay<=0)t.gap+=clamp(targetGap-t.gap,-2.5*dt,2.5*dt);
    const ready=t.delay<=0&&Math.abs(t.gap-targetGap)<.001;
    const capacity=t.mode==='push'?57:t.mode==='pull'?-53:0;
    const requested=ready?capacity*fraction[t.level]*efficiency(kt):0;
    t.force+=(requested-t.force)*(-Math.expm1(-dt/(t.mode==='stop'?.75:3)));
    if(Math.abs(t.force)<.001)t.force=0;
    if(ready&&t.mode!=='stop')t.reply=t.mode;
    t.tension=Math.max(0,-t.force);
    const lateral=-t.side*t.force;
    state.sideForce+=lateral;
    state.moment+=lateral*t.arm*spec.length;
    if(!t.side)state.axial+=t.force;
  }
  const mass=spec.displacementTons??spec.length*spec.beam*(sim.draft??spec.draft??8)*.72*1.025;
  const old=state.sway;
  state.sway+=(9.80665*state.sideForce/(1.75*mass)-old*(.009+.024*Math.abs(old)))*dt;
  if(!state.boats.length&&Math.abs(state.sway)<.00001)state.sway=0;
  const shift=(old+state.sway)*.5*dt;
  const yaw=9.80665*state.moment/(1.45*mass*(.255*spec.length)**2)*dt;
  b.yawRate+=yaw;b.heading+=yaw*dt*.5;
  const dv=9.80665*state.axial/(mass*1.08)*dt;
  b.speed+=dv;
  b.x+=Math.cos(b.heading)*shift+Math.sin(b.heading)*dv*dt*.5;
  b.z+=Math.sin(b.heading)*shift-Math.cos(b.heading)*dv*dt*.5;
}
