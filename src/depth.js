import {bayDepth,inBayGrid} from './bay-depth.js';
// GEBCO Bathymetric Compilation Group 2026, GEBCO_2026 Grid.
// https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa
// Coarse simulation estimates only. Never use for navigation or grounding.
import {ondoBed,ondoReach} from './ondo.js';
import {kimitsuBasin} from './kisarazu.js';
import {dredgedDepth} from './harbor-depth.js';
import {ulcvBed} from './ulcv.js';
import {shibauraBed,shibauraFace,tatsumiBed} from './tatsumi.js';
import {isDry,passageFloor} from './waterways.js';
import {tideAt} from './tide.js';
import {unproject} from './coordinates.js';
import {depth as grid} from '#area-data';
const masked=new WeakMap();
const bayQuayBed=p=>tatsumiBed(p)??shibauraBed(p);

// Positive metres down from nominal mean sea level. The four surrounding
// pixel centres must all be submerged. No interpolation across a dry cell.
export function transitFloor(point){
  if(!Number.isFinite(point?.lon)||!Number.isFinite(point.lat))return null;
  if(kimitsuBasin(point))return null;
  const quay=ulcvBed(point);
  if(quay!=null)return isDry(point)?null:quay;
  const bayQuay=bayQuayBed(point);
  if(bayQuay!=null)return isDry(point)?null:bayQuay;
  if(ondoReach(point))return isDry(point)?null:ondoBed(point);
  const port=dredgedDepth(point);
  return port==null?passageFloor(point):isDry(point)?null:Math.max(10.5,port);
}
export function depthAt(point){
  if(point&&(ondoReach(point)||bayQuayBed(point)!=null||ulcvBed(point)!=null))return transitFloor(point);
  const floor=transitFloor(point),base=gridDepth(point);
  return floor==null?base:Math.max(floor,base??0);
}
export function portEstimate(point){
  const floor=transitFloor(point);
  if(bayQuayBed(point)!=null||ulcvBed(point)!=null)return floor!=null;
  return floor!=null&&floor>(gridDepth(point)??0);
}
// The 10 m chart contour is advisory. Apply the vessel-specific allowance
// after the tide, and only on the model's navigable water, never on land.
export function soundings(pos,epoch,draft){
  if(ulcvBed(pos)!=null){
    const bottom=transitFloor(pos);
    return {tide:null,bottom,depth:bottom,ukc:bottom!=null&&draft>0?bottom-draft:null,estimated:bottom!=null};
  }
  if(bayQuayBed(pos)!=null){
    const bottom=transitFloor(pos),tide=tideAt(epoch,pos);
    const depth=bottom==null?null:bottom+(tide?.offset??0);
    return {bottom,tide,depth,ukc:depth!=null&&draft>0?depth-draft:null,estimated:depth!=null};
  }
  if(kimitsuBasin(pos))return {tide:null,bottom:null,depth:null,ukc:null,estimated:false,kisarazu:true};
  if(pos&&ondoReach(pos)){
    const design=transitFloor(pos);
    return {tide:null,bottom:design,depth:design,ukc:null,estimated:false,ondo:true};
  }
  const floor=transitFloor(pos),base=gridDepth(pos),tide=tideAt(epoch,pos);
  const bottom=floor==null?base:Math.max(floor,base??0);
  const raw=bottom==null?null:bottom+(tide?.offset??0);
  const depth=floor==null?raw:Math.max(10.5,(draft??0)+1,raw);
  const ukc=depth!=null&&draft>0?depth-draft:null;
  const estimated=floor!=null&&(bottom!==base||depth!==raw);
  return {tide,bottom,depth,ukc,estimated};
}
// Only nominal depths tied to documented berth strips may decide grounding.
// Neither a positive grid sample nor a model floor certifies a fairway.
export function depthEvidence(pos){
  if(!Number.isFinite(pos?.lon)||!Number.isFinite(pos.lat))return null;
  const berth=ulcvBed(pos);
  if(berth!=null&&!isDry(pos))return {depth:berth,reference:'ULCV-PORTS.md'};
  if(tatsumiBed(pos)!=null&&!isDry(pos))return {depth:5,reference:'TATSUMI.md'};
  if(shibauraBed(pos)!=null&&!isDry(pos))return {depth:shibauraFace.depth,reference:'TATSUMI.md'};
  return null;
}
export function depthWarning(depth,draft){
  if(!Number.isFinite(depth))return null;
  if(draft>0&&depth<draft)return 'shoal';
  return depth<10||draft>0&&depth<draft+1?'caution':null;
}
// Same nine samples as the Tatsumi passage audit. Unknown bottom at even
// one end of the ship must not be masked by a value under the centre.
export function missingHullDepth({x,z,heading,spec}){
  const s=Math.sin(heading),c=Math.cos(heading);
  let missing=0;
  for(const along of [0,spec.length/2,-spec.length/2]){
    for(const across of [0,spec.beam/2,-spec.beam/2]){
      const p=unproject({x:x+along*s+across*c,z:z-along*c+across*s});
      if(!Number.isFinite(depthAt(p)))missing++;
    }
  }
  return missing;
}
export function gridDepth(point){
  return inBayGrid(point)?bayDepth(point):coarseDepth(point);
}
// The unmodified 15″ interpolation is also available for source comparison.
export function coarseDepth(point){
  if(kimitsuBasin(point))return null;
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
    if(!masked.has(g))masked.set(g,new Set(g.mixed));
    if(masked.get(g).has(k))return null;
    const a=values[k],b=values[k+1],c=values[k+g.width],d=values[k+g.width+1];
    if(!(a>0&&b>0&&c>0&&d>0))return null;
    const u=x-i,v=y-j;
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
  }
  return null;
}
