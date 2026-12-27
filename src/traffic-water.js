import {gridDepth,soundings} from './depth.js';
import {project,unproject} from './coordinates.js';
import {availableSpace} from './limits.js';
// Index projected edges once. A hull sweep only inspects the narrow strip
// through the current sample, not every vertex of a long shipping lane.
const fairwayIndex=new WeakMap();
function withinFairway(channels,x,z){
  if(!fairwayIndex.has(channels)){
    const index=channels.map(ring=>{
      const rows=new Map();
      let a=project(...ring.at(-1));
      for(const point of ring){
        const b=project(...point);
        if(a.z!==b.z){
          const edge={a,b,slope:(b.x-a.x)/(b.z-a.z)};
          const last=Math.floor(Math.max(a.z,b.z)/300);
          for(let k=Math.floor(Math.min(a.z,b.z)/300);k<=last;k++){
            if(!rows.has(k))rows.set(k,[]);
            rows.get(k).push(edge);
          }
        }
        a=b;
      }
      return rows;
    });
    fairwayIndex.set(channels,index);
  }
  const k=Math.floor(z/300);
  for(const rows of fairwayIndex.get(channels)){
    const edges=rows.get(k);
    if(!edges)continue;
    let inside=false;
    for(const {a,b,slope} of edges){
      if((a.z>z)!==(b.z>z)&&x<a.x+slope*(z-a.z))inside=!inside;
    }
    if(inside)return true;
  }
  return false;
}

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
  const chart=sim.west?.route?.chart;
  const channels=chart?.fairwayDepth&&chart.channels;
  if(!edge&&!depth&&!channels)return true;
  const c=Math.cos(heading),s=Math.sin(heading),draft=trafficDraft(spec);
  // A conservative game mask. Unknown water outside the charted channels
  // must not become a deep-water shortcut for an autonomous vessel.
  if(channels&&draft>chart.fairwayDepth)return false;
  const epoch=sim.epoch+(sim.time??0)*1000;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const a={x:x+fore*i*s+side*j*c,z:z-fore*i*c+side*j*s};
    if(edge&&coast.outside(a))return false;
    if(channels&&!withinFairway(channels,a.x,a.z))return false;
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
