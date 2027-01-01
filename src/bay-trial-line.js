import {foilTrack} from './foil-track.js';
import {centre,entrance} from './zones.js';
import {unproject} from './coordinates.js';
import harumi from '../data/harumi-passage.json' with {type:'json'};
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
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

export {up,down,inbound};
// Same geometry as the helm. Do not reverse a northbound line into opposing traffic.
export function bayTrialLine(mode,model){
  if(mode==='harumiRun')return harumi;
  const pts=foilTrack(mode,model)??({auto:up,north:up,south:down,outbound:down,inbound})[mode];
  return pts?.map(p=>{const {lon,lat}=unproject(p);return [lon,lat]})??[];
}
