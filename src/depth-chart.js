import {drawBayChart} from './bay-rules-chart.js';
import {depth as grid,anchorages} from '#area-data';
import {portBoxes} from './harbor-depth.js';
import {project,unproject} from './coordinates.js';
import {bowPoint} from './anchor.js';
import {shallowHull} from './safety.js';
import {depthAt} from './depth.js';
import {bayChartGrid,inBayGrid} from './bay-depth.js';
import {isDry,nearPassage} from './waterways.js';

const cache=new WeakMap(),tau=Math.PI*2;
const marks=[];
const routes=new WeakMap();

// This is the static 10 m warning. The moving vessel's draft and tide
// affect clearance separately and must not move the chart's contour.
export function routeDepthSections(path,spec){
  let byHull=routes.get(path);
  if(!byHull){byHull=new Map();routes.set(path,byHull);}
  const key=spec.length+'/'+spec.beam;
  if(byHull.has(key))return byHull.get(key);
  const sections={known:[],gaps:[],shoals:[]};
  // A shallow sample takes precedence over gaps elsewhere on the hull.
  let incomplete=false;
  const read=p=>{
    const depth=depthAt(p);
    if(depth==null)incomplete=true;
    return depth;
  };
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/25));
    const heading=Math.atan2(dx,-dz);
    const at=j=>({x:a.x+dx*j/steps,z:a.z+dz*j/steps});
    const last=i===path.length-1?steps:steps-1;
    let begin=0,kind=null;
    for(let j=0;j<=last+1;j++){
      incomplete=false;
      const next=j>last?null:shallowHull({...at(j),heading,spec},read)?'shoals':incomplete?'gaps':'known';
      if(next===kind)continue;
      if(kind)sections[kind].push({from:at(Math.max(0,begin-.5)),to:at(j>last?steps:j-.5),count:j-begin,leg:i});
      begin=j;kind=next;
    }
  }
  byHull.set(key,sections);return sections;
}

export function shoalSections(path,spec){
  return routeDepthSections(path,spec).shoals;
}

export function shoalOverlay(ctx,path,spec,w,h,X,Z,en,full=false){
  const {gaps,shoals}=routeDepthSections(path,spec);
  ctx.save();ctx.setLineDash([]);ctx.lineCap='round';
  ctx.font='bold '+(full?13:10)+'px "Times New Roman","Yu Mincho",serif';
  ctx.textAlign='left';
  let row=38;
  for(const [sections,title,color] of [
    [gaps,en?'Depth unknown':'水深欠測','#e49aff'],
    [shoals,en?'Caution · ≤ 10 m':'浅水注意 10 m以下','#ff963d']
  ]){
    let visible=false;
    ctx.beginPath();
    for(const {from,to} of sections){
      const x=X(from.x),y=Z(from.z),u=X(to.x),v=Z(to.z);
      if(Math.max(x,u)<0||Math.min(x,u)>w||Math.max(y,v)<0||Math.min(y,v)>h)continue;
      visible=true;ctx.moveTo(x,y);ctx.lineTo(u,v);
    }
    if(!visible)continue;
    ctx.lineWidth=full?7:5.5;ctx.strokeStyle='#061e34';ctx.stroke();
    ctx.lineWidth=full?4.8:3.4;ctx.strokeStyle=color;ctx.stroke();
    ctx.lineWidth=3;ctx.strokeStyle='#061e34';
    ctx.fillStyle=color;ctx.strokeText(title,11,row);ctx.fillText(title,11,row);
    row+=full?17:13;
  }
  ctx.restore();
}

