import {forwardAim} from './contact-helm.js';
import {tokyoLanes} from './traffic-tokyo.js';
import {suffix,network,along,projection,buildPath,pointAhead,label} from './traffic-graph.js';
import {prepareWestVoyages} from './traffic-regional.js';
export {adjustKurushima} from './traffic-regional.js';
import {safeWater} from './traffic-water.js';
import {destinationOf,ports} from './destinations.js';
import {KNOT} from './dynamics.js';
import {zone,fromYokosukaLine} from './zones.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const dot=(a,b)=>a.ux*b.ux+a.uz*b.uz;
// Check the whole approach to a lane, including its heading. Never join an
// opposite lane, or treat a side entrance as an end-gate entrance.
function seaLink(t,p,sim,e){
  const len=distance(t,p);
  if(len<2)return true;
  const heading=Math.atan2(p.x-t.x,t.z-p.z);
  let last=t.zone?.id;
  for(let i=1,n=Math.ceil(len/65);i<=n;i++){
    const a={x:t.x+(p.x-t.x)*i/n,z:t.z+(p.z-t.z)*i/n,heading};
    if(!safeWater(sim,t,a))return false;
    const z=zone(a);
    if(z.id){
      if(z.wrong&&!(e.id==='yos'&&last==='uraga'&&fromYokosukaLine(a)>=0))return false;
      if(!last&&(z.id==='nakanose'||z.index!==(z.north?3:6)))return false;
    }
    last=z.id;
  }
  return true;
}
function candidates(t,net){
  const dir={ux:Math.sin(t.heading),uz:-Math.cos(t.heading)},choices=[];
  for(const e of net.edges){
    if(t.zone?.id==='uraga'&&(t.zone.north?!['uragaN','northGate','yos'].includes(e.id)&&
        !(e.from==='join'&&fromYokosukaLine(t)>720):e.id!=='uragaS'))continue;
    if(t.zone?.id==='nakanose'&&e.id!=='nakanose')continue;
    let best=null;
    for(let j=0;j<e.legs.length;j++){
      const l=e.legs[j],cos=dot(dir,l),q=projection(t,l);
      if(q.d>2750||cos<.32||q.s>l.len-30)continue;
      const score=q.d+Math.max(850,q.d)*1.65*(1-cos);
      if(!best||score<best.score)best={j,score,e,q};
    }
    if(best)choices.push(best);
  }
  return choices.sort((a,b)=>a.score-b.score);
}
function choose(t,net,dest,sim){
  const choices=candidates(t,net);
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
      const joiningLane=!t.zone?.id&&q.d>Math.max(45,t.spec.beam*1.8)?e.id:null;
      list.push({goal,edges,path,merge,cost,look,joiningLane});
    }
    list.sort((a,b)=>a.cost-b.cost);
    for(const option of list)if(seaLink(t,option.merge,sim,option.edges[0]))return option;
  }
  return null;
}

export function prepareVoyages(sim){
  if(sim.west)return prepareWestVoyages(sim);
  const net=network(tokyoLanes);
  sim.giveWayIn=0;sim.contactAlert=null;
  for(const t of sim.traffic){
    if(t.line||!t.active||!t.speed)continue;
    const dest=t.exercisePort??destinationOf(t.destinationRaw);
    const follows=!t.zone?.id||!t.zone.wrong&&Math.abs(t.zone.along)>=.7;
    const pick=!t.restricted&&t.speed>=KNOT&&follows&&safeWater(sim,t,t)&&choose(t,net,dest,sim);
    if(!pick){
      // Retain the original AIS details as a stationary reference. A COG
      // alone gives no licence to extrapolate across a port or a fairway.
      t.routeHeld=true;t.speed=t.dx=t.dz=0;t.track=t.voyage=null;
      continue;
    }
    const {edges,path,goal,look}=pick,id=edges.at(-1).to;
    const info=ports[id];
    const v=t.voyage={id,destination:info[0],destinationEn:info[2],source:t.exercisePort&&goal?'exercise':goal?'ais':'inferred',
      edges,path,i:0,look,joiningLane:pick.joiningLane,radius:Math.max(170,2.2*t.spec.length),arrived:false,
      remaining:distance(t,path[0].b)+path[0].after,merge:pick.merge};
    label(v);
  }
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
    v.merge=null;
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
  const p=forwardAim(t,v.merge??lead,l,v.look);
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
  // A through vessel leaves the exercise at the seaward end of the
  // shipping lane. It must not anchor in the path of all following ships.
  const exit=['ocean','kii','kanmon','malacca-exit-0','malacca-exit-1','sunda-exit-0','sunda-exit-1'].includes(v.id)
    // Both ends at Irago are through points. In particular the end off
    // Kinjo is still mid-channel. Keep individual berth destinations intact.
    ||v.id==='irago-exit-0'||v.id==='irago-exit-1'
    ||['havana','mariel','cubaLoop'].includes(v.edges?.[0]?.route);
  if(v.remaining<=stopAt){v.arrived=true;if(exit)t.active=false;return 0;}
  if(exit)return 1;
  return clamp(Math.sqrt((v.remaining-stopAt)/Math.max(330,4*t.spec.length)),.07,1);
}
