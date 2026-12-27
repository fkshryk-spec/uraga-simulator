import {gridDepth,soundings} from './depth.js';
import {unproject} from './coordinates.js';
import {availableSpace} from './limits.js';

// A missing AIS draught is estimated from hull size and the broad vessel class.
// Never overwrite the AIS panel's original report.
export function trafficDraft(spec){
  if(Number.isFinite(spec.draft)&&spec.draft>0)return spec.draft;
  const ratio=spec.model==='tanker'?.055:spec.model==='passenger'?.032:
    ['utility','fishing','pleasure'].includes(spec.model)?.085:.047;
  return Math.min(21,Math.max(.65,Math.min(spec.length*ratio,spec.beam*.48)));
}

export function safeWater(sim,t,point,pad=0){
  const {coast}=sim,spec=t.spec;
  const x=point.x,z=point.z,heading=point.heading??t.heading;
  const {length,beam}=spec;
  if(!Number.isFinite(x+z+heading+length+beam))return false;
  const p={x,z,heading,spec:pad?{length:length+2*pad,beam:beam+2*pad}:spec};
  if(coast?.outside?.(p)||coast?.ground?.(p)||coast?.inland?.(x,z))return false;
  const fore=length/2+pad,side=beam/2+pad;
  const edge=coast?.bounds?availableSpace(p,coast.bounds,coast.closed)<fore+side:!!coast?.outside;
  // No GEBCO soundings were shipped with the overseas or Irago/Tsugaru
  // charts. There the game corridor, coastline, and hard limits apply.
  const depth=(!sim.west?.route?.chart||sim.own?.chartKey==='bay')&&Number.isFinite(sim.epoch);
  if(!edge&&!depth)return true;
  const c=Math.cos(heading),s=Math.sin(heading),draft=trafficDraft(spec);
  const epoch=sim.epoch+(sim.time??0)*1000;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const a={x:x+fore*i*s+side*j*c,z:z-fore*i*c+side*j*s};
    if(edge&&coast.outside(a))return false;
    if(!depth)continue;
    const pos=unproject(a);
    // Only near the draught threshold is the full tide and dredging model
    // necessary. Avoid nine tide interpolations per probe in deep water.
    const raw=gridDepth(pos);
    if(raw!=null&&raw<draft+5&&soundings(pos,epoch,draft).depth<draft)return false;
  }
  return true;
}

// Check a swept hull ahead of the next few substeps. Include space for the
// outer corner during a turn and invalidate on a course change or rewind.
const windows=new WeakMap();
export function safeAdvance(sim,t,travel){
  const a=windows.get(t);
  if(a&&a.coast===sim.coast&&sim.time>=a.time&&sim.time-a.time<1&&
    Math.hypot(t.x-a.x,t.z-a.z)+travel+t.spec.length*Math.abs(t.heading-a.heading)*.55<a.pad)return true;
  const pad=Math.max(2,Math.min(8,t.speed),travel+.05);
  if(safeWater(sim,t,t,pad)){
    windows.set(t,{coast:sim.coast,time:sim.time,x:t.x,z:t.z,heading:t.heading,pad});
    return true;
  }
  const end={x:t.x+travel*Math.sin(t.heading),z:t.z-travel*Math.cos(t.heading)};
  return safeWater(sim,t,end);
}
