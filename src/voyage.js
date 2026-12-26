import {tokyoLanes} from './traffic-tokyo.js';
import {westernLanes} from './traffic-west.js';
import {destinationOf,ports} from './destinations.js';
import {project,unproject} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {kurushima} from './kurushima.js';
import {zone,fromYokosukaLine} from './zones.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const dot=(a,b)=>a.ux*b.ux+a.uz*b.uz;
const compiled=new WeakMap();
function leg(a,b,edge){
  const len=distance(a,b);
  return {a,b,edge,len,ux:(b.x-a.x)/len,uz:(b.z-a.z)/len};
}
function network(lanes){
  if(compiled.has(lanes))return compiled.get(lanes);
  const edges=lanes.map(e=>{
    const p=e.points.map(pair=>project(...pair));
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
function along(p,l){return (p.x-l.a.x)*l.ux+(p.z-l.a.z)*l.uz;}
function projection(p,l){
  const s=clamp(along(p,l),0,l.len);
  const pt={x:l.a.x+l.ux*s,z:l.a.z+l.uz*s};
  return {s,pt,d:distance(pt,p)};
}
// Only a ship already entering Naruto is sent through that strait.
// Never traverse a port vertex in order to jump between opposite lanes.
function suffix(net,first,dest){
  const key=first.id+':'+(dest||'*');
  if(net.cache.has(key))return net.cache.get(key);
  const open=[{e:first,cost:0,tail:[]}],seen=new Set();
  let result=null;
  while(open.length){
    open.sort((a,b)=>b.cost-a.cost);
    const it=open.pop(),{e,cost,tail}=it;
    if(seen.has(e.id))continue;
    seen.add(e.id);
    if(ports[e.to]){
      if(!dest||e.to===dest){result=it;break;}
      continue;
    }
    for(const next of net.byNode.get(e.to)||[]){
      if(next.to===e.from||seen.has(next.id))continue;
      if(/鳴門|naruto/i.test(next.name+next.id)&&!/鳴門|naruto/i.test(e.name+e.id))continue;
      const cosine=dot(e.legs.at(-1),next.legs[0]);
      if(cosine<-.70)continue;
      open.push({e:next,cost:cost+next.len+1200*(1-cosine),tail:[...tail,next]});
    }
  }
  net.cache.set(key,result);
  return result;
}
function seaLink(t,p,coast){
  const len=distance(t,p);
  if(len<2||!coast)return true;
  const heading=Math.atan2(p.x-t.x,t.z-p.z);
  for(let i=1,n=Math.ceil(len/65);i<=n;i++){
    const a={x:t.x+(p.x-t.x)*i/n,z:t.z+(p.z-t.z)*i/n,heading,spec:t.spec};
    if(coast.outside(a)||coast.ground(a))return false;
  }
  return true;
}
function candidates(t,net,west){
  const dir={ux:Math.sin(t.heading),uz:-Math.cos(t.heading)},choices=[];
  for(const e of net.edges){
    if(t.track?.route==='uraga'&&(t.track.north?!['uragaN','northGate','yos'].includes(e.id):e.id!=='uragaS'))continue;
    if(t.track?.route==='nakanose'&&e.id!=='nakanose')continue;
    let best=null;
    for(let j=0;j<e.legs.length;j++){
      const l=e.legs[j],cos=dot(dir,l),q=projection(t,l);
      if(q.d>(west?5200:2750)||cos<.32||q.s>l.len-30)continue;
      if(!west&&!t.track&&e.route==='uraga'&&Math.abs(q.pt.z-t.z)>1600)continue;
      const score=q.d+Math.max(850,q.d)*1.65*(1-cos);
      if(!best||score<best.score)best={j,score,e,q};
    }
    if(best)choices.push(best);
  }
  return choices.sort((a,b)=>a.score-b.score);
}
function buildPath(edges,start=0){
  const path=edges.flatMap((e,i)=>i?e.legs:e.legs.slice(start));
  let rem=0;
  return path.map(l=>({...l})).reverse().map(l=>{l.after=rem;rem+=l.len;return l;}).reverse();
}
function pointAhead(path,i,d){
  let l=path[i];
  while(d>l.len&&i<path.length-1){d-=l.len;l=path[++i];}
  return {x:l.a.x+l.ux*d,z:l.a.z+l.uz*d};
}
function choose(t,net,dest,sim){
  const choices=candidates(t,net,!!sim.west);
  if(!choices.length)return null;
  for(const goal of dest?[dest,null]:[null]){
    const list=[];
    for(const {j,e,q,score} of choices){
      if(score>choices[0].score+(goal?1900:800))break;
      const tail=suffix(net,e,goal);
      if(!tail)continue;
      const edges=[e,...tail.tail],path=buildPath(edges,j);
      const rem=path[0].len-q.s+path[0].after;
      if(rem<60)continue;
      const look=clamp(t.spec.length*2.6,330,850);
      const merge=pointAhead(path,0,q.s+Math.min(rem,Math.max(q.d*1.65,look)));
      const angle=(Math.sin(t.heading)*(merge.x-t.x)-Math.cos(t.heading)*(merge.z-t.z))/Math.max(distance(t,merge),1);
      if(angle<.32)continue;
      const cost=score+Math.min(rem,300000)*.002+(1-angle)*800;
      list.push({goal,edges,path,merge,cost,look});
    }
    list.sort((a,b)=>a.cost-b.cost);
    for(const option of list)if(seaLink(t,option.merge,sim.coast))return option;
  }
  return null;
}
function localLeg(t,coast){
  // Where a distant lane cannot safely be joined, use a short sea reach
  // along the last reported course and do not invent a specific port call.
  if(t.zone?.id||!coast)return null;
  const a={x:t.x,z:t.z},h=t.heading;
  let b=a;
  for(let d=60;d<=12000;d+=60){
    const q={x:a.x+d*Math.sin(h),z:a.z-d*Math.cos(h),heading:h,spec:t.spec};
    if(coast.outside(q)||coast.ground(q)||zone(q).id)break;
    b=q;
  }
  if(distance(a,b)<200)return null;
  const edge={id:'local',name:'現在の針路・沿岸沖',to:'local'};
  return {edges:[edge],path:[{...leg(a,b,edge),after:0}],look:350};
}
function lanesFor(sim){
  return sim.west?westernLanes(sim.epoch+sim.time*1000,sim.west.flow,sim.time):tokyoLanes;
}
function label(v){
  v.routeName=v.edges.map(e=>e.name).filter((n,i,a)=>!i||a[i-1]!==n).join(' → ');
  v.routeNameEn=v.edges.map(e=>e.id).join(' → ');
}
export function prepareVoyages(sim){
  const net=network(lanesFor(sim));
  sim.giveWayIn=0;sim.contactAlert=null;
  for(const t of sim.traffic){
    if(t.line||!t.active||t.spec.length<50||t.speed<1*KNOT||t.restricted||
       !['cargo','tanker','passenger','container','utility','patrol'].includes(t.spec.model))continue;
    if(t.zone?.id&&(t.zone.wrong||Math.abs(t.zone.along)<.7))continue;
    const dest=t.exercisePort??destinationOf(t.destinationRaw,!!sim.west);
    const pick=choose(t,net,dest,sim)??localLeg(t,sim.coast);
    if(!pick)continue;
    const {edges,path,goal,look}=pick,id=edges.at(-1).to;
    const info=ports[id]??['沿岸沖（針路延長）','','Coastal reach'];
    const v=t.voyage={id,destination:info[0],destinationEn:info[2],source:t.exercisePort?'exercise':goal?'ais':'inferred',
      edges,path,i:0,look,radius:Math.max(170,2.2*t.spec.length),arrived:false,
      remaining:distance(t,path[0].b)+path[0].after,merge:pick.merge,
      kura:edges.some(e=>e.route==='kurushima'),net};
    label(v);
  }
}
export function adjustKurushima(t,sim){
  const v=t.voyage;
  if(!v?.kura||v.arrived)return;
  const active=network(lanesFor(sim));
  if(active===v.net)return;
  const old=v.path[v.i],idx=v.edges.findIndex(e=>e.id===old.edge.id);
  const k=v.edges.findIndex(e=>e.route==='kurushima');
  if(k<idx||k<0)return;
  const {lon,lat}=unproject(t);
  if(k===idx&&kurushima({lon,lat}).channel)return;
  const edges=v.edges.map(e=>active.edges.find(n=>n.id===e.id)??e);
  const path=buildPath(edges.slice(idx));
  let i=0;
  for(let j=1;j<path.length&&path[j].edge.id===old.edge.id;j++)
    if(projection(t,path[j]).d<projection(t,path[i]).d)i=j;
  v.edges=edges;v.i=i;v.path=path;v.net=active;
  label(v);
}
// The original lane tracker preserves the reported offset in Uraga. Hand
// over only where a new course is needed, or after a southbound departure.
export function steerVoyage(t,travel){
  const v=t.voyage;
  if(!v||v.arrived)return false;
  const {path}=v;
  let l=path[v.i];
  while(v.i+1<path.length && (along(t,l)>=l.len||distance(t,l.b)<45))l=path[++v.i];
  v.remaining=distance(t,l.b)+l.after;
  if(t.track?.route==='uraga'){
    if(!t.track.north||fromYokosukaLine(t)<(v.id==='yokosuka'?65:720))return false;
  }
  if(t.track?.route==='approach')return false;
  if(t.track?.route==='nakanose'&&l.edge.id==='nakanose'&&distance(t,v.edges.find(e=>e.id==='nakanose').legs.at(-1).b)>800){
    v.merge=null;
    return false;
  }
  if(v.merge&&(distance(t,v.merge)<v.look*.9||along(t,l)>along(v.merge,l)))v.merge=null;
  const lead=pointAhead(path,v.i,Math.max(0,along(t,l))+v.look);
  if(v.merge&&v.i>0)v.merge=null;
  const p=v.merge??lead;
  const dx=p.x-t.x,dz=p.z-t.z;
  const k=2*(Math.cos(t.heading)*dx+Math.sin(t.heading)*dz)/Math.max(1,dx*dx+dz*dz);
  t.heading+=travel*clamp(k,-1/v.radius,1/v.radius);
  t.baseHeading=t.heading;
  return true;
}
export function arrivalFactor(t){
  const v=t.voyage;
  if(!v)return 1;
  if(v.arrived)return 0;
  const stopAt=Math.max(55,t.spec.length*.65);
  if(v.remaining<=stopAt){v.arrived=true;if(['ocean','kii','kanmon'].includes(v.id))t.active=false;return 0;}
  if(['ocean','kii','kanmon'].includes(v.id))return 1;
  return clamp(Math.sqrt((v.remaining-stopAt)/Math.max(330,4*t.spec.length)),.07,1);
}
