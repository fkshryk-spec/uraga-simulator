// Tokyo Bay · NIED GtTM Whole Japan, Naotaka Chikasada 2020, CC BY 4.0.
// https://doi.org/10.17598/NIED.0021 — cropped, masked, sign flipped, 0.1 m.
// Advisory estimates only. This module never supplies grounding evidence.
import tile from '../data/bay-gttm.json' with {type:'json'};
import {kimitsuBasin} from './kisarazu.js';
const {west,south,step,width,height}=tile;
export const inBayGrid=p=>p?.lon>=west&&p.lon<=west+(width-1)/step&&
  p.lat>=south&&p.lat<=south+(height-1)/step;

let decoded;
function field(){
  if(decoded)return decoded;
  const data=atob(tile.packed),output=new Uint16Array(width*height);
  let pos=0,k=0,last=0;
  function read(){
    let v=0,factor=1;
    for(let i=0;i<3&&pos<data.length;i++){
      const b=data.charCodeAt(pos++);
      v+=factor*(b&127);
      if(b<128)return v;
      factor*=128;
    }
    throw Error('Invalid regional DEM');
  }
  while(k<output.length){
    const v=read()-1;
    if(v<0){k+=read();last=0;}
    else{last+=(v>>>1)^-(v&1);output[k++]=last;}
  }
  if(k!==output.length||pos!==data.length)throw Error('Truncated regional DEM');
  decoded=output;
  return output;
}

export function bayDepth(p){
  if(!inBayGrid(p)||kimitsuBasin(p))return null;
  // Normalise floating-point round trips at the grid nodes.
  const x=Math.round((p.lon-west)*step*1e8)/1e8,y=Math.round((p.lat-south)*step*1e8)/1e8;
  const i=Math.min(width-2,Math.floor(x)),j=Math.min(height-2,Math.floor(y));
  const k=i+j*width,l=k+width,q=field(),a=q[k],b=q[k+1],c=q[l],d=q[l+1];
  if(!a||!b||!c||!d)return null;
  const u=x-i,v=y-j;
  return ((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)/10;
}

// Avoid scanning over a million cells when zoomed out. A coarser cell is
// drawable only if its whole native footprint is valid, including Kimitsu.
const levels=new Map();
export function bayChartGrid(m){
  const stride=m<.008?6:m<.024?3:1;
  if(levels.has(stride))return levels.get(stride);
  const w=(width-1)/stride+1,h=(height-1)/stride+1;
  const values=new Float32Array(w*h),excluded=new Set(),q=field();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=i+j*w;
    const p={lon:west+i*stride/step,lat:south+j*stride/step};
    values[k]=kimitsuBasin(p)?0:q[(i+j*width)*stride]/10;
    if(stride===1||!values[k]||i===w-1||j===h-1)continue;
    block:for(let y=j*stride;y<=(j+1)*stride;y++){
      for(let x=i*stride;x<=(i+1)*stride;x++){
        if(!q[y*width+x]||kimitsuBasin({lon:west+x/step,lat:south+y/step})){
          excluded.add(k);break block;
        }
      }
    }
  }
  const g={values,width:w,height:h,lon0:west,lat0:south,dlon:stride/step,dlat:stride/step,excluded,regional:true};
  levels.set(stride,g);
  return g;
}
