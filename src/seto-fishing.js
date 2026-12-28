import {celestial} from './celestial.js';
import {fixedEpoch,project} from './coordinates.js';
import {inBisanArea} from './bisan-geometry.js';
import {network} from './traffic-graph.js';
import {westernLanes} from './traffic-west.js';
import {zone} from './zones.js';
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
const westExit=['N2','bisanNorth',[133.6300,34.3159]];
const bisanModes=new Set(['bisan','mizushima','tamashima','okayama','uno','takamatsu','akashiKure']);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A sparse exercise at departure. Use Bisan's sunrise even when the voyage
// starts at Akashi. The time windows and site counts are model assumptions.
function bisanPlan(epoch){
  const local=new Date(epoch+9*3600000);
  const month=local.getUTCMonth()+1,hour=local.getUTCHours();
  const sun=celestial(epoch,{lon:133.95,lat:34.4}).sun[1];
  const daylight=sun>=Math.sin(-.83*Math.PI/180);
  const morning=daylight&&hour<12;
  const drift=month>=4&&month<=11&&(hour>=18||hour<12&&!daylight);
  // Represent the spring sand-lance fishery through mid-April.
  const komase=morning&&month>=2&&(month<4||month===4&&local.getUTCDate()<=15);
  const leisure=month>=7&&month<=9&&[0,6].includes(local.getUTCDay())&&hour>=12&&hour<16;
  const codes=drift||!daylight?['B1','N1','W1']:['B1','B2','N1','W1','M1'];
  const sites=bisan.filter(([id])=>morning||codes.includes(id));
  // One more drift-net site near the western exit, within the eight-site cap.
  if(drift)sites.splice(1,0,westExit);
  return {sites,drift,komase,leisure};
}

function fishingBoat([code,fairway,start,end,knots=0,phase=0],plan){
  const a=project(...start),b=end?project(...end):a,length=distance(a,b);
  const course=end?Math.atan2(b.x-a.x,a.z-b.z):Math.PI*.69;
  const boat={
    id:'sim-fish-'+code,name:'操業漁船 '+code,exercise:true,active:true,navStatus:7,
    spec:{model:'fishing',length:18,beam:4.8,draft:1.6,fishingMethod:end?'trawl':'net'},
    fishingRun:{fairway,course,speed:knots*KNOT},line:[{...a,d:0},{...b,d:length}],
    d:length*phase,dir:1,heading:course,speed:0,dx:0,dz:0,...a
  };
  if(end)stepFishing(boat,0);
  if(plan){
    boat.seasonalBoat=true;
    // Show the span centred on the boat. These stationary training marks
    // do not predict the subsequent drift or the submerged net footprint.
    if(plan.drift&&(code==='B1'||code==='N2')){
      boat.gear={kind:'drift',bearing:0,length:600};
      boat.name='流し網漁船 '+code;
    }else if(plan.komase&&(code==='B1'||code==='N1')){
      boat.gear={kind:'komase',bearing:0,length:200};
      boat.name='こませ網漁船 '+code;
    }
  }
  return boat;
}

// The north-south spans count in the clearance test, including AIS fixes
// displayed as references inside the player's departure clearance circle.
function place(sim,boat){
  const reach=(boat.gear?.length??0)/2;
  const gap=t=>Math.hypot(t.x-boat.x,Math.max(0,Math.abs(t.z-boat.z)-reach-(t.gear?.length??0)/2));
  if(gap(sim.own)<1000||!safeWater(sim,boat,boat,5))return false;
  const crowded=t=>{
    const small=t.spec.model==='fishing'||boat.seasonalBoat&&t.spec.model==='pleasure';
    return t.active&&(t.id===boat.id||gap(t)<(small?650:Math.max(280,t.spec.length+65)));
  };
  if(sim.traffic.some(crowded)||boat.seasonalBoat&&sim.feed?.references?.some(crowded))return false;
  sim.traffic.push(boat);
  return true;
}

// On AIS departures only, use directed passages near the start for at most
// one pleasure craft and one angling boat. Neither is fishing with gear.
// The fallback fleet models these classes separately in traffic-calendar.
function addLeisure(sim,reports){
  const slots=[];
  for(const edge of network(westernLanes(sim.epoch,sim.west.flow)).edges){
    if(!['bisan','mizushima','uko'].includes(edge.route))continue;
    for(const {a,b,len,ux,uz} of edge.legs){
      if(len<1100)continue;
      const p={x:(a.x+b.x)/2,z:(a.z+b.z)/2,heading:Math.atan2(ux,-uz)};
      const range=distance(p,sim.own);
      if(range>=1000&&range<=15000)slots.push({...p,range});
    }
  }
  slots.sort((a,b)=>a.range-b.range);
  for(const [code,label,spec] of [
    ['P1','プレジャー',{model:'pleasure',length:10,beam:3.1,draft:.8}],
    ['L1','遊漁船',{model:'fishing',length:18,beam:4.8,draft:1.6}]
  ]){
    if(reports.some(t=>t.spec.model===spec.model&&distance(t,sim.own)<=15000))continue;
    for(const {x,z,heading} of slots){
      const speed=8*KNOT;
      const boat={id:'sim-fish-'+code,name:label+' '+code,seasonalBoat:true,exercise:true,active:true,
        spec,x,z,heading,baseHeading:heading,navStatus:0,zone:zone({x,z,heading}),normal:8,checkIn:0,
        speed,dx:Math.sin(heading)*speed,dz:-Math.cos(heading)*speed};
      if(place(sim,boat))break;
    }
  }
}

export function addFishing(sim){
  if(!sim.west||sim.west.route?.chart)return;
  if(['akashi','awaji','akashiKure'].includes(sim.mode)){
    for(const site of akashi)place(sim,fishingBoat(site));
  }
  if(!bisanModes.has(sim.mode))return;
  const plan=bisanPlan(sim.epoch??fixedEpoch);
  const reports=[...sim.traffic,...(sim.feed?.references??[])].filter(t=>t.observed&&t.active&&inBisanArea(t));
  const occupied=reports.filter(t=>t.spec.model==='fishing'||t.navStatus===7).length;
  let left=plan.sites.length-occupied-sim.traffic.filter(t=>t.seasonalBoat&&t.fishingRun).length;
  for(const site of plan.sites){
    if(left<=0)break;
    if(place(sim,fishingBoat(site,plan)))left--;
  }
  if(plan.leisure&&(sim.feed?.real||sim.feed?.morning))addLeisure(sim,reports);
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