// Marching squares at a fixed 10 m below nominal MSL. Use the same valid
// pixel-centre cells as depthAt. Do not close gaps using shore estimates.
// Replace the coarse cells intersecting the exercise fairways. Share the
// depth function with the hull test, HUD and sea overlay, including data gaps.
const lower=v=>(Math.floor(v*grid.cellsPerDegree-.5)+.5)/grid.cellsPerDegree;
const upper=v=>lower(v)+1/grid.cellsPerDegree;
const ports=portBoxes.map(({left,right,top,bottom,step})=>{
  const nw=unproject({x:left,z:top}),se=unproject({x:right,z:bottom});
  return {bounds:[lower(nw.lon),lower(se.lat),upper(se.lon),upper(nw.lat)],step};
});
function fineGrid({bounds,step}){
  const [w,s,e,n]=bounds,a=project(w,n),b=project(e,s);
  const width=Math.ceil((b.x-a.x)/step)+1,height=Math.ceil((b.z-a.z)/step)+1;
  const du=(e-w)/(width-1),dv=(n-s)/(height-1);
  const depth=new Float32Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const p={lon:w+du*i,lat:n-dv*j},d=depthAt(p);
    if(d>0&&(d>10||!isDry(p)))depth[j*width+i]=d;
  }
  return {bounds,local:true,width,height,du,dv,depth,mixed:[]};
}
const origin=project(0,0),unit=project(1/grid.cellsPerDegree,1/grid.cellsPerDegree);
const cellRadius=Math.hypot(unit.x-origin.x,unit.z-origin.z)/2;
// Sample only native cells which could cross the 10 m line. The simulated
// channel floor still affects the minimap, never the independent chart.
function regionalContours(){
  const g=bayChartGrid(1),{width,height,values,dlon:du,dlat:dv,lon0,lat0}=g;
  const north=lat0+(height-1)*dv,depth=new Float32Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const v=values[(height-1-j)*width+i];
    if(!v)continue;
    const p={lon:lon0+i*du,lat:north-j*dv};
    depth[j*width+i]=v<=10?(depthAt(p)??0):v;
  }
  return contours({bounds:[lon0,lat0,lon0+(width-1)*du,north],local:true,width,height,du,dv,depth,mixed:[]});
}
function contours(g){
  if(cache.has(g))return cache.get(g);
  const {depth:q,width:w,height:h}=g,masked=new Set(g.mixed),rows=g.name==='tokyo'?regionalContours():[];
  const valid=k=>q[k]>0&&q[k+1]>0&&q[k+w]>0&&q[k+w+1]>0&&!masked.has(k);
  const [west,south,east,north]=g.bounds,step=grid.cellsPerDegree;
  const nw=project(west,north),se=project(east,south);
  for(let j=0;j<h-1;j++){
    const lat=g.local?north-j*g.dv:90-(g.row+j+.5)/step;
    const top=project(west,lat).z,bottom=project(west,lat-(g.dv??1/step)).z;
    const lines=[];
    for(let i=0;i<w-1;i++){
      const k=j*w+i;
      const a=q[k]-10,b=q[k+1]-10,c=q[k+w+1]-10,d=q[k+w]-10;
      if(Math.min(a,b,c,d)>0||!valid(k))continue;
      const lon=g.local?west+i*g.du:(g.col+i+.5)/step-180;
      if(g.name==='tokyo'&&inBayGrid({lon:lon+.5/step,lat:lat-.5/step}))continue;
      // A modelled channel can cross even a wholly shallow coarse cell.
      // The new floors can only raise depths, so refine valid cells with
      // shallow corners only. Keep the 10 m port grid and use 16 m elsewhere.
      if(!g.local){
        const port=g.name==='tokyo'&&ports.find(({bounds:[w,s,e,n]})=>lon>=w-1e-8&&lon<e-1e-8&&lat<=n+1e-8&&lat>s+1e-8);
        if(port||nearPassage({lon:lon+.5/step,lat:lat-.5/step},cellRadius)){
          const bounds=[lon,lat-1/step,lon+1/step,lat];
          rows.push(...contours(fineGrid({bounds,step:port?port.step:16})));
          continue;
        }
      }
      if(Math.max(a,b,c,d)<=0)continue;
      const left=project(lon,lat).x,right=project(lon+(g.du??1/step),lat).x;
      const cuts=[],bend=a-b+c-d,det=a*c-b*d;
      // Channel floors can change discontinuously. Refine a fine-cell
      // crossing toward its shallow side rather than interpolate a line
      // through water that the simulation has already deepened.
      function crossing(a,b,side,vertical=false){
        if(!g.local)return a/(a-b);
        let shoal=a<=0?0:1,deep=1-shoal;
        for(let n=0;n<6;n++){
          const t=(shoal+deep)/2;
          const depth=depthAt({lon:lon+g.du*(vertical?side:t),lat:lat-g.dv*(vertical?t:side)});
          if(depth!=null&&depth<=10)shoal=t;else deep=t;
        }
        return shoal;
      }
      if((a>0)!==(b>0))cuts.push([crossing(a,b,0),0]);
      if((b>0)!==(c>0))cuts.push([1,crossing(b,c,1,true)]);
      if((d>0)!==(c>0))cuts.push([crossing(d,c,1),1]);
      if((a>0)!==(d>0))cuts.push([0,crossing(a,d,0,true)]);
      function segment(p,r,n=0){
        const [u,v]=p,[s,t]=r;
        if(u===s&&v===t)return;
        // Avoid drawing a 10 m plateau edge against a missing neighbour.
        if(u===s&&(u===0&&(!i||!valid(k-1))||u===1&&(i===w-2||!valid(k+1))))return;
        if(v===t&&(v===0&&(!j||!valid(k-w))||v===1&&(j===h-2||!valid(k+w))))return;
        // Follow the bilinear curve instead of cutting across a steep bank.
        if(!g.local&&n<9&&Math.abs(bend*(u-s)*(v-t))>.08){
          let x=(u+s)/2,y=(v+t)/2;
          if(Math.abs(u-s)>Math.abs(v-t))y=-(a+(b-a)*x)/(d-a+bend*x);
          else x=-(a+(d-a)*y)/(b-a+bend*y);
          if(x>=0&&x<=1&&y>=0&&y<=1){
            segment(p,[x,y],n+1);segment([x,y],r,n+1);return;
          }
        }
        const x=left+u*(right-left),z=top+v*(bottom-top),dx=(s-u)*(right-left),dz=(t-v)*(bottom-top);
        let lo=0,hi=1;
        for(const [start,delta,min,max] of [[x,dx,nw.x,se.x],[z,dz,nw.z,se.z]]){
          if(!delta){if(start<min||start>max)return;continue;}
          const a=(min-start)/delta,b=(max-start)/delta;
          lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
        }
        if(hi>lo)lines.push(x+dx*lo,z+dz*lo,x+dx*hi,z+dz*hi);
      }
      // Asymptotic decider. A zero determinant may also put entire cell
      // edges on the contour when three corners are exactly 10 m.
      if(!det&&bend){
        const p=[(a-d)/bend,(a-b)/bend];
        if(p.every(v=>v>=0&&v<=1)){for(const cut of cuts)segment(p,cut);continue;}
      }
      if(cuts.length===4){
        if(det<0)cuts.push(cuts.shift());
        segment(cuts[2],cuts[3]);
      }
      if(cuts.length>=2)segment(cuts[0],cuts[1]);
    }
    if(lines.length)rows.push({top,bottom,lines:new Float64Array(lines)});
  }
  if(!g.local)cache.set(g,rows);return rows;
}

