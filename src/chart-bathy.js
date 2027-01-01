// Chart-only estimates in metres from GEBCO_2026 (doi:10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa)
// and NOAA ETOPO 2022 (doi:10.25921/fd45-gt74). Not for navigation.
// Never let tide, draft, fairway floors or gameplay UKC modify the grid.
import {depth} from '#area-data';
import {project,unproject} from './coordinates.js';
import {bayChartGrid,inBayGrid} from './bay-depth.js';
import {gridDepth} from './depth.js';
import {kimitsuBasin} from './kisarazu.js';

const grids=new WeakMap(),layers=new WeakMap();
function prepare(raw){
  if(grids.has(raw))return grids.get(raw);
  const step=depth.cellsPerDegree;
  const g=raw.values?{...raw}:{...raw,values:raw.depth,
    lon0:(raw.col+.5)/step-180,lat0:90-(raw.row+.5)/step,dlon:1/step,dlat:-1/step};
  g.excluded=new Set(raw.mixed);
  // Colour and printed soundings use these raw arrays rather than
  // gridDepth(). Suppress cells sharing a doubtful Kimitsu sample, too.
  if(!raw.values&&g.lon0<139.861&&g.lon0+g.width*g.dlon>139.84&&
    g.lat0>35.3461&&g.lat0+g.height*g.dlat<35.3654){
    for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){
      const p={lon:g.lon0+i*g.dlon,lat:g.lat0+j*g.dlat};
      if(inBayGrid(p)){g.excluded.add(j*g.width+i);continue;}
      if(!kimitsuBasin(p))continue;
      for(const y of [j-1,j])for(const x of [i-1,i])if(x>=0&&y>=0)g.excluded.add(y*g.width+x);
    }
  }
  grids.set(raw,g);
  return g;
}

function usable(g,k){
  const q=g.values,l=k+g.width;
  return q[k]>0&&q[k+1]>0&&q[l]>0&&q[l+1]>0&&!g.excluded.has(k);
}

const samples=extra=>extra?.grids??(extra?[extra]:[]);
const localGrid=(sim,extra)=>!samples(extra).length&&(!sim.west?.route?.chart||sim.west.geography?.mode==='bay');

export function chartDepthAt(sim,p,extra){
  if(!Number.isFinite(p?.x)||!Number.isFinite(p.z)||sim.coast?.inland?.(p.x,p.z))return null;
  const pos=unproject(p);
  if(localGrid(sim,extra))return gridDepth(pos);
  for(const raw of samples(extra)){
    const g=prepare(raw),{lon0,lat0,dlon,dlat,width,height,values:q}=g;
    const e=(pos.lon-lon0)/dlon,n=(pos.lat-lat0)/dlat;
    if(e< -1e-8||e>width-1+1e-8||n< -1e-8||n>height-1+1e-8)continue;
    const x=Math.max(0,Math.min(e,width-1)),z=Math.max(0,Math.min(n,height-1));
    const i=Math.min(width-2,Math.floor(x)),j=Math.min(height-2,Math.floor(z)),k=j*width+i;
    if(!usable(g,k))return null;
    const u=x-i,v=z-j,l=k+width;
    return (q[k]*(1-u)+q[k+1]*u)*(1-v)+(q[l]*(1-u)+q[l+1]*u)*v;
  }
  return null;
}

// All chart projections used here are local equirectangular planes. Keep the
// raster anchored to sample centres, not to the top-left of the viewport.
function visible(g,local,f){
  const a=local(g.lon0,g.lat0),b=local(g.lon0+g.dlon,g.lat0+g.dlat);
  const x=f.x(a),y=f.y(a),dx=(b.x-a.x)*f.m,dy=(b.z-a.z)*f.m;
  const u=-x/dx,v=(f.w-x)/dx,s=-y/dy,t=(f.h-y)/dy;
  const i0=Math.max(0,Math.floor(Math.min(u,v))),i1=Math.min(g.width-1,Math.ceil(Math.max(u,v)));
  const j0=Math.max(0,Math.floor(Math.min(s,t))),j1=Math.min(g.height-1,Math.ceil(Math.max(s,t)));
  if(i0<i1&&j0<j1)return {g,x,y,dx,dy,i0,i1,j0,j1};
}

