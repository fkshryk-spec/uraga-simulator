import data from '../data/yokosuka-wall.json' with {type:'json'};
import {project} from './coordinates.js';
import {harborPaths} from './harbor-depth.js';

export const harborLights=data.lights.map(l=>({...l,...project(l.lon,l.lat),rhythm:l.character,precision:'横須賀港・公開資料による模擬灯火'}));
export const harborWalls=data.walls.map(w=>({...w,points:w.points.map(p=>project(...p))}));
const reach=[[139.736,35.3092],[139.723,35.3045],[139.708,35.302],[139.6805,35.3077]].map(p=>project(...p));
const obstructions=harborWalls.flatMap(w=>w.points.slice(1).map((b,i)=>{
  const a=w.points[i],dx=b.x-a.x,dz=b.z-a.z;
  return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,heading:Math.atan2(dx,-dz),
    spec:{length:Math.hypot(dx,dz)+w.width,beam:w.width}};
}));
for(const l of harborLights)obstructions.push({x:l.x,z:l.z,heading:0,spec:{length:18,beam:18}});
// Same full-length barrier for the visible and partly submerged sections.
export function breakwaterContact(b,touch){
  if(b.x< -11700||b.x> -4800||b.z< -10000||b.z> -3000)return false;
  return obstructions.some(w=>touch(b,w));
}
export function drawHarbor(ctx,sim,m,X,Z,en,line){
  if(X(-11700)>ctx.canvas.clientWidth||X(-4800)<0||Z(-10000)>ctx.canvas.clientHeight||Z(-3000)<0){
    if(!sim.trip?.yokoExit)return;
  }
  ctx.save();ctx.lineJoin='round';
  if(sim.own.spec.length<=200&&(sim.trip?.yokoExit||sim.freeSailing||['yokosuka','outside','free'].includes(sim.mode))){
    ctx.lineWidth=1.2;
    if(sim.trip?.yokoExit)line(reach,'#f8fff0',null,[6,4]);
    for(const l of harborPaths)line(l.points,'#fff5d4',null,[5,4]);
  }
  for(const w of harborWalls){
    ctx.lineWidth=Math.max(2.6,w.width*m+1.6);line(w.points,'#081b29');
    ctx.lineWidth=Math.max(1.5,w.width*m);line(w.points,'#e7d1aa');
  }
  for(const l of harborLights){
    const x=X(l.x),z=Z(l.z);
    ctx.beginPath();ctx.arc(x,z,3.5,0,2*Math.PI);
    ctx.fillStyle=l.color==='red'?'#ff675a':'#49f8ad';
    ctx.strokeStyle='#001521';ctx.lineWidth=1.2;ctx.fill();ctx.stroke();
    if(m>.035){
      const label=en?l.character:l.name.replace('横須賀港','')+(m>.12?' '+l.character:'');
      ctx.font='bold 11px "Times New Roman","Yu Mincho",serif';
      ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeText(label,x+6,z-4);ctx.fillText(label,x+6,z-4);
    }
  }
  ctx.restore();
}
