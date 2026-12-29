import {voyageProjection} from './offshore.js';
import {project} from './coordinates.js';

// Both the marine tint and the chart refer to the same approximate polygons.
// Do not turn a simplified grid or an unclassified reef into a legal limit.
const cache=new WeakMap();
function banks(source){
  if(!cache.has(source))cache.set(source,source.map(({ring,type,projection})=>{
    const local=projection?voyageProjection(projection).local:project;
    const path=ring.map(([lon,lat])=>local(lon,lat));
    const x=path.map(p=>p.x),z=path.map(p=>p.z);
    return {type,path,w:Math.min(...x),e:Math.max(...x),n:Math.min(...z),s:Math.max(...z)};
  }).sort((a,b)=>Number(b.type==='reef')-Number(a.type==='reef')));
  return cache.get(source);
}
export function hazardNear(chart,p,metres){
  if(!chart.hazards)return null;
  for(const b of banks(chart.hazards)){
    if(p.x+metres<b.w||p.x-metres>b.e||p.z+metres<b.n||p.z-metres>b.s)continue;
    let a=b.path.at(-1),inside=false;
    for(const q of b.path){
      const dx=q.x-a.x,dz=q.z-a.z,u=p.x-a.x,v=p.z-a.z;
      if((a.z>p.z)!==(q.z>p.z)&&u<dx*v/dz)inside=!inside;
      const f=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
      if((u-f*dx)**2+(v-f*dz)**2<=metres**2)return b;
      a=q;
    }
    if(inside)return b;
  }
  return null;
}
export function drawBanks(ctx,source,x,y,w,h,full,en,mask=false){
  ctx.save();
  const list=banks(source);
  for(let i=list.length-1;i>=0;i--){
    const b=list[i],reef=b.type==='reef';
    if(x({x:b.w})>w||x({x:b.e})<0||y({z:b.n})>h||y({z:b.s})<0)continue;
    ctx.beginPath();
    for(const p of b.path)ctx.lineTo(x(p),y(p));
    ctx.closePath();
    ctx.fillStyle=mask?(reef?'#ff0000':'#00ff00'):(reef?'#f7b65f9c':'#26c4b46e');
    ctx.fill('evenodd');
    if(mask)continue;
    ctx.strokeStyle=reef?'#ffd18c':'#71d9cd';ctx.lineWidth=full?.75:1;
    ctx.setLineDash(reef?[]:[3,3]);ctx.stroke();
  }
  if(!mask){
    ctx.font='bold '+(full?14:11)+'px sans-serif';ctx.textAlign='left';ctx.textBaseline='top';
    for(let i=0;i<2;i++){
      if(!i&&source[0]?.projection==='nansei')continue;
      const t=i?(en?'Reefs (approx.)':'礁・サンゴ礁（概略）'):(en?'Shoals (est.)':'浅瀬（推定）');
      const tx=10,ty=full?30+i*21:28+i*16;
      ctx.fillStyle='#062034ed';ctx.fillRect(tx,ty,ctx.measureText(t).width+18,full?21:16);
      ctx.fillStyle=i?'#ffd18c':'#71d9cd';ctx.fillText('■ '+t,tx+3,ty+2);
    }
  }
  ctx.restore();
}

export function shelfWater(T,water){
  let active;
  return geo=>{
    if(active===geo?.hazards)return;
    active=geo?.hazards;
    const mat=water.material;
    mat.uniforms.cubaBanks?.value.dispose();
    delete mat.uniforms.cubaBanks;
    delete mat.defines.CUBA_SHELF;
    if(active){
      const mask=document.createElement('canvas');
      const islands=geo.mode==='nansei';
      const w=mask.width=2048,h=mask.height=islands?3072:832;
      const [left,top,right,bottom]=geo.bounds;
      const c=mask.getContext('2d');
      drawBanks(c,active,p=>w*(p.x-left)/(right-left),p=>h*(p.z-top)/(bottom-top),w,h,false,false,true);
      const texture=new T.CanvasTexture(mask);
      texture.flipY=false;
      mat.uniforms.cubaBanks={value:texture};
      mat.defines.CUBA_SHELF=1;
    }
    mat.needsUpdate=true;
  };
}