// Clip shallow polygons and their contour from the same interpolation.
// Subdivide curved bilinear cells on zoom. At a saddle split the four
// corners at the stationary point so the two shoals don't join by mistake.
function patch(ctx,lines,fill,x,y,w,h,a,b,c,d){
  if(Math.max(a,b,c,d)<=0){if(fill)ctx.rect(x,y,w,h);return;}
  if(Math.min(a,b,c,d)>0)return;
  const bend=a-b+c-d;
  if(Math.max(Math.abs(w),Math.abs(h))>24&&Math.abs(bend)>.4){
    const top=(a+b)/2,right=(b+c)/2,bottom=(c+d)/2,left=(d+a)/2,mid=(top+bottom)/2;
    w/=2;h/=2;
    patch(ctx,lines,fill,x,y,w,h,a,top,mid,left);
    patch(ctx,lines,fill,x+w,y,w,h,top,b,right,mid);
    patch(ctx,lines,fill,x+w,y+h,w,h,mid,right,c,bottom);
    patch(ctx,lines,fill,x,y+h,w,h,left,mid,bottom,d);
    return;
  }
  const corners=[[x,y,a],[x+w,y,b],[x+w,y+h,c],[x,y+h,d]];
  if((a<=0)===(c<=0)&&(b<=0)===(d<=0)&&(a<=0)!==(b<=0)){
    const u=(a-d)/bend,v=(a-b)/bend;
    const saddle=[x+u*w,y+v*h,(a*c-b*d)/bend];
    for(let i=0;i<4;i++)clip([corners[i],corners[(i+1)%4],saddle]);
  }else clip(corners);
  function clip(points){
    let previous=points.at(-1),started=false;
    for(const next of points){
      const [u,v,q]=previous,[s,t,r]=next;
      if((q<=0)!==(r<=0)){
        const k=q/(q-r),px=u+(s-u)*k,py=v+(t-v)*k;
        lines.push(px,py);
        if(fill){if(started)ctx.lineTo(px,py);else ctx.moveTo(px,py);started=true;}
      }
      if(fill&&r<=0){if(started)ctx.lineTo(s,t);else ctx.moveTo(s,t);started=true;}
      previous=next;
    }
    if(started)ctx.closePath();
  }
}

function paint(ctx,v,{contour,colors,depths}){
  const {g,x,y,dx,dy,i0,i1,j0,j1}=v,{width,values:q}=g;
  const middle=contour??10,deep=[30,50,100,200].find(level=>level>middle);
  const bands=new Map([[deep,colors.medium],[middle,colors.shallow],[middle<=5?2.5:5,colors.shoal]]);
  const levels=depths?[...new Set([Infinity,2000,1000,500,200,100,50,30,20,15,10,5,...bands.keys()])].sort((a,b)=>b-a):[contour];
  // Only scan the coastline mask once per visible cell, even where a
  // steep drop-off needs the whole set of offshore contours.
  const cols=i1-i0,count=cols*(j1-j0);
  const low=new Float32Array(count),high=new Float32Array(count);
  let min=Infinity,max=0;
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    const k=j*width+i,l=k+width,n=(j-j0)*cols+i-i0;
    if(!usable(g,k))continue;
    low[n]=Math.min(q[k],q[k+1],q[l],q[l+1]);
    high[n]=Math.max(q[k],q[k+1],q[l],q[l+1]);
    min=Math.min(min,low[n]);max=Math.max(max,high[n]);
  }
  if(max===0)return;
  const ordinary=[],safety=[];
  for(const level of levels){
    const color=depths&&(level===Infinity?colors.deep:bands.get(level));
    if(level<min||(!color&&level>=max))continue;
    const lines=level===contour?safety:ordinary;
    if(color)ctx.beginPath();
    for(let j=j0;j<j1;j++){
      const top=y+j*dy;
      let start=-1;
      for(let i=i0;i<=i1;i++){
        const n=(j-j0)*cols+i-i0;
        const ok=i<i1&&low[n]>0;
        if(ok&&high[n]<=level){
          if(color&&start<0)start=i;
          continue;
        }
        // Coalesce horizontal spans to keep the overview cheap and seamless.
        if(start>=0){ctx.rect(x+start*dx,top,(i-start)*dx,dy);start=-1;}
        if(ok&&low[n]<=level){
          const k=j*width+i,l=k+width;
          patch(ctx,lines,color,x+i*dx,top,dx,dy,q[k]-level,q[k+1]-level,q[l+1]-level,q[l]-level);
        }
      }
    }
    if(color){ctx.fillStyle=color;ctx.fill();}
  }
  ctx.lineCap='round';ctx.setLineDash([]);
  for(const [lines,color,size] of [[ordinary,colors.contour,.85],[safety,colors.safety,2.6]]){
    if(!lines.length)continue;
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=size;
    for(let i=0;i<lines.length;i+=4){ctx.moveTo(lines[i],lines[i+1]);ctx.lineTo(lines[i+2],lines[i+3]);}
    ctx.stroke();
  }
}

