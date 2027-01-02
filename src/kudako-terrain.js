// Visual inset only. The coastline, depth grid, groundings, current and
// original NGA lamp heights are independent from this terrain refinement.
import {project} from './coordinates.js';
import {towerDimensions} from './aid-profile.js';
import {westMarks} from '#area-data';

const names={
  'NGA · M 5650':['クダコ島灯台','Kudako Shima Lighthouse'],
  'NGA · M 5651':['部屋ノ鼻灯台','Heya-no-Hana Lighthouse']
};
export function kudakoTower(m){
  const row=names[m.source];
  return row?{...m,name:row[0],en:row[1]}:m;
}
const inside=(p,x,z,w=0,d=0)=>x+w>=p.x&&z+d>=p.z&&x<=p.x+(p.w-1)*p.stride&&z<=p.z+(p.h-1)*p.stride;
function blend(p,x,z,base){
  const u=(x-p.x)/p.stride,v=(z-p.z)/p.stride;
  const edge=Math.min(u,v,p.w-1-u,p.h-1-v);
  if(edge<=0)return base;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const k=i+j*p.w,s=p.half;
  let sum=0,weight=0;
  function take(n,w){if(s[n]>=0){sum+=s[n]*w;weight+=w;}}
  take(k,(1-a)*(1-b));take(k+1,a*(1-b));
  take(k+p.w,(1-a)*b);take(k+p.w+1,a*b);
  // No-data (water) does not mean a zero-metre observation.
  if(weight<.02)return base;
  const t=Math.min(1,edge/3);
  return base+(sum*.5/weight-base)*t*t*(3-2*t);
}
export function kudakoTiles(geo,tiles,size){
  if(geo.mode||!tiles.length)return;
  const island=geo.elevation?.kudako?.patches??[];
  const relief=geo.elevation?.lightRelief?.patches??[];
  const headlands=geo.elevation?.headlands?.patches??[];
  if(!island.length&&!relief.length&&!headlands.length)return;
  const towers=island.length?westMarks.filter(m=>names[m.source]).map(m=>({...project(m.lon,m.lat),y:towerDimensions(m).y})):[];
  for(const p of relief)if(p.pad){
    const [x,z,y]=p.pad;
    towers.push({x,z,y});
  }
  const all=[...relief,...island,...headlands];
  // Include a rim of one coarse cell to agree on spacing across tile seams.
  for(const tile of tiles){
    const patches=all.filter(p=>inside(p,tile.x-256,tile.z-256,size+512,size+512));
    if(!patches.length)continue;
    const near=towers.filter(t=>t.x>=tile.x-48&&t.x<=tile.x+size+48&&t.z>=tile.z-48&&t.z<=tile.z+size+48);
    tile.kudako=surface(patches,near,tile.x,tile.z);
  }
}

function surface(patches,towers,ox,oz){
  // The 256 m parent cells share their *original* borders. Where unlike
  // cells meet, use cut()'s interpolation along the coarser cell edge.
  const step=(x,z)=>{
    x=ox+Math.floor((x-ox)/256)*256;
    z=oz+Math.floor((z-oz)/256)*256;
    for(let j=patches.length-1;j>=0;j--){
      const p=patches[j];
      if(inside(p,x,z,256,256))return p.stride;
    }
    return 256;
  };
  const detail={
    spacing:(x,z,w,d)=>w>256||d>256?256:step(x+.04,z+.04),
    boundary(x,z){
      return step(x-.04,z-.04)!==step(x+.04,z+.04)||step(x-.04,z+.04)!==step(x+.04,z-.04);
    },
    sample:raw=>(x,z,bank)=>{
      let h=raw(x,z,bank);
      if(bank)return h;
      for(const p of patches)if(inside(p,x,z))h=blend(p,x,z,h);
      // Estimated small level pads under existing towers: match
      // the mesh foot, never use the lamp's focal plane as a ground height.
      for(const t of towers){
        if(Math.abs(x-t.x)>47||Math.abs(z-t.z)>47)continue;
        const f=Math.min(1,Math.max(0,(47-Math.hypot(x-t.x,z-t.z))/24));
        h+=(t.y-h)*f*f*(3-2*f);
      }
      return Math.max(2.1,h);
    }
  };
  return detail;
}
