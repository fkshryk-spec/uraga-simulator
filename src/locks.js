import {project} from './coordinates.js';
import {KNOT,setCruise} from './dynamics.js';

// One compressed sequence per flight, irrespective of its number of chambers.
const duration=12;
const rad=Math.PI/180;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function offset(p,l){
  const x=p.x-l.x,z=p.z-l.z;
  return {along:x*l.sin-z*l.cos,side:x*l.cos+z*l.sin};
}

export function prepareLocks(v,startIndex){
  v.locks=v.route.chart.locks.map(info=>{
    const angle=info.heading*rad;
    const l={...info,...project(info.lon,info.lat),sin:Math.sin(angle),cos:Math.cos(angle)};
    // Find the downstream gate in the ordered path. Geographic proximity
    // alone cannot distinguish a ship on the lake from a ship at sea.
    const x=l.x+l.totalLength/2*l.sin,z=l.z-l.totalLength/2*l.cos;
    let best=Infinity;
    for(const [i,p] of v.path.entries()){
      const d=Math.hypot(x-p.x,z-p.z);
      if(d<best){best=d;l.exitIndex=i;}
    }
    return l;
  });
  v.nextLock=v.locks.filter(l=>l.exitIndex<=startIndex).length;
  v.waterLevel=v.locks[v.nextLock-1]?.to??0;
  v.lock=null;
}

function board(sim){
  const {west:v,own:b}=sim;
  const l=v.locks[v.nextLock];
  if(!l||sim.anchor||b.speed<=0)return false;
  const {along,side}=offset(b,l);
  const remaining=-l.totalLength/2-along;
  const angle=b.heading-l.heading*rad;
  if(remaining<0||remaining>b.spec.length/2+130||Math.abs(side)>55||Math.cos(angle)<.7)return false;
  v.lock={index:v.nextLock,step:0,progress:0,elapsed:0,
    along,side,angle:Math.atan2(Math.sin(angle),Math.cos(angle)),
    knots:b.speed/KNOT,throttle:b.throttle};
  setCruise(b,0);
  return true;
}

function position(b,l,along,side=0,angle=0){
  b.x=l.x+along*l.sin+side*l.cos;
  b.z=l.z-along*l.cos+side*l.sin;
  b.heading=l.heading*rad+angle;
}

// Release only after the stern has cleared the last gate.
const release=(b,l)=>l.totalLength/2+b.spec.length/2+24;
export function skipLock(sim){
  const {west:v,own:b}=sim;
  if(!v?.lock||sim.ended)return false;
  const state=v.lock,l=v.locks[state.index];
  position(b,l,release(b,l));
  setCruise(b,state.knots);
  b.throttle=state.throttle;
  v.nextLock=state.index+1;
  v.waterLevel=l.to;
  v.lock=null;
  sim.cog=l.heading;
  sim.groundSpeed=Math.abs(b.speed);
  sim.refreshAt=sim.scanAt=0;
  return true;
}

export function stepLock(sim,dt){
  const {west:v,own:b}=sim;
  if(!v.lock&&!board(sim))return false;
  const state=v.lock,l=v.locks[state.index];
  state.elapsed+=dt;
  if(state.elapsed>=duration-1e-9)return skipLock(sim);
  const phase=state.elapsed*l.steps/duration;
  const i=state.step=Math.floor(phase),p=state.progress=phase-i;
  const spacing=l.totalLength/l.steps;
  const entry=(i-l.steps/2)*spacing,centre=entry+spacing/2;
  const begin=i===0?state.along:entry;
  const end=i===l.steps-1?release(b,l):entry+spacing;
  const along=p<.4?mix(begin,centre,ease(p/.4)):mix(centre,end,ease((p-.8)/.2));
  // Remove residual offset and yaw before the bow passes the first sill.
  const approach=Math.max(1,-l.totalLength/2-b.spec.length/2-state.along);
  const remaining=1-ease((along-state.along)/approach);
  position(b,l,along,state.side*remaining,state.angle*remaining);
  v.waterLevel=mix(l.from,l.to,(i+ease((p-.4)/.4))/l.steps);
  return true;
}
