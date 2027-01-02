import {shodoFaces,shodoLand,shodoRing} from './shodo-coast.js';
import {project,unproject} from './coordinates.js';
import {shodoStart} from './shodo.js';

// Saves contain a small revision number only. Always reconstruct the actual
// coordinates from the game's own data. Never change the user's boat pose.
export function restoreShodo(west,saved){
  const route=west?.route;
  if(!route?.shodo||route.shodo.mode!=='bisan')return;
  west.islandRev=saved?.islandRev===2?2:1;
  if(west.part!==251)return;
  const latest=shodoStart('bisan',251);
  const points=latest.points.slice();
  if(west.islandRev===1)points.splice(7,2,[134.167,34.413]);
  west.route={...route,points,shodo:{...latest,points}};
  west.main=west.path=points.map(p=>project(...p));
}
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
// Keep appended piers separate from rings with holes. XOR between a
// solid quay and the underlying shore would turn their overlap into water.
const fixtures=Object.values(shodoLand).flat();
export const shodoFixtureCount=fixtures.length;
export const shodoPolygons=rings=>[...rings.map(shodoRing).flatMap(channelRings),...fixtures];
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
