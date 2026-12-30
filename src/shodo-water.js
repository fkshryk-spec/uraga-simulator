import {shodoFaces,shodoLand,shodoRing} from './shodo-coast.js';
import {project,unproject} from './coordinates.js';
// Split the old low-resolution land bridge into two banks. The beach
// follows a synthetic tide in the viewer. Reefs here are not surveyed.
export function channelRings(r){
  if(r.length<5)return [r];
  const cut=r.findIndex(([x,y])=>x===134.18878&&y===34.47772);
  const join=r.findIndex(([x,y])=>x===134.18863&&y===34.4782);
  if(cut<0||join<=cut)return [r];
  const island=r.slice(cut+3,join);
  return [r.slice(0,cut+1).concat(r.slice(join)),island.concat([island[0]])];
}
export const shodoPolygons=rings=>[...rings.map(shodoRing).flatMap(channelRings),...Object.values(shodoLand).flat()];
export function shodoTrip(route,s,spec){
  const face=shodoFaces[s.port];
  const out={...route,shodo:s,name:s.ja,en:s.en,points:s.points,westPoints:undefined};
  if(face){
    const [a,b,p]=face.map(v=>project(...v));
    const dir=Math.sign((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x));
    out.shodoQuay={face:face.slice(0,2),key:s.port,dir};
    if(s.quay){
      const d=Math.hypot(b.x-a.x,b.z-a.z),u=(b.x-a.x)/d,v=(b.z-a.z)/d,gap=(spec.beam/2+9)*dir;
      out.points=[0,28].map(t=>{
        const p=unproject({x:(a.x+b.x)*.5-gap*v+t*u,z:(a.z+b.z)*.5+gap*u+t*v});
        return [p.lon,p.lat];
      });
    }
  }
  return out;
}
