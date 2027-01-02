import {depthAt,depthEvidence,depthWarning} from './depth.js';
import {unproject} from './coordinates.js';

// Presentation only. Apply the same stop screen when a west-coast voyage
// enters these waters by a different route. The bounds do not decide depth,
// proximity or when to stop. A missing measurement remains unknown.
export function coastalStopWarning(sim,tr){
  if(!sim.west||(sim.ended!=='land'&&sim.ended!=='shoal'))return null;
  const {lon,lat}=unproject(sim.own);
  if(!(lon>=130.76&&lon<=132.85&&lat>=33.55&&lat<=34.47))return null;
  return sim.ended==='shoal'?
    tr('浅瀬に接近しました。安全のため停止しました。','Shallow water ahead. Simulation stopped for safety.'):
    tr('陸岸に接近しました。安全のため停止しました。','Shore ahead. Simulation stopped for safety.');
}

export function validContact(t){
  const p=t?.spec;
  return !!p&&p.length>0&&p.length<600&&p.beam>0&&p.beam<180&&
    Number.isFinite(t.x)&&Number.isFinite(t.z)&&Number.isFinite(t.heading)&&
    Number.isFinite(t.speed)&&Math.abs(t.speed)<70&&
    (t.dx==null||Math.abs(t.dx)<70)&&(t.dz==null||Math.abs(t.dz)<70);
}
// Keep the original AIS report for inspection. Inactive contacts have no
// physical presence. Mark both members of a pair, even in a larger cluster.
const probes=new WeakMap();
export function cleanTraffic(sim,touch,raft){
  const rows=[],bad=new Set(),{coast}=sim;
  for(const t of sim.traffic){
    if(!t.active)continue;
    // Aground AIS reports are fixed contacts with their own day/night
    // signals. Keep them when their reported hull is in the rendered water.
    if(!validContact(t)||coast.outside(t)||coast.ground(t)){
      t.active=false;continue;
    }
    if(sim.west&&raft){
      let probe=probes.get(t);
      if(!probe){probe={own:t,coast};probes.set(t,probe);}
      if(raft(probe,touch)){t.active=false;continue;}
    }
    const half=Math.hypot(t.spec.length,t.spec.beam)*.5;
    rows.push({t,left:t.x-half,right:t.x+half,half});
  }
  rows.sort((a,b)=>a.left-b.left);
  for(let i=0;i<rows.length;i++){
    const a=rows[i];
    for(let j=i+1;j<rows.length&&rows[j].left<=a.right;j++){
      const b=rows[j];
      if(Math.abs(a.t.z-b.t.z)<=a.half+b.half&&touch(a.t,b.t)){
        bad.add(a.t);bad.add(b.t);
      }
    }
  }
  for(const t of bad)t.active=false;
  if(sim.contactAlert&&!rows.some(r=>r.t.active&&r.t.id===sim.contactAlert.id))sim.contactAlert=null;
}
function hullTouches(b,test){
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  for(const fore of [0,.5,-.5])for(const side of [0,.5,-.5]){
    if(test(unproject({x:b.x+fore*s*b.spec.length+side*c*b.spec.beam,
      z:b.z-fore*c*b.spec.length+side*s*b.spec.beam})))return true;
  }
  return false;
}
// Chart shading only. Never end the voyage on this contour.
export function shallowHull(b,read=depthAt){
  return hullTouches(b,pos=>{const d=read(pos);return d!=null&&d<=10;});
}
export function safetyScan(sim,vx,vz,touch,raft){
  const b=sim.own,h={spec:b.spec},p=sim.forecast??={coast:sim.coast,own:h};
  p.own=h;
  const draft=sim.draft??b.spec.draft;
  sim.depthUnverified=false;
  sim.shallowWarning=false;
  const near=sim.traffic.filter(t=>t.active&&
    Math.hypot(t.x-b.x,t.z-b.z)<(b.spec.length+t.spec.length+b.spec.beam+t.spec.beam)/2+2*(Math.abs(t.speed)+Math.hypot(vx,vz))+10);
  for(let i=0;i<=8;i++){
    // Line take-up is bounded by moveIfClear. Extrapolating its instantaneous
    // motion would put a restrained ship through the quay after it stops.
    const sec=i*.25,freeTime=sim.mooring?0:sec;
    h.x=b.x+vx*freeTime;h.z=b.z+vz*freeTime;h.heading=b.heading+(b.yawRate||0)*freeTime;
    if(sim.coast.ground(h)){
      // A coast contact on a local berth is resolved by the fender on
      // the actual step. Don't sample hypothetical depths inside a quay.
      if(i&&(b.spec.coastal499||b.docking)&&sim.berthFace?.gap<20)break;
      return 'land';
    }
    if(sim.west&&raft(p,touch))return 'raft';
    if(i%4===0&&hullTouches(h,pos=>{
      const evidence=depthEvidence(pos);
      if(!evidence){
        if(!i)sim.depthUnverified=true;
        return false;
      }
      const {depth}=evidence;
      const warning=depthWarning(depth,draft);
      if(warning==='caution')sim.shallowWarning=true;
      return warning==='shoal';
    }))return 'shoal';
    for(const t of near){
      // A slow parallel approach can be stopped by the host's pads.
      // Always retain the actual hull test at t=0 and during each step.
      if(i&&t.moored&&sim.berthFace?.edge?.raftId===t.id&&sim.berthFace.parallel&&
        Math.hypot(vx,vz)<.7)continue;
      // Patrol mode holds moving targets at the clearance boundary. Forecast
      // our own motion only, so an approaching target cannot block withdrawal.
      const m=b.spec.patrol?0:sec*(t.giveWayFactor??1);
      if(touch(h,{x:t.x+(t.dx??0)*m,z:t.z+(t.dz??0)*m,heading:t.heading,spec:t.spec}))return 'ship';
    }
  }
  return null;
}
