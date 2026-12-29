// Terrain-only inset. Preserve the Cuba chart's OSM coastline, including
// its inlet, tidal edge and piers. Skadi/USGS 1" data are sampled at native
// spacing; the finer triangles at the entrance interpolate the surface.
import dem from '../data/havana-relief.json' with {type:'json'};
const smooth=(a,b,n)=>{const t=Math.min(1,Math.max(0,(n-a)/(b-a)));return t*t*(3-2*t)};
export function shorePaths(rings){
  const result=[];
  for(const ring of rings){
    let line=[];
    for(const p of ring){
      if(p[0]>-82.408&&p[0]<-82.305&&p[1]>23.103&&p[1]<23.178)line.push(p);
      else if(line.length){if(line.length>1)result.push(line);line=[];}
    }
    if(line.length>1)result.push(line);
  }
  return result;
}
export function harbourTerrain(project,shore){
  const data=Uint8Array.from(atob(dem.bytes),ch=>ch.charCodeAt(0));
  const origin=project(-82.357202,23.150228);
  const first=project(-83+dem.x/3600,24-dem.y/3600);
  const last=project(-83+(dem.x+dem.w-1)/3600,24-(dem.y+dem.h-1)/3600);
  const dx=(dem.w-1)/(last.x-first.x),dz=(dem.h-1)/(last.z-first.z);
  const index=new Map(),key=(x,z)=>x*10000+z;
  for(const line of shore){
    let a=project(...line[0]);
    for(const ll of line.slice(1)){
      const b=project(...ll),u=b.x-a.x,v=b.z-a.z,r=[a.x,a.z,u,v,u*u+v*v||1];
      for(let i=Math.floor((Math.min(a.x,b.x)-100)/128);i<=Math.floor((Math.max(a.x,b.x)+100)/128);i++)
        for(let j=Math.floor((Math.min(a.z,b.z)-100)/128);j<=Math.floor((Math.max(a.z,b.z)+100)/128);j++){
          const k=key(i,j);
          if(!index.has(k))index.set(k,[]);
          index.get(k).push(r);
        }
      a=b;
    }
  }
  function range(x,z){
    let d=10000;
    const list=index.get(key(Math.floor(x/128),Math.floor(z/128)));
    if(list)for(const [a,b,u,v,l] of list){
      const X=x-a,Z=z-b,t=Math.max(0,Math.min(1,(u*X+v*Z)/l));
      d=Math.min(d,(X-u*t)**2+(Z-v*t)**2);
    }
    return Math.sqrt(d);
  }
  function sample(base){
    return (x,z,bank)=>{
      const U=(x-first.x)*dx,V=(z-first.z)*dz;
      const blend=smooth(0,12,Math.min(U,V,dem.w-1-U,dem.h-1-V));
      if(!blend)return base(x,z,bank);
      const i=Math.floor(U),j=Math.floor(V),k=i+j*dem.w,a=U-i,b=V-j;
      let h=(data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+dem.w]*(1-a)+data[k+dem.w+1]*a)*b;
      const X=x-origin.x,Z=z-origin.z;
      const rocky=Z<190+.63*X&&X>-48&&(X<1100||Z<480);
      const d=bank?0:range(x,z);
      // Radar heights include roofs. Soften this bias at sea level and
      // feather into the surveyed upland, avoiding a vertical wall of DSM.
      if(rocky){
        const terrace=1-smooth(0,45,Math.max(-X-30,X-171,Z-39,-Z-93));
        h=h*(1-terrace)+Math.min(18.9,Math.max(16,h))*terrace;
        h=3.5+(Math.max(h,4)-3.5)*smooth(-2,42,d);
      }else{
        h=2.35+Math.max(0,h-7.2)*smooth(12,100,d);
      }
      return blend===1?h:blend*h+(1-blend)*base(x,z,bank);
    };
  }
  const overlaps=(x,z,w,h)=>x<last.x&&x+w>first.x&&z<last.z&&z+h>first.z;
  return {range,origin,sample,intersects:(x,z,s)=>overlaps(x,z,s,s),
    spacing(x,z,w,h){
      if(!overlaps(x,z,w,h))return 256;
      if(w>256||h>256)return 128;
      const far=Math.max(Math.abs(x+w/2-origin.x-480),Math.abs(z+h/2-origin.z-795));
      if(far>3000)return 128;
      if(far>1960)return 64;
      const d=range(x+w/2,z+h/2);
      if(d<24+Math.max(w,h)*.72&&Math.abs(x-origin.x-480)<1960&&Math.abs(z-origin.z-795)<1470)return 8;
      return 32;
    }};
}

