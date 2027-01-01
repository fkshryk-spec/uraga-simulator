// All sites are examples generated for the local area. They are never AIS tracks.
import {initStock,updateStock} from './fishery-stock.js';
export const names={
  set:['定置網','Set net'],gill:['刺網','Gillnet'],longline:['はえ縄','Longline'],pots:['蛸壺','Pots'],
  trawl:['底びき網','Bottom trawl'],pair:['船びき網・2隻','Pair trawl'],purse:['まき網','Purse seine'],
  raft:['養殖いかだ','Fish farm'],drift:['流しさし網','Drift net'],komase:['こませ網','Stationary bag net'],dive:['潜水','Diving']
};
const U=Math.PI*2;
const arc=(radius,x,z,n=20)=>Array.from({length:n+1},(_,i)=>[x+radius*Math.sin(U*i/n),z+radius*Math.cos(U*i/n)]);
export function gear(method){
  let ropes=[],nets=[],ring=[],boats=[],depth=8,buoys=[],school=[0,65],anchors=[];
  const boat=(x,z,kind='fish',length=18)=>boats.push({x,z,kind,length});
  const row=(x,z,l,n)=>Array.from({length:n+1},(_,i)=>[x,z+l*i/n]);
  switch(method){
    case 'set':
      nets=[[[0,12],[0,335]],[[0,335],[-54,355],[-39,425],[31,425],[55,355],[7,335]]];
      ring=nets[1];buoys=[...row(0,12,323,8),...ring];school=[0,377];depth=13;break;
    case 'gill':case 'drift':case 'longline':case 'pots':{
      const d=method==='drift'?840:method==='gill'?340:method==='longline'?440:275;
      buoys=row(0,14,d,Math.ceil(d/55));school=[8,d/2];
      if(method==='longline'||method==='pots')ropes=[[[0,14],[0,d+14]]];
      else nets=[[[0,14],[0,d+14]]];
      if(method==='drift'){boat(0,0);depth=12;}
      break;
    }
    case 'pair':case 'trawl':{
      const pair=method==='pair',x=pair?100:4;
      boat(0,0,pair?'left':'fish',pair?20:25);
      if(pair)boat(x,0,'right',20);
      const mid=pair?50:0;
      ring=[[-2,10],[pair?x+2:2,10],[mid+15,184],[mid+5,214],[mid-5,214],[mid-15,184],[-2,10]];
      ropes=[[[-2,10],[mid-15,184]],[[pair?x+2:2,10],[mid+15,184]]];
      nets=[[[mid-15,184],[mid-5,214],[mid+5,214],[mid+15,184]]];
      depth=pair?6:13;school=[mid,163];break;
    }
    case 'purse':
      ring=arc(72,72,10,24);nets=[ring];buoys=ring.slice(0,-1);school=[72,10];
      boat(0,0,'seine',26);boat(178,86,'carrier',21);boat(72,10,'lamp',14);break;
    case 'raft':
      for(let r=0;r<3;r++)for(let c=0;c<4;c++){
        const x=c*24-36,z=27+r*24;
        nets.push([[x-10,z-10],[x+10,z-10],[x+10,z+10],[x-10,z+10],[x-10,z-10]]);
      }
      buoys=[[-50,13],[50,13],[50,90],[-50,90]];ring=[...buoys,buoys[0]];school=[12,51];break;
    case 'komase':
      boat(0,0);ropes=[[[0,7],[-34,52]],[[0,7],[34,52]]];
      nets=[[[-34,52],[-9,126],[9,126],[34,52]]];buoys=[[-34,52],[34,52],[0,126]];
      ring=[[0,7],...nets[0],[0,7]];depth=11;break;
    case 'dive':boat(0,0,'diver',12);buoys=[[0,21],[9,34]];ropes=[[[0,7],[0,21],[9,34]]];break;
    default:throw Error('Unknown gear');
  }
  if(['set','raft','gill','pots','longline'].includes(method)){
    for(let i=0;i<buoys.length;i+=method==='raft'?1:3){
      const [x,z]=buoys[i];anchors.push([[x,z],[x+(x<0?-23:23),z+9]]);
    }
  }
  return {method,ropes,nets,ring,boats,buoys,anchors,school,depth,paths:[...ropes,...nets,...anchors]};
}
export function localToWorld(p,[a,b]){
  return {x:p.x+Math.cos(p.h)*a-Math.sin(p.h)*b,z:p.z+Math.sin(p.h)*a+Math.cos(p.h)*b};
}
function gap(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a-t*dx,z-b-t*dz);
}
// A crossing is advisory. In particular the triangle between both hulls
// and the codend belongs to the gear, even away from its perimeter.
export function distance(p,own){
  const c=Math.cos(p.h),s=Math.sin(p.h),dx=own.x-p.x,dz=own.z-p.z;
  const x=dx*c+dz*s,z=-dx*s+dz*c;
  let inside=false,d=Infinity;
  for(let i=1;i<p.g.ring.length;i++){
    const [ax,az]=p.g.ring[i-1],[bx,bz]=p.g.ring[i];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  if(inside)return 0;
  for(const line of p.g.paths)for(let i=1;i<line.length;i++)d=Math.min(d,gap(x,z,line[i-1],line[i]));
  for(const boat of p.g.boats)d=Math.min(d,Math.hypot(x-boat.x,z-boat.z)-boat.length*.5);
  return Math.max(0,d);
}
export function sharedGear(g,heading){
  const points=g.ring.length?g.ring:g.buoys;
  const buoys=[];
  for(let i=0;i<Math.min(4,points.length);i++){
    const index=Math.round(i*(points.length-1)/(Math.min(4,points.length)-1||1));
    const {x,z}=localToWorld({x:0,z:0,h:heading},points[index]);
    buoys.push([Math.round(x),Math.round(z)]);
  }
  return {method:g.method,deployed:true,range:Math.ceil(Math.max(1,...g.paths.flat().map(([x,z])=>Math.hypot(x,z)))),buoys};
}
export function region({lon,lat}){
  if(lat>33.2&&lat<34.95&&lon>131.45&&lon<135.45)return 'seto';
  if(lat>34.8&&lat<35.85&&lon>139.51&&lon<140.2)return 'tokyo';
  if(lat>34.66&&lat<35.49&&lon>=138.92&&lon<=139.51)return 'sagami';
  if(lat>30.9&&lat<31.85&&lon>130.48&&lon<130.95)return 'kagoshima';
  return 'coast';
}
// Regions select only a small neighbourhood of examples. No preloaded
// nationwide fish stock, real fishing rights or operator data is involved.
function methods(where,night,month){
  switch(where){
    case 'seto':return [night?'drift':'komase','pair','raft',night?'komase':'gill','pots','set'];
    case 'tokyo':return ['pair','gill','trawl','longline','raft',month<=4?'set':'pots'];
    case 'sagami':return ['set','purse','longline','gill','dive','pots'];
    case 'kagoshima':return ['raft','purse','set','longline','dive','gill'];
    default:return ['gill','trawl','pots','purse','longline','dive'];
  }
}
const wet=(coast,p)=>!coast?.outside?.(p)&&!coast?.inland?.(p.x,p.z);
function clear(coast,p){
  if(!wet(coast,p))return false;
  for(const path of p.g.paths){
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[a,b]=path[j],n=Math.ceil(Math.hypot(x-a,z-b)/24);
      for(let i=0;i<=n;i++)if(!wet(coast,localToWorld(p,[x+(a-x)*i/n,z+(b-z)*i/n])))return false;
    }
  }
  return p.g.boats.every(b=>wet(coast,localToWorld(p,[b.x,b.z])));
}
export function fitTrawl(p,sample){
  if(!sample||p.g.method!=='trawl')return;
  const depth=sample(p,[0,210]);
  if(Number.isFinite(depth)&&depth>2){
    p.g.depth=Math.min(115,Math.max(1,depth-.35));
    if(p.school){p.school.depth=Math.max(.6,p.g.depth-1);p.school.bed=depth;}
  }
}
export function localGrounds(s,position,night,sample){
  const a=s.own,where=region(position),month=new Date((s.epoch||0)+9*3600000).getUTCMonth()+1;
  const result=[];
  const course=s.feed?.weather?.currentTo;
  const candidates=methods(where,night,month);
  for(let k=0;k<candidates.length;k++){
    const method=candidates[k],g=gear(method);
    for(let j=0;j<15;j++){
      const brg=a.heading+([.40,-.46,1.48,-1.39,2.56,-2.48][k])+j*2.40;
      const radius=[276,430,706,864,1040,1300][k]+28*j;
      const h=method==='drift'&&Number.isFinite(course)?(course-90)*Math.PI/180:brg+Math.PI;
      const p={x:a.x+radius*Math.sin(brg),z:a.z-radius*Math.cos(brg),h,g};
      if(distance(p,a)<150||result.some(b=>distance(p,b)<150||distance(b,p)<150)||!clear(s.coast,p))continue;
      // These are habitat limits of this coastal exercise, not legal zones.
      const bed=sample?.(p,g.school);
      const span={trawl:[5,115],raft:[3,50],set:[6,70],dive:[2,26],pots:[3,60]}[method];
      if(span&&Number.isFinite(bed)&&(bed<span[0]||bed>span[1]))continue;
      const site={...p,start:s.time,home:p};
      fitTrawl(site,sample);
      initStock(site,where,s,sample);
      result.push(site);break;
    }
  }
  return result;
}
export function advance(p,s){
  const t=Math.max(0,s.time-p.start),{x,z,h}=p.home;
  const g=p.g;
  if(g.method==='pair'||g.method==='trawl'){
    // Follow a bounded arc. Stop the tow when hauling or reaching land.
    const phase=t%420,dt=Math.max(0,t-(p.prev??0));
    p.prev=t;
    const heading=p.h+dt*(phase<386?.0085:0);
    const q={x:x+180*(Math.cos(h)-Math.cos(heading)),z:z+180*(Math.sin(h)-Math.sin(heading)),h:heading,g};
    p.moving=phase<386&&clear(s.coast,q);
    if(p.moving)Object.assign(p,q);
  }else if(g.method==='drift'){
    const v=Math.min(1.2,s.feed?.weather?.currentSpeed??.37),d=t*v;
    const q={x:x+Math.cos(h)*d,z:z+Math.sin(h)*d,h,g};
    if(clear(s.coast,q))Object.assign(p,q);
    p.moving=false;
  }else if(g.method==='purse'){
    const a=t/65,b=g.boats[0],u=g.boats[1];
    const q={x:72-72*Math.cos(a),z:10-72*Math.sin(a)};
    if(wet(s.coast,localToWorld(p,[q.x,q.z])))Object.assign(b,{...q,heading:a});
    const dz=86+16*Math.sin(t/45);
    if(wet(s.coast,localToWorld(p,[u.x,dz]))){u.z=dz;u.heading=.35*Math.cos(t/45);}
    p.moving=true;
  }
  const sh=p.school,near=distance(p,s.own)<100;
  updateStock(p,s,near);
  sh.x=g.school[0]+Math.cos(sh.heading+t*sh.speed/12)*(near?28:10);
  sh.z=g.school[1]+Math.sin(sh.heading+t*sh.speed/12)*(near?26:10);
}
