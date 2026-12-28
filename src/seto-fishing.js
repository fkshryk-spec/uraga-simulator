import {project} from './coordinates.js';
import {KNOT} from './units.js';
import {safeWater} from './traffic-water.js';

// Exercise sites, not AIS reports or real fishing grounds. A single point
// represents tending nets. Two points describe a slow tow, including a
// pause to haul and turn at each end. See SHIP-SIGNALS.md.
const akashi=[
  ['A1','akashi',[135.04008,34.60945]],
  ['A2','akashi',[135.01555,34.60825],[135.02845,34.62395],2.5,.54],
  ['A3','akashi',[134.996,34.6223],[134.9908,34.622],1.2,.22]
];
const bisan=[
  ['B1','bisanEast',[134.21003,34.40650]],
  ['B2','bisanEast',[134.16612,34.41285],[134.17588,34.42995],2.7,.37],
  ['B3','bisanEast',[133.918,34.406]],
  ['N1','bisanNorth',[133.8116,34.3797]],
  ['S1','bisanSouth',[133.785,34.3466],[133.789,34.3482],1.4,.34],
  ['E1','ukoEast',[133.983,34.4365]],
  ['W1','ukoWest',[133.9412,34.4235]],
  ['M1','mizushima',[133.7862,34.4145],[133.7837,34.4187],1.3,.3]
];
const areas={
  akashi,awaji:akashi,akashiKure:[...akashi,...bisan],
  bisan,mizushima:bisan,tamashima:bisan,okayama:bisan,uno:bisan,takamatsu:bisan
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function addFishing(sim){
  if(!sim.west||sim.west.route?.chart||!Object.hasOwn(areas,sim.mode))return;
  for(const [code,fairway,start,end,knots=0,phase=0] of areas[sim.mode]){
    const a=project(...start),b=end?project(...end):a,length=distance(a,b);
    const course=end?Math.atan2(b.x-a.x,a.z-b.z):Math.PI*.69;
    const boat={
      id:'sim-fish-'+code,name:'操業漁船 '+code,exercise:true,active:true,navStatus:7,
      spec:{model:'fishing',length:18,beam:4.8,draft:1.6,fishingMethod:end?'trawl':'net'},
      fishingRun:{fairway,course,speed:knots*KNOT},line:[{...a,d:0},{...b,d:length}],
      d:length*phase,dir:1,heading:course,speed:0,dx:0,dz:0,...a
    };
    if(end)stepFishing(boat,0);
    // Add once at departure, after placing reported or fallback traffic.
    // Crowded sites stay vacant, even when those contacts subsequently leave.
    if(distance(boat,sim.own)<1000||!safeWater(sim,boat,boat,5))continue;
    if(sim.traffic.some(t=>t.active&&(t.id===boat.id||
      distance(t,boat)<(t.spec.model==='fishing'?650:Math.max(280,t.spec.length+65)))))continue;
    sim.traffic.push(boat);
  }
}

export function stepFishing(t,dt){
  const {course,speed}=t.fishingRun;
  if(!speed)return;
  const [a,b]=t.line;
  const heading=course+(t.dir===1?0:Math.PI);
  if(t.haul>0){
    t.haul=Math.max(0,t.haul-dt);
    t.heading=heading+Math.PI*Math.min(1,(75-t.haul)/40);
    if(!t.haul)t.dir*=-1;
    return;
  }
  t.d=Math.min(b.d,Math.max(0,t.d+speed*t.dir*dt));
  t.x=a.x+(b.x-a.x)*t.d/b.d;
  t.z=a.z+(b.z-a.z)*t.d/b.d;
  if(t.d===0||t.d===b.d)t.haul=75;
  t.heading=heading;
  t.speed=t.haul?0:speed;
  t.dx=t.speed*Math.sin(heading);
  t.dz=-t.speed*Math.cos(heading);
}
