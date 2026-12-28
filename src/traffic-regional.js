import {suffix,network,projection,buildPath,pointAhead,label} from './traffic-graph.js';
import {chartLanes,chartGoal} from './traffic-charts.js';
import {safeWater} from './traffic-water.js';
import {westernLanes} from './traffic-west.js';
import {destinationOf,ports} from './destinations.js';
import {unproject} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {kurushima} from './kurushima.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const dot=(a,b)=>a.ux*b.ux+a.uz*b.uz;
function seaLink(t,p,sim){
  const len=distance(t,p);
  if(len<2||!sim.coast)return true;
  const heading=Math.atan2(p.x-t.x,t.z-p.z);
  for(let i=1,n=Math.ceil(len/clamp(t.spec.length*.45,20,70));i<=n;i++){
    const a={x:t.x+(p.x-t.x)*i/n,z:t.z+(p.z-t.z)*i/n,heading,spec:t.spec};
    if(!safeWater(sim,t,a))return false;
  }
  return true;
}
function candidates(t,net,dest,sim){
  const dir={ux:Math.sin(t.heading),uz:-Math.cos(t.heading)},choices=[];
  for(const e of net.edges){
    if(e.branch&&e.to!==dest)continue;
    let best=null;
    for(let j=0;j<e.legs.length;j++){
      const l=e.legs[j],cos=dot(dir,l),q=projection(t,l);
      // A nearby, correctly directed corridor always outranks a distant
      // destination. Never jump between the sides of a one-way fairway.
      if(q.d>(sim.west.route.chart?.port?1600:4500)||cos<.32||q.s>l.len-Math.min(30,l.len*.15))continue;
      const score=q.d+Math.max(850,q.d)*1.65*(1-cos);
      if(!best||score<best.score)best={j,score,e,q};
    }
    if(best)choices.push(best);
  }
  return choices.sort((a,b)=>a.score-b.score);
}
function choose(t,net,dest,sim){
  const choices=candidates(t,net,dest,sim);
  if(!choices.length)return null;
  for(const goal of dest?[dest,null]:[null]){
    const list=[];
    for(const {j,e,q,score} of choices){
      if(score>choices[0].score+Math.max(150,Math.min(650,choices[0].q.d*.55)))break;
      if(e.branch&&!goal)continue;
      const tail=suffix(net,e,goal);
      if(!tail)continue;
      const edges=[e,...tail.tail],path=buildPath(edges,j);
      const rem=path[0].len-q.s+path[0].after;
      if(rem<60)continue;
      const look=clamp(t.spec.length*2.2,55,530);
      const merge=pointAhead(path,0,q.s+Math.min(rem,Math.max(q.d*1.65,look)));
      const angle=(Math.sin(t.heading)*(merge.x-t.x)-Math.cos(t.heading)*(merge.z-t.z))/Math.max(distance(t,merge),1);
      if(angle<.32)continue;
      const cost=score+Math.min(rem,300000)*.0001+(1-angle)*400;
      list.push({goal,edges,path,merge,cost,look,joiningLane:q.d>Math.max(45,t.spec.beam*1.8)?e.main??e.id:null});
    }
    list.sort((a,b)=>a.cost-b.cost);
    for(const option of list)if(seaLink(t,option.merge,sim))return option;
  }
  return null;
}
export function regionalLanes(sim){
  if(sim.west?.route?.chart)return chartLanes(sim);
  return sim.west?westernLanes(sim.epoch+sim.time*1000,sim.west.flow,sim.time):[];
}
export function prepareWestVoyages(sim){
  const net=network(regionalLanes(sim));
  sim.giveWayIn=0;sim.contactAlert=null;
  for(const t of sim.traffic){
    if(!t.active||t.line||t.speed<=0)continue;
    const dest=t.exercisePort??(sim.west.route.chart?chartGoal(net.edges,t.destinationRaw):
      /小豆島|SHODO/i.test(t.destinationRaw)?'shodo':destinationOf(t.destinationRaw,true));
    const pick=net.edges.length&&!t.restricted&&t.speed>=.5*KNOT&&safeWater(sim,t,t)&&choose(t,net,dest,sim);
    if(!pick){
      // Retain the AIS fix, never sail straight ahead without a safe link.
      t.routeHeld=true;t.speed=t.dx=t.dz=0;t.track=t.voyage=null;
      continue;
    }
    const {edges,path,goal,look,joiningLane}=pick,last=edges.at(-1),id=last.to;
    const info=last.terminal?[last.terminal.ja,'',last.terminal.en]:
      ports[id];
    const v=t.voyage={id,destination:info[0],destinationEn:info[2],source:t.exercise?'exercise':goal?'ais':'inferred',
      edges,path,i:0,look,joiningLane,radius:Math.max(25,1.95*t.spec.length),arrived:false,
      remaining:distance(t,path[0].b)+path[0].after,merge:pick.merge,
      kura:edges.some(e=>e.route==='kurushima'),net};
    label(v);
  }
}
export function adjustKurushima(t,sim){
  const v=t.voyage;
  if(!v?.kura||v.arrived)return;
  const active=network(regionalLanes(sim));
  if(active===v.net)return;
  const old=v.path[v.i],idx=v.edges.findIndex(e=>e.id===old.edge.id);
  const k=v.edges.findIndex(e=>e.route==='kurushima');
  if(k<idx||k<0)return;
  const {lon,lat}=unproject(t);
  // Finish an occupied passage and clear the western separator before
  // accepting a new network. A nearest-leg jump can cross oncoming traffic.
  if(k===idx){
    const here=kurushima({lon,lat});
    if(here.channel||here.inRoute||lon>=132.869&&lon<=132.92)return;
  }
  const edges=v.edges.map(e=>active.edges.find(n=>n.id===e.id)??e);
  const path=buildPath(edges.slice(idx));
  let i=0;
  for(let j=1;j<path.length&&path[j].edge.id===old.edge.id;j++)
    if(projection(t,path[j]).d<projection(t,path[i]).d)i=j;
  v.edges=edges;v.i=i;v.path=path;v.net=active;
  label(v);
}
