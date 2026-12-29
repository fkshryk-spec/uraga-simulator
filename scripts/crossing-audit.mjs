// Offline QA for the simulator's reference tracks. No traffic snapshots or network.
import {itineraries,startWest} from '../src/western.js';
import {regionalLanes} from '../src/traffic-regional.js';
import {regions} from '../src/world.js';
import {tokyoLanes} from '../src/traffic-tokyo.js';
import {network,projection,leg} from '../src/traffic-graph.js';
import {setoFairways} from '../src/seto-fairways.js';
import {kurushima} from '../src/kurushima.js';
import {unproject} from '../src/coordinates.js';
import {inside,centre,entrance,routes} from '../src/zones.js';
import {bayPassages} from '../src/bay-rules.js';
import {harumiPath} from '../src/passage.js';
import ships from '../data/ships.json' with {type:'json'};

const {routes:waterways,gate,divider}=setoFairways();
const [outer,inner]=waterways.find(r=>r.id==='kurushima').rings;
const inKuru=p=>inside(p,outer)&&!inside(p,inner);
function localWater(p){
  const names=[];
  for(const r of waterways){
    if(inside(p,r.rings[0])&&!r.rings.slice(1).some(ring=>inside(p,ring)))names.push(r.name);
  }
  for(const r of [...routes,...bayPassages])if(inside(p,r.ring))names.push(r.name??(r.id==='uraga'?'浦賀水道航路':'中ノ瀬航路'));
  return names;
}
const xy=(p,q,t)=>({x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z)});
const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<.001;
const finite=p=>Number.isFinite(p.x)&&Number.isFinite(p.z);
const limits=points=>[Math.min(...points.map(p=>p.x)),Math.min(...points.map(p=>p.z)),Math.max(...points.map(p=>p.x)),Math.max(...points.map(p=>p.z))];
const separate=([l,t,r,b],[x,y,u,v])=>l>u+.001||t>v+.001||r<x-.001||b<y-.001;
export function track(id,name,points){
  if(!points?.every(finite)||points.length<2)throw Error('Invalid track '+id);
  const legs=[];
  for(let i=1;i<points.length;i++){
    const l=leg(points[i-1],points[i]);
    if(l.len>.001)legs.push({...l,index:i,box:limits([l.a,l.b])});
  }
  if(!legs.length)throw Error('Empty track '+id);
  return {id,name,legs,points,box:limits(points)};
}
const dot=(a,b)=>a.ux*b.ux+a.uz*b.uz;
function intersection(a,b){
  if(separate(a.box,b.box))return null;
  const dx=b.a.x-a.a.x,dz=b.a.z-a.a.z;
  const denom=cross(a.ux,a.uz,b.ux,b.uz);
  if(Math.abs(denom)<1e-9){
    if(Math.abs(cross(dx,dz,a.ux,a.uz))>.001)return null;
    const lo=dx*a.ux+dz*a.uz,hi=lo+dot(a,b)*b.len;
    const length=Math.min(a.len,Math.max(lo,hi))-Math.max(0,Math.min(lo,hi));
    if(length<=.001)return null;
    return {length,reverse:dot(a,b)<0};
  }
  const s=cross(dx,dz,b.ux,b.uz)/denom,t=cross(dx,dz,a.ux,a.uz)/denom;
  if(s<-.001||s>a.len+.001||t<-.001||t>b.len+.001)return null;
  return {p:xy(a.a,a.b,s/a.len),s,t};
}
// A joint may be a real crossing, a merger, or a route which merely touches.
// At an interior vertex, the four adjacent rays must alternate cyclically.
function cuts(A,B,i,j,p){
  const directions=[];
  for(const [id,route,k] of [[0,A,i],[1,B,j]]){
    const {a,b}=route.legs[k];
    const prev=near(a,p)?route.legs[k-1]?.a:a,next=near(b,p)?route.legs[k+1]?.b:b;
    if(!prev||!next)return false;
    for(const q of [prev,next])directions.push({id,bearing:Math.atan2(q.z-p.z,q.x-p.x)});
  }
  directions.sort((a,b)=>a.bearing-b.bearing);
  return directions.every((a,k)=>{
    const b=directions[(k+1)%4];
    return a.id!==b.id&&Math.abs(Math.sin((b.bearing-a.bearing)/2))>1e-7;
  });
}
export function compare(A,B){
  const result={crossings:[],reverse:0,same:0,touch:0};
  if(separate(A.box,B.box))return result;
  const seen=[];
  for(const [i,a] of A.legs.entries())for(const [j,b] of B.legs.entries()){
    const hit=intersection(a,b);
    if(!hit)continue;
    if(hit.length){
      if(hit.reverse)result.reverse+=hit.length;
      else result.same+=hit.length;
      continue;
    }
    const {p}=hit;
    if(seen.some(q=>near(q,p)))continue;
    seen.push(p);
    if(!cuts(A,B,i,j,p)){result.touch++;continue;}
    const angle=Math.acos(Math.min(1,Math.max(-1,dot(a,b))))*180/Math.PI;
    result.crossings.push({i:a.index,j:b.index,angle,...unproject(p),inKuru:inKuru(p),areas:localWater(p)});
  }
  return result;
}
const aLine=track('a','a線',gate),bLine=track('b','b線',divider);
export function westMouth(A){
  const a=compare(A,aLine),b=compare(A,bLine),l=bLine.legs[0],mid=xy(l.a,l.b,.5);
  let closest=Infinity,p;
  for(const q of A.legs){
    const nearest=projection(mid,q);
    if(nearest.d<closest){closest=nearest.d;p=nearest.pt;}
  }
  const distance=b.crossings.length?0:Math.min(...A.points.map(q=>projection(q,l).d),
    ...A.legs.flatMap(q=>divider.map(v=>projection(v,q).d)));
  const side=cross(l.ux,l.uz,p.x-mid.x,p.z-mid.z);
  return {a:a.crossings.length,b:b.crossings.length,bTouch:!!(b.touch||b.reverse||b.same),
    bSide:side>0?'北':'南',distance,applies:a.crossings.length>0&&A.points.some(inKuru)};
}
function cpu(lanes){
  return network(lanes).edges.map(e=>track(e.id,e.name,[e.legs[0].a,...e.legs.map(l=>l.b)]));
}
function guideParts(id,r){
  const data=r.chart,parts=[0];
  if(data?.alternate)parts.push(1);
  if((regions[id]?.port||regions[id]?.free)&&!regions[id].long)parts.push(2);
  if(id==='kurushima')parts.push(19);
  if(id==='kurushimaEast')parts.push(20);
  if(id==='newyork')parts.push(9,10);
  if(id==='djibouti')parts.push(11,12,13,14);
  if(id==='aomori')parts.push(15);
  if(id==='hakodate')parts.push(16);
  if(data?.fromDjibouti)parts.push(17);
  if(data?.fromMandeb)parts.push(18);
  return parts;
}
export function inventory(){
  const groups=new Map();
  function group(key,lanes){
    if(!groups.has(key))groups.set(key,{key,guides:[],cpu:cpu(lanes())});
    return groups.get(key);
  }
  const bay=group('uraga',()=>tokyoLanes);
  for(const [id,name,path] of [
    ['north','浦賀・北航（方位基準）',centre],['south','浦賀・南航（方位基準）',centre.toReversed()],
    ['inbound','浦賀・入湾（方位基準）',entrance],['outbound','浦賀・出湾（方位基準）',entrance.toReversed()],
    ['nakanose','中ノ瀬・北航（方位基準）',routes[1].axis],['harumiRun','浦賀 → 晴海',harumiPath]
  ])bay.guides.push(track(id,name,path));
  for(const [id,r] of Object.entries(itineraries)){
    if(!r.points?.length)throw Error('Missing route '+id);
    const flows=r.chart?['archive']:['N','S'];
    for(const flow of flows)for(const part of guideParts(id,r)){
      const sim=startWest(ships,id,id==='syowa'?'icebreaker':['chaophraya','ondoKure'].includes(id)?'pleasure':'container',flow,part);
      const via=({9:'ニューアーク入港',10:'ニューアーク出港',11:'多目的港方面',12:'多目的港発',13:'旧港方面',14:'旧港発',15:'岸壁発',16:'岸壁発',17:'ジブチ発',18:'マンデブ海峡発',19:'波止浜へ',20:'波止浜から'})[part];
      const suffix=via??(regions[id]?.long?regions[id].starts?.[part]?.[0]:part===2?'出港':'');
      const label=r.name+(suffix?'（'+suffix+'）':part?'（開始設定 '+part+'）':'');
      const key=r.chart?id+(regions[id]?.long?'.'+part:''):'seto.'+flow;
      const g=group(key,()=>regionalLanes(sim));
      const a=track(id+(part?'.'+part:''),label,sim.west.path);
      a.channel=sim.west.westPath&&sim.west.tide.required;
      g.guides.push(a);
      // A synthetic reciprocal check uses the correct passage for the
      // new direction. It is not a selectable reverse sailing mode.
      if(id==='akashiKure'){
        const opposite=flow==='N'?sim.west.westPath:sim.west.main;
        const t=track('reverseKure','呉 → 明石（検査用反転）',opposite.toReversed());
        t.channel=flow==='N'?'west':'middle';t.synthetic=true;
        g.guides.push(t);
      }
    }
  }
  return [...groups.values()];
}
// Classify the *geometry* actually selected, independently of its label.
function observedChannel(track){
  const S=new Set();
  for(const a of track.legs){
    if(separate(a.box,limits(outer)))continue;
    for(let j=0;j<=Math.ceil(a.len/100);j++){
      const pos=unproject(xy(a.a,a.b,j/Math.ceil(a.len/100)));
      const channel=kurushima({...pos,heading:0}).channel;
      if(channel)S.add(channel);
    }
  }
  return [...S].join('/');
}
export function audit(groups=inventory()){
  const pairs=[],summary=[],mouth=[];
  for(const g of groups){
    function run(a,b,kind){
      const result=compare(a,b);
      pairs.push({key:g.key,kind,a:a.id,b:b.id,left:a.name,right:b.name,...result});
      return result;
    }
    for(const [i,a] of g.guides.entries()){
      const row={key:g.key,id:a.id,name:a.name,n:g.cpu.length,cuts:0,head:0,touch:0,reverse:0};
      for(const b of g.cpu){
        const r=run(a,b,'guide-cpu');
        row.cuts+=r.crossings.length;row.head+=r.crossings.filter(v=>v.angle>=120).length;
        row.touch+=r.touch;row.reverse+=r.reverse;
      }
      summary.push(row);
      for(const b of g.guides.slice(i+1))run(a,b,'guide-guide');
    }
    for(const [i,a] of g.cpu.entries())for(const b of g.cpu.slice(i+1))run(a,b,'cpu-cpu');
    if(!g.key.startsWith('seto.'))continue;
    const flow=g.key.at(-1);
    for(const t of [...g.guides,...g.cpu]){
      if(!['akashiKure','reverseKure','kurushima','kurushimaEast','kurushima.19','kurushimaEast.20','kurushimaW','kurushimaE'].includes(t.id))continue;
      const hashihama=t.id.endsWith('.19')||t.id.endsWith('.20');
      const east=['reverseKure','kurushimaEast','kurushimaEast.20','kurushimaE'].includes(t.id);
      const channel=observedChannel(t);
      const expected=!hashihama&&(east===(flow==='S'))?'middle':'west';
      mouth.push({flow,id:t.id,name:t.name,east,channel,expected,hashihama,...westMouth(t)});
    }
  }
  return {groups,pairs,summary,mouth};
}
