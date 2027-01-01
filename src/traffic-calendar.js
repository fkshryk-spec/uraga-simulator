import {celestial} from './celestial.js';
import {coastalKeys} from './coastal-fleet.js';
import {unproject} from './coordinates.js';
import {ports} from './destinations.js';
import {network,projection} from './traffic-graph.js';
import {westernLanes} from './traffic-west.js';

// Only routes with a local exercise fleet. Exclude scripted encounters and
// other packed charts, which have their own departure and convoy logic.
const tokyo=new Set(['cargo','container364','container400','north','south','inbound','outbound',
  'yokosuka','harumiRun','harumi','free']);
const inland=new Set(['akashi','akashiKure','awaji','bisan','mizushima','tamashima',
  'okayama','uno','takamatsu','harima','himeji','kiiOsaka','kiiNaruto','naruto',
  'kurushima','kurushimaEast','kanmon','kanmonEast','kureKanmon','hiroshima']);

export function hasCalendarTraffic(mode){
  return tokyo.has(mode)||inland.has(mode)||coastalKeys.includes(mode?.split('-')[0])||
    /^(cargo|container364|container400|lng|cape290|roro|cable|jetfoil30|ferry73|ropax|izu118|cargoFerry121|ferry144|ferry145|ferry199|ferry224|tanker|vlcc|liner1912)(-south|-inbound|-outbound|-harumiRun)?$/.test(mode);
}

// Match the actual exercise lane, not an assumed inbound compass direction.
// The east/west trunk in Bisan is through traffic, not a harbour approach.
const harbour=node=>Object.hasOwn(ports,node)&&node!=='kii'&&node!=='kanmon';
function flow(t,edges,rush,akashi){
  if(!edges)return rush*Math.sign(Math.cos(t.heading)); // Uraga north in
  if(!rush&&!akashi)return 0;
  for(const e of edges){
    const weight=e.route==='akashi'?akashi*Math.sign(t.dx):
      rush*(Number(harbour(e.to)||e.to==='mizuin')-Number(harbour(e.from)||e.from==='mizuout'));
    if(weight&&e.legs.some(l=>l.ux*t.dx+l.uz*t.dz>0&&projection(t,l).d<.01))return weight;
  }
  return 0;
}

// Uniformly spaced sample with a repeatable phase for each departure.
function sample(list,share,phase){
  const n=Math.round(list.length*share);
  return Array.from({length:n},(_,i)=>list[(Math.floor(i*list.length/n)+phase)%list.length]);
}

// Rush hours and shares are exercise assumptions, never a historical AIS
// reconstruction. Choose from existing, already separated training slots.
export function scheduleTraffic(sim,epoch=sim.epoch){
  if(!hasCalendarTraffic(sim.mode)||sim.west?.route?.chart||!Number.isFinite(epoch))return;
  const local=new Date(epoch+9*3600000),hour=local.getUTCHours(),month=local.getUTCMonth()+1;
  const weekend=[0,6].includes(local.getUTCDay());
  const leisure=month>=7&&month<=9&&weekend&&hour>=12&&hour<16;
  const morning=hour<12&&celestial(epoch,unproject(sim.own)).sun[1]>=Math.sin(-6*Math.PI/180);
  const season=(month===12||month<=2) ? .8 : 1;
  const quiet=hour>=22||hour<4;
  const rush=weekend?0:hour===5?1:hour===17?-1:0;
  const akashi=hour>=4&&hour<7?1:hour>=12&&hour<19?-1:0;
  const edges=sim.west?network(westernLanes(epoch,sim.west.flow,sim.time)).edges:null;
  const phase=Math.abs(Math.floor(epoch/1800000));
  const groups=new Map(),keep=new Set(),small=[];
  for(const t of sim.traffic){
    if(!t.exercise||t.line||t.fishingRun||t.observed||t.reference||t.aisType!=null||
       t.id===sim.contactAlert?.id||!t.active||!t.speed||t.routeHeld||
       !/^sim-([NESMW]\d{2}|W\d{3})$/.test(t.id)||!['cargo','tanker'].includes(t.spec.model)){
      keep.add(t);
      continue;
    }
    const peak=flow(t,edges,rush,akashi);
    const large=t.spec.length>=150;
    let share=.76;
    if(quiet)share=.38;
    else if(peak<0)share=.46;
    else if(peak>0||rush||(!large&&leisure))share=1;
    else if(morning&&!large)share=.88;
    const key=peak+':'+large;
    if(!groups.has(key))groups.set(key,{large,share,slots:[]});
    groups.get(key).slots.push(t);
  }
  for(const {slots,large,share} of groups.values()){
    for(const t of sample(slots,share*season,phase)){
      keep.add(t);
      if(!large)small.push(t);
    }
  }
  // These are boats under way, not boats fishing with gear deployed. Keep
  // the existing fishingRun sites, signals, whistle and proximity behaviour.
  const fishing=sim.traffic.filter(t=>t.fishingRun);
  const available=small.filter(t=>fishing.every(b=>{
    const dz=Math.max(0,Math.abs(t.z-b.z)-(b.gear?.length??0)/2);
    return Math.hypot(t.x-b.x,dz)>=650;
  }));
  const changes=new Map();
  const boats=sample(available,leisure ? .5 : morning ? .32 : 0,phase);
  boats.forEach((t,i)=>{
    const pleasure=leisure&&i%2===0;
    const spec=pleasure?{model:'pleasure',length:10,beam:3.1,draft:.8}:
      {model:'fishing',length:18,beam:4.8,draft:1.6};
    const name=(pleasure?'プレジャー ':leisure?'遊漁船 ':'漁船 ')+t.id.slice(4);
    changes.set(t,{...t,name,spec,angling:leisure&&!pleasure,track:null,throughCandidate:false,voyage:null});
  });
  sim.traffic=sim.traffic.filter(t=>keep.has(t)).map(t=>changes.get(t)??t);
}

// Count the actual fleet in the exercise, independent of zoom and camera.
// Angling boats are included in fishing vessels and are not working nets.
export function exerciseCounts(traffic){
  let total=0,fishing=0,working=0,angling=0,pleasure=0;
  for(const ship of traffic){
    if(!ship.active||ship.reference)continue;
    total++;
    if(ship.spec.model==='pleasure')pleasure++;
    if(ship.spec.model!=='fishing')continue;
    fishing++;
    if(ship.fishingRun)working++;
    else if(ship.angling)angling++;
  }
  return {total,fishing,working,angling,pleasure};
}