function anchorIcon(ctx,x,y,color,size){
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.arc(0,-5,1.7,0,tau);ctx.moveTo(0,-3.3);ctx.lineTo(0,6);
  ctx.moveTo(-3,-1.5);ctx.lineTo(3,-1.5);
  ctx.moveTo(-5,1);ctx.quadraticCurveTo(0,10,5,1);
  for(const s of [-1,1]){ctx.moveTo(s*2.6,2);ctx.lineTo(s*5,1);ctx.lineTo(s*5,3.5);}
  ctx.lineWidth=3.4;ctx.strokeStyle='#071c32';ctx.stroke();
  ctx.lineWidth=1.45;ctx.strokeStyle=color;ctx.stroke();ctx.restore();
}

export function depthChart(ctx,sim,w,h,m,X,Z,en){
  const bayPack=sim.west?.geography?.mode==='bay';
  if(!sim.west||bayPack)drawBayChart(ctx,w,h,m,X,Z,en,bayPack,anchorIcon);
  if(sim.west?.route?.chart&&!bayPack)return; // No local depth grid for overseas packs.
  const g=grid.grids.find(d=>d.name===(sim.west&&!bayPack?'west':'tokyo'));
  if(!g)return;
  ctx.save();ctx.setLineDash([]);ctx.lineCap='round';ctx.beginPath();
  const ox=X(sim.own.x),oy=Z(sim.own.z);
  const labelMargin=w>400?50:36;
  let label=null,best=Infinity;
  for(const {top,bottom,lines:l} of contours(g)){
    if(Z(top)>h||Z(bottom)<0)continue;
    for(let k=0;k<l.length;k+=4){
      const x=X(l[k]),u=X(l[k+2]);
      if((x<0&&u<0)||(x>w&&u>w))continue;
      const y=Z(l[k+1]),v=Z(l[k+3]);
      ctx.moveTo(x,y);ctx.lineTo(u,v);
      const a=(x+u)/2,b=(y+v)/2;
      if(a<labelMargin||b<38||a>w-labelMargin||b>h-22||Math.hypot(a-ox,b-oy)<43)continue;
      const score=Math.abs(a-w*.3)+Math.abs(b-h*.65);
      if(score<best){best=score;label=[a,b];}
    }
  }
  ctx.lineWidth=m<.005?.85:1.35;ctx.strokeStyle='#60c8ffcf';ctx.stroke();
  ctx.textAlign='center';ctx.font='bold 10px "Times New Roman","Yu Mincho",serif';
  ctx.lineWidth=3;ctx.strokeStyle='#061e34';
  if(label){
    ctx.fillStyle='#92daff';
    const text=(en?'Caution · 10 m':'浅水注意 10 m')+(w>400?' MSL':'');
    ctx.strokeText(text,label[0],label[1]+3);ctx.fillText(text,label[0],label[1]+3);
  }
  // Reference centres only. A symbol does not grant clearance to anchor.
  while(marks.length<anchorages.length){
    const p=anchorages[marks.length];
    marks.push({...project(p.lon,p.lat),code:p.name.split(' ').at(-1),keihin:p.name.startsWith('京浜港 ')});
  }
  for(const p of marks){
    if(p.keihin)continue; // Replaced by the full anchorage outlines above.
    const x=X(p.x),y=Z(p.z);
    if(x<-8||y<-8||x>w+8||y>h+8)continue;
    anchorIcon(ctx,x,y,'#e3bbff',m<.007?.65:1);
    if(m>.031){
      const tag=en?({'晴海西':'Harumi W','那智南':'Nachi S'}[p.code]??p.code):p.code;
      ctx.fillStyle='#efcfff';ctx.strokeText(tag,x,y-10);ctx.fillText(tag,x,y-10);
    }
  }
  const a=sim.anchor;
  if(a&&a.phase!=='aweigh'){
    const x=X(a.x),y=Z(a.z),bow=bowPoint(sim.own);
    const color=a.drag?'#ff8667':'#ffdb82';
    ctx.strokeStyle=color;ctx.lineWidth=1.35;
    if(a.touchdown){
      ctx.setLineDash([4,3]);ctx.beginPath();ctx.arc(x,y,a.radius*m,0,tau);ctx.stroke();ctx.setLineDash([]);
      if(a.dragged*m>2){
        ctx.beginPath();ctx.moveTo(X(a.touchdown.x),Z(a.touchdown.z));ctx.lineTo(x,y);ctx.stroke();
      }
    }
    ctx.beginPath();ctx.moveTo(X(bow.x),Z(bow.z));ctx.lineTo(x,y);ctx.stroke();
    // If the ship would obscure the icon, lead it out from the actual point.
    const near=Math.hypot(x-ox,y-oy)<22;
    if(near){
      const dx=x<ox?-24:24,dy=y<oy?-18:18;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
      anchorIcon(ctx,x+dx,y+dy,color,1.25);
    }else anchorIcon(ctx,x,y,color,1.25);
  }
  ctx.restore();
}
