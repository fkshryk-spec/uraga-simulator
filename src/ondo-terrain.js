// GSI DEM5A subset resampled in the simulation plane. Blend at the edges,
// refining the existing opaque shore mesh rather than drawing a second skin.
import {kureCity} from '#area-data';
import {ondoSpans} from './ondo.js';
const origin=ondoSpans[0];
export const ondoCell=(x,z)=>!!kureCity.ondo&&Math.abs(x-origin.x)<1320&&Math.abs(z-origin.z)<1320;
// The same neighbourhood is also present in the regional roof stream.
export function outsideOndo([,x,z]){
  if(!kureCity.ondo)return true;
  const a=x-origin.x,b=z-origin.z;
  return a< -485||a>580||b< -670||b>650;
}
export function ondoHeight(x,z,base){
  if(!kureCity.ondo)return base;
  const a=x-origin.x,b=z-origin.z,rad=Math.max(Math.abs(a),Math.abs(b));
  if(rad>=1152)return base;
  const {grid,span}=kureCity.ondo;
  const u=a/16+72,v=b/16+72,i=Math.floor(u),k=i+span*Math.floor(v);
  const row=j=>grid[j]+(grid[j+1]-grid[j])*(u-i);
  const h=row(k)+(row(k+span)-row(k))*(v-Math.floor(v));
  const t=Math.min(1,(1152-rad)/300);
  return base+(h-base)*t*t*(3-2*t);
}
