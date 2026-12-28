import {ports} from './destinations.js';
import {project} from './coordinates.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const compiled=new WeakMap();
export function leg(a,b,edge){
  const len=distance(a,b);
  return {a,b,edge,len,ux:(b.x-a.x)/len,uz:(b.z-a.z)/len};
}
export function network(lanes){
  if(compiled.has(lanes))return compiled.get(lanes);
  const edges=lanes.map(e=>{
    const p=e.points.map(pair=>(e.toLocal??project)(...pair));
    const legs=p.slice(1).map((b,i)=>leg(p[i],b,e)).filter(l=>l.len>1);
    return {...e,legs,len:legs.reduce((s,l)=>s+l.len,0)};
  }).filter(e=>e.legs.length);
  const byNode=new Map();
  for(const e of edges){
    if(!byNode.has(e.from))byNode.set(e.from,[]);
    byNode.get(e.from).push(e);
  }
  const net={edges,byNode,cache:new Map()};
  compiled.set(lanes,net);
  return net;
}
export function along(p,l){return (p.x-l.a.x)*l.ux+(p.z-l.a.z)*l.uz;}
export function projection(p,l){
  const s=clamp(along(p,l),0,l.len);
  const pt={x:l.a.x+l.ux*s,z:l.a.z+l.uz*s};
  return {s,pt,d:distance(pt,p)};
}
export function buildPath(edges,start=0){
  const path=edges.flatMap((e,i)=>i?e.legs:e.legs.slice(start));
  let rem=0;
  return path.map(l=>({...l})).reverse().map(l=>{l.after=rem;rem+=l.len;return l;}).reverse();
}
export function pointAhead(path,i,d){
  let l=path[i];
  while(d>l.len&&i<path.length-1){d-=l.len;l=path[++i];}
  return {x:l.a.x+l.ux*d,z:l.a.z+l.uz*d};
}
export function label(v){
  v.routeName=v.edges.map(e=>e.name).filter((n,i,a)=>!i||a[i-1]!==n).join(' → ');
  v.routeNameEn=v.edges.map(e=>e.id).join(' → ');
}
const dot=(a,b)=>a.ux*b.ux+a.uz*b.uz;
// Avoid Naruto as a shortcut for east-west through traffic.
// Never traverse a port vertex in order to jump between opposite lanes.
export function suffix(net,first,dest){
  const key=first.id+':'+(dest||'*');
  if(net.cache.has(key))return net.cache.get(key);
  const open=[{e:first,cost:0,tail:[]}],seen=new Set();
  let result=null;
  while(open.length){
    open.sort((a,b)=>b.cost-a.cost);
    const it=open.pop(),{e,cost,tail}=it;
    if(seen.has(e.id))continue;
    seen.add(e.id);
    if(e.terminal||ports[e.to]){
      if(!dest||e.to===dest){result=it;break;}
      continue;
    }
    for(const next of net.byNode.get(e.to)||[]){
      if(next.to===e.from||seen.has(next.id))continue;
      if(/鳴門|naruto/i.test(next.name+next.id)&&!/鳴門|naruto/i.test(e.name+e.id)&&
         (!dest||!['shodo','himeji','kii'].includes(dest)))continue;
      const cosine=dot(e.legs.at(-1),next.legs[0]);
      if(cosine<-.70)continue;
      open.push({e:next,cost:cost+next.len+1200*(1-cosine),tail:[...tail,next]});
    }
  }
  net.cache.set(key,result);
  return result;
}