// Cache a padded static layer so ship motion only scrolls a bitmap. Text is
// placed separately each frame because vessel and mark exclusion boxes move.
function shaded(ctx,list,local,f){
  const {w,h,cx,cz,m,depths,colors,contour}=f;
  const doc=ctx.canvas?.ownerDocument;
  if(!doc||!ctx.drawImage){
    for(const g of list){const v=visible(g,local,f);if(v)paint(ctx,v,f);}
    return;
  }
  const pad=96,ratio=Math.min(2,ctx.getTransform().a);
  const key=[w,h,m,depths,contour,ratio,colors.shoal,colors.shallow,colors.medium,colors.deep,colors.contour,colors.safety].join('/');
  let layer=layers.get(ctx);
  if(!layer||layer.key!==key||layer.local!==local||layer.list.length!==list.length||
    list.some((g,i)=>layer.list[i]!==g)||Math.max(Math.abs(layer.cx-cx),Math.abs(layer.cz-cz))*m>pad){
    const canvas=layer?.canvas??doc.createElement('canvas');
    canvas.width=Math.ceil((w+pad*2)*ratio);canvas.height=Math.ceil((h+pad*2)*ratio);
    const buffer=canvas.getContext('2d');buffer.scale(ratio,ratio);
    const area={m,w:w+pad*2,h:h+pad*2,x:p=>f.x(p)+pad,y:p=>f.y(p)+pad};
    for(const g of list){const v=visible(g,local,area);if(v)paint(buffer,v,f);}
    layer={canvas,key,cx,cz,list,local};
    layers.set(ctx,layer);
  }
  const {canvas}=layer;
  ctx.drawImage(canvas,(layer.cx-cx)*m-pad,(layer.cz-cz)*m-pad,canvas.width/ratio,canvas.height/ratio);
}

function numbers(ctx,sim,v,f){
  const {g,x,y,dx,dy,i0,i1,j0,j1}=v;
  const {colors,contour,occupied=[]}=f;
  const stride=(d,min)=>2**Math.max(0,Math.ceil(Math.log2(min/Math.abs(d))));
  const sx=stride(dx,79),sy=stride(dy,48);
  ctx.textBaseline='middle';ctx.textAlign='center';
  for(let j=Math.ceil(j0/sy)*sy;j<j1;j+=sy){
    for(let i=Math.ceil(i0/sx)*sx;i<i1;i+=sx){
      const k=j*g.width+i;
      if(!usable(g,k))continue;
      const px=x+i*dx,py=y+j*dy;
      if(px<16||px>f.w-16||py<12||py>f.h-12)continue;
      if(!f.mini&&(px>f.w-72&&py<80||px<197&&py>f.h-53||px<67&&py<257))continue;
      const value=g.values[k],text=String(g.regional?Math.round(value*10)/10:value),r=5+text.length*3.5;
      if(occupied.some(p=>(p.x-px)**2+(p.y-py)**2<(p.r+r)**2))continue;
      // Skip vertices whose neighbouring shoreline mask makes the cursor
      // readout unavailable at this zoom. Never label a masked part of a bay.
      const p={x:f.cx+(px-f.w/2)/f.m,z:f.cz+(py-f.h/2)/f.m};
      const reading=chartDepthAt(sim,p,f.extra);
      if(reading===null||Math.abs(reading-value)>.01)continue;
      ctx.font=(value<=contour?'bold ':'')+'italic 12px sans-serif';
      if(colors.halo){ctx.lineWidth=2;ctx.strokeStyle=colors.halo;ctx.strokeText(text,px,py);}
      ctx.fillStyle=value<=contour?colors.ink:colors.muted;
      ctx.fillText(text,px,py);
      occupied.push({x:px,y:py,r});
    }
  }
}

export function drawChartBathymetry(ctx,sim,frame){
  if(frame.layers)frame={...frame,depths:frame.depths??frame.layers.depths,numbers:frame.numbers??frame.layers.numbers};
  const localDepth=localGrid(sim,frame.extra);
  const list=(localDepth?depth.grids:samples(frame.extra)).map(prepare);
  if(localDepth&&frame.m>0){
    const grid=bayChartGrid(frame.m);
    if(visible(grid,frame.local??sim.west?.route?.chart?.toLocal??project,frame))list.push(grid);
  }
  if(!list.length||!(frame.m>0))return;
  const local=frame.local??sim.west?.route?.chart?.toLocal??project;
  ctx.save();
  if(frame.depths||frame.contour>0)shaded(ctx,list,local,frame);
  if(frame.numbers)for(const g of list){
    const v=visible(g,local,frame);
    if(v)numbers(ctx,sim,v,frame);
  }
  ctx.restore();
}
