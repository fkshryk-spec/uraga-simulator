// GEBCO Bathymetric Compilation Group 2026, GEBCO_2026 Grid.
// https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa
// Coarse simulation estimates only. Never use for navigation or grounding.
import {dredgedDepth} from './harbor-depth.js';
import grid from '../data/depth.json' with {type:'json'};
const masked=new Map(grid.grids.map(g=>[g,new Set(g.mixed)]));

// Positive metres down from nominal mean sea level. The four surrounding
// pixel centres must all be submerged. No interpolation across a dry cell.
export function depthAt(point){
  const base=gridDepth(point);
  if(!point)return null;
  const floor=dredgedDepth(point);
  if(floor==null)return base;
  // A slope outside the inferred bed must not turn missing data into a
  // fictitious shallow bank. Where there is a reported depth, keep the deeper one.
  return base==null?(floor>=10.5?floor:null):Math.max(floor,base);
}
export function portEstimate(point){
  const floor=dredgedDepth(point),base=gridDepth(point);
  return floor!=null&&(base==null?floor>=10.5:floor>base);
}
export function gridDepth(point){
  const lon=point?.lon,lat=point?.lat;
  if(!Number.isFinite(lon)||!Number.isFinite(lat))return null;
  for(const g of grid.grids){
    const [w,s,e,n]=g.bounds;
    if(lon<w||lon>e||lat<s||lat>n)continue;
    const x=(lon+180)*grid.cellsPerDegree-.5-g.col;
    const y=(90-lat)*grid.cellsPerDegree-.5-g.row;
    const i=Math.floor(x),j=Math.floor(y);
    if(i<0||j<0||i+1>=g.width||j+1>=g.height)return null;
    const k=j*g.width+i,values=g.depth;
    // Reject interpolation cells that cross the simulation coastline or
    // lie inland, even when all four coarse GEBCO samples are negative.
    if(masked.get(g).has(k))return null;
    const a=values[k],b=values[k+1],c=values[k+g.width],d=values[k+g.width+1];
    if(!(a>0&&b>0&&c>0&&d>0))return null;
    const u=x-i,v=y-j;
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
  }
  return null;
}
