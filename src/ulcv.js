import {project,unproject} from './coordinates.js';
import {KNOT} from './units.js';

// Directed edges in the Tokyo chart plane, with land to starboard.
// The modeled depth strip and tug rule are exercise assumptions (ULCV-PORTS.md).
const edges=[
  [151,'南本牧 MC3・4','Minami Honmoku MC3–4',18,-6226.7,-16524.9,-5889.3,-16863.3],
  [151,'南本牧 MC3・4','Minami Honmoku MC3–4',18,-6560.4,-16203.6,-6226.7,-16524.9],
  [152,'南本牧 MC1・2','Minami Honmoku MC1–2',16,-6164.2,-17146.9,-6698.9,-16623.4],
  [153,'本牧 D4・5','Honmoku D4–5',16,-5401.4,-21009.1,-5846.2,-19691.2],
  [154,'大井','Oi',15,1227,-39816,2111.3,-38370.1]
].map(([part,name,label,depth,x,z,u,v])=>{
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
  return {part,name,label,depth,x,z,dx,dz,len};
});
export const ulcvStarts=edges.filter((e,i)=>i!==1).map(e=>{
  const light=e.depth===16,oi=e.part===154;
  return {...e,mode:'bayTokyo',ulcv:true,light,approach:oi,
    ja:e.name+'・400m級 '+(oi?'満載接近・係留不可':light?'軽載・タグ接岸':'満載・タグ接岸'),
    en:e.label+' · 400 m '+(oi?'loaded, no mooring':light?'light, tug assist':'loaded, tug assist')};
});
export const ulcvStart=part=>ulcvStarts.find(e=>e.part===+part);
export function ulcvRoute(route,exercise,spec){
  const {x,z,dx,dz,len,part,ja:name,en}=exercise;
  const offset=spec.beam/2+(part===154?155:21);
  const points=[0,Math.min(170,len*.4)].map(a=>{
    const d=len*(part===153?.68:.5)+a,off=offset-(part===154?a*.20:0);
    const {lon,lat}=unproject({x:x+d*dx+dz*off,z:z+d*dz-dx*off});
    return [lon,lat];
  });
  return {...route,name,en,exercise,points,initialHeading:Math.atan2(dx,-dz)+(part===154?Math.atan(.2):0)};
}
export function ulcvBerth(p){
  if(p.x< -7500||p.x>2900||p.z< -40500||p.z> -15500)return null;
  let near=null;
  for(const e of edges){
    const u=p.x-e.x,v=p.z-e.z,d=u*e.dz-v*e.dx,l=u*e.dx+v*e.dz;
    if(d>=0&&d<=(e.part===154?240:125)&&l>=0&&l<=e.len&&(!near||d<near.d))near={e,d};
  }
  return near;
}
export function ulcvBed(pos){
  if(!(pos?.lon>139.66&&pos.lon<139.78&&pos.lat>35.38&&pos.lat<35.62))return null;
  const f=ulcvBerth(project(pos.lon,pos.lat));
  return f&&f.d<=100?f.e.depth:null;
}
export const isUlcv=b=>b.spec.appearance==='container400';
export function ulcvGuide(e,en){
  if(e.part===154)return en?'15 m depth · single berth too short · no mooring':'水深15 m・単独バース長不足。満載係留不可';
  return (en?'Draft ':'喫水')+(e.light?'15.4':'16.5')+' m / '+(en?'berth ':'岸壁')+e.depth+(en?' m · tug required · estimated':' m・タグ支援必須（模擬）');
}
export function ulcvStep(sim,dt,depth){
  const b=sim.own,near=ulcvBerth(b),f=sim.berthFace;
  const draft=b.spec.draft,water=near&&near.d<=100?near.e.depth:depth;
  const st=sim.ulcv??={bank:0};
  const kt=Math.abs(b.speed)/KNOT;
  const confined=water>0?Math.max(0,Math.min(1,(draft/water-.52)/.48)):0;
  st.squat=Math.min(2.5,.007*kt*kt*(1+.6*confined));
  st.margin=water>0?water-draft-st.squat:null;
  st.berth=near?.e;
  st.blocked=near?.e.part===154||!!near&&near.d<=100&&(sim.draft??draft)>=near.e.depth;
  const ready=sim.tugs?.boats.filter(t=>t.phase==='ready')??[];
  if(!f||f.gap>160||!ready.length)st.assisted=false;
  else if(ready.some(t=>Math.abs(t.force)>1))st.assisted=true;
  const bank=f?.parallel?Math.max(0,1-f.gap/120):0;
  const speed=Math.min(1,(kt/8)**2);
  st.bank+=(bank*speed-st.bank)*(1-Math.exp(-dt/4));
  b.speed*=Math.exp(-dt*.0016*confined*speed);
  if(f?.parallel&&bank>0){
    const suction=.12*st.bank*dt;
    b.x-=f.nx*suction;b.z-=f.nz*suction;
    b.heading-=f.side*Math.sign(b.speed)*.0007*st.bank*dt;
  }
}
export function ulcvHud(sim,en){
  const st=sim.ulcv;
  if(!st||sim.mooring||sim.ended)return null;
  const e=st.berth;
  if(!e&&!(sim.berthFace?.gap<130))return null;
  const title=e?.part===154?(en?'Oi · no mooring, 15 m / 330–354 m':'大井・係留不可　水深15 m／単独330〜354 m'):
    st.blocked?(en?'No mooring · insufficient depth':'係留不可・水深不足'):
    st.assisted?(en?'Tug assisting':'タグ支援中'):(en?'Tug assistance required':'係留にはタグ支援が必要');
  return [title,(e?e.depth+' m · ':'')+(en?'Draft ':'喫水')+sim.own.spec.draft+' m · '+(en?'Squat est. ':'沈下推定')+st.squat.toFixed(2)+' m'];
}
