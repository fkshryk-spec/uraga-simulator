// GEBCO_2026 (15 arc seconds), https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa
// Optional visual estimate only. Never use to authorise anchoring or judge
// clearance. depthAt retains its strict four-sample and shoreline masks.
import {depth as grid} from '#area-data';
import {depthAt} from './depth.js';
import {kimitsuBasin} from './kisarazu.js';
import {project} from './coordinates.js';

const radius=1200, limit=4;
function connected(p,q,coast,d){
  if(coast.outside(q)||coast.inland(q.x,q.z))return false;
  const dx=q.x-p.x,dz=q.z-p.z;
  // ground() tests the entire segment as a thin, oriented rectangle against
  // indexed coastline edges, including narrow piers between sample points.
  if(typeof coast.ground==='function'&&d>0){
    return !coast.ground({x:(p.x+q.x)/2,z:(p.z+q.z)/2,
      heading:Math.atan2(dx,-dz),spec:{length:d,beam:.2}});
  }
  const n=Math.ceil(d/2);
  for(let i=1;i<n;i++)if(coast.inland(p.x+dx*i/n,p.z+dz*i/n))return false;
  return true;
}
export function estimateDepth(point,coast){
  if(kimitsuBasin(point))return null;
  const lon=point?.lon,lat=point?.lat;
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||depthAt(point)!==null||
    typeof coast?.outside!=='function'||typeof coast.inland!=='function')return null;
  const g=grid.grids.find(({bounds:[w,s,e,n]})=>w<=lon&&lon<=e&&s<=lat&&lat<=n);
  if(!g)return null;
  const p=project(lon,lat);
  if(coast.outside(p)||coast.inland(p.x,p.z))return null;
  const scale=grid.cellsPerDegree;
  const ix=Math.round((lon+180)*scale-.5-g.col),iy=Math.round((90-lat)*scale-.5-g.row);
  const candidates=[];
  // Four lattice steps exceed the search radius even along the shorter
  // east-west spacing of the local projection.
  for(let j=Math.max(0,iy-4);j<=Math.min(g.height-1,iy+4);j++){
    for(let i=Math.max(0,ix-4);i<=Math.min(g.width-1,ix+4);i++){
      const h=g.depth[j*g.width+i];
      if(!(h>0))continue;
      const q=project((i+g.col+.5)/scale-180,90-(j+g.row+.5)/scale);
      const d=Math.hypot(q.x-p.x,q.z-p.z);
      if(d<=radius)candidates.push({q,d,h});
    }
  }
  candidates.sort((a,b)=>a.d-b.d);
  let count=0,range=0,weighted=0,total=0;
  for(const {q,d,h} of candidates){
    if(!connected(p,q,coast,d))continue;
    const weight=1/Math.max(1,d*d);
    weighted+=weight*h;
    total+=weight;
    range=d;
    if(++count===limit)break;
  }
  if(count<2)return null;
  return {depth:weighted/total,range,count};
}
