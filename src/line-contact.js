import {hullGap,airPads} from './hull-gap.js';

// Pin portable fenders to the actual gaps between rubber strips. The chosen
// bollard bays must not jump sides as the vessel moves. The estimated 7%
// take-up is a travel limit for the game, not a rated deflection or force.
// When taking over from another mode never abruptly expand a loaded pad.
export function setLinePads(b,f){
  const rows=f.edge.raftId==null?airPads(b,f):[];
  f.work.padSlots=rows.map(row=>row.slot);
  f.work.padStops=rows.map(row=>Math.min(.93*row.diameter,row.depth));
}

// The same section and pad strips serve the line solver and readout. Fixed
// gaps run abeam. Portable fender compression is along the quay normal.
export function lineGaps(b,f,visit){
  const incidence=-f.side*(Math.cos(b.heading)*f.edge.nx+Math.sin(b.heading)*f.edge.nz);
  const fixed=hullGap(b,f.side,[f.edge],'section',visit);
  let limit=fixed.fender,auxiliary=null,compression=0;
  if(f.work?.padSlots?.length&&f.work.release==null&&!f.work.single){
    const pads=airPads(b,f);
    for(const p of pads){
      const stop=f.work.padStops[f.work.padSlots.indexOf(p.slot)];
      const gap=(p.room-stop)/incidence;
      if(limit==null||gap<limit)limit=gap;
      if(auxiliary==null||p.gap<auxiliary)auxiliary=p.gap;
      compression=Math.max(compression,p.diameter-p.depth);
      visit?.(p.station,gap);
    }
  }
  return {fixed:fixed.fender,auxiliary,compression,limit,source:fixed.source};
}

// Project the displacement proposed by all taut lines and tugs onto the
// finite pads. A yaw increment has the same mobility as translation at R.
// Correct only closing motion. No adhesion or along-wall friction.
export function resolveLineContact(next,face,dt){
  const {side,edge:e}=face,R=next.spec.length/2;
  const incidence=-side*(Math.cos(next.heading)*e.nx+Math.sin(next.heading)*e.nz);
  const constraints=[];
  const {limit}=lineGaps(next,face,(f,gap)=>{
    constraints.push({a:-side*f/(R*incidence),d:-gap/incidence});
  });
  if(!(limit<0&&dt>0))return {normal:0,yaw:0};
  // For each strip the admissible displacements satisfy normal+a*turn>=d.
  // A tapered hull can load any strip, not just the two outer ones. When
  // a constraint is violated, the new minimum lies on its boundary. Clip
  // the feasible part of that line to every previous half-plane.
  let normal=0,turn=0;
  for(let i=0;i<constraints.length;i++){
    const {a,d}=constraints[i];
    if(normal+a*turn>=d-1e-12)continue;
    let lo=-Infinity,hi=Infinity;
    for(let j=0;j<i;j++){
      const c=constraints[j],slope=c.a-a;
      if(slope>0)lo=Math.max(lo,(c.d-d)/slope);
      if(slope<0)hi=Math.min(hi,(c.d-d)/slope);
    }
    turn=Math.max(lo,Math.min(hi,a*d/(1+a*a)));
    normal=d-a*turn;
  }
  const yaw=turn/R;
  next.heading+=yaw;
  next.x+=normal*e.nx;next.z+=normal*e.nz;
  // Re-sample after rotation and motion along a tapered section. Leave
  // 10 nm for roundoff in large projected map coordinates.
  for(let i=0;i<4;i++){
    const {limit}=lineGaps(next,face);
    if(!(limit<0)&&i>0)break;
    const correction=Math.max(0,-limit)/incidence+1e-8;
    next.x+=correction*e.nx;next.z+=correction*e.nz;
    normal+=correction;
  }
  return {normal:normal/dt,yaw:yaw/dt};
}
