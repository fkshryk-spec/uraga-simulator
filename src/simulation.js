import {netBuoyReport} from './ais-net.js';
import {reportedStatus,applySupportModel,supportIdentity} from './ais-mooring.js';
import {workSpec} from './work-models.js';
import {moveHopper} from './harbour-works.js';
import {bridgeStep,bridgeTraffic} from './bridge-passage.js';
import {checkKurushima} from './kurushima-traffic.js';
import {monitorPassage,releasePassage} from './passage-control.js';
import {oceanStep,riverGate} from './passage-ocean.js';
import {polarStep} from './syowa.js';
import {iceContact} from './manual-ice.js';
import {patrolIds} from './patrol-register.js';
import {rigDefaults,stepRig} from './wind-rig.js';
import {windStep} from './wind-drift.js';
import {departureCurrent} from './weather.js';
import {coastSpec} from './ais-coast.js';
import {trafficFilter,civilianContact,cubaChart,merchantAppearance,reportType} from './merchant-port.js';
import {vesselKind,vesselDimensions} from './vessel-kind.js';
import {touch} from './contact-hull.js';
export {touch};
import {safeAdvance} from './traffic-water.js';
import {stepLock} from './locks.js';
import tokyoCoast from '../data/coast.json' with {type:'json'};
import {anchorStep} from './anchor.js';
import {stepBisan} from './bisan-rules.js';
import {unproject} from './coordinates.js';
import {depthAt} from './depth.js';
import {isUlcv,ulcvStep} from './ulcv.js';
import {visitStep,visitConflict,observePivot} from './winter-call.js';
import {tugStep} from './tug.js';
import {safetyScan,cleanTraffic,validContact} from './safety.js';
import {beginTurn,recordTurn} from './turn.js';
import {createBoat, setCruise, stepBoat, KNOT} from './dynamics.js';

import {breakwaterContact} from './port-marks.js';
import {landingAt,lowSpeedStep,fender,updateLines,releaseLines} from './coastal-berth.js';
import {serviceStep,receiverId} from './bunker-service.js';
import {practiceHosts} from './alongside.js';
import {nearbyQuays} from './quay-edges.js';
import {tendLines} from './mooring-work.js';
import {dockingStep,resetDocking,setDocking,stopActuators} from './docking-drive.js';
import {foilDraft} from './jetfoil.js';
export const RAD = Math.PI/180;
export const STEP = 1/60;
export const LIMIT = 12;
// The statutory display stays at LIMIT. Allow a 1 kt margin only for
// the simulator advisory in Uraga and Naka-no-Se (speed through water).
export const WARNING_KNOTS = 13;
import {METRES_PER_YARD, yards} from './units.js';
export const toYards = metres => Math.round(yards(metres));
// Pair ground track and speed from the same displacement, including
// lateral drift, current and sternway. No bearing for displayed zero SOG.
export function formatCOG(degrees){
  if(!Number.isFinite(degrees))return '---.-°';
  const tenths=(Math.round(degrees*10)%3600+3600)%3600;
  return (tenths/10).toFixed(1).padStart(5,'0')+'°';
}
function groundMotion(sim,vx,vz){
  // Keep the old read-only .sog interface in knots. Only SI speed is saved in the log.
  if(!Object.hasOwn(sim,'groundSpeed')){
    Object.defineProperty(sim,'sog',{configurable:true,get(){return this.groundSpeed/KNOT;}});
  }
  sim.groundSpeed=Math.hypot(vx,vz);
  sim.groundVx=vx;sim.groundVz=vz;
  sim.cog=sim.groundSpeed<.05*KNOT ? null : (Math.atan2(vx,-vz)/RAD+360)%360;
}
function recordTrack(sim){
  const {trail,own:{x,z}}=sim,last=trail.at(-1);
  // Sample by distance, independent of render frequency and time scale.
  if((x-last.x)**2+(z-last.z)**2<100)return;
  if(trail.length>=8192)trail.splice(0,512);
  trail.push({x,z});
}
export const START_CLEARANCE_YD = 1000;
// Match the HUD's centre-to-centre convention, without rounding to whole yards.
// A micrometre absorbs lat/lon projection roundoff at the inclusive boundary.
const clearAtStart = (own,ship) => dist(own,ship) > START_CLEARANCE_YD * METRES_PER_YARD + 1e-6;
import places from '../data/places.json' with {type:'json'};
import {zone,project,entranceInfo,trainingResult,projectedMarks} from './zones.js';
import {settleHelm} from './orders.js';
import {stepAutomatic,blendOrders,manualControl} from './auto-steering.js';
import {stepHeading} from './steady.js';
import {touchesRaft} from './rafts.js';
import {resumeCpu} from './asd-targets.js';
import {passengerTraffic,updateSchedule} from './scheduled.js';
import {advanceCourse,initTrafficTrack,updateTrack} from './traffic-route.js';
import {radioTick} from './radio.js';
import {shipLabel} from './ship-label.js';
import {periodKeys,isPeriodVessel} from './carrier-register.js';
import {coastalAppearanceFor,coastalKeys} from './coastal-fleet.js';
import {planTraffic} from './giveway.js';
import {checkHayatomo} from './hayatomo-traffic.js';
import {prepareVoyages} from './voyage.js';
export {project};
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
export const DEFAULT_MODE='north';
export const situations={
  cargo:['container',139.781,35.218,0,12],
  anchorPractice:['container',139.7092222,35.4462778,0,0],
  bunkerPractice:['bunker95',139.7313333,35.4560556,0,0],
  tugPractice:['container',139.7313333,35.4560556,0,0],
  kurofune:['kurofune',139.781,35.218,0,8],
  destroyer118a:['destroyer118a',139.781,35.218,0,12],
  destroyer118b:['destroyer118b',139.781,35.218,0,12],
  escort197:['escort197',139.781,35.218,0,12],
  escort248:['escort248',139.781,35.218,0,12],
  escort150:['escort150',139.781,35.218,0,12],
  escort161:['escort161',139.781,35.218,0,12],
  escort133:['escort133',139.781,35.218,0,12],
  transport80:['transport80',139.781,35.218,0,10],
  transport120:['transport120',139.781,35.218,0,10],
  opv90:['opv90',139.781,35.218,0,12],
  usCruiser:['usCruiser',139.781,35.218,0,12],
  carrier337:['carrier337',139.781,35.218,0,12],
  lha257:['lha257',139.781,35.218,0,12],
  usCarrier:['usCarrier',139.781,35.218,0,12],
  historic263:['historic263',139.781,35.218,0,12],
  ...Object.fromEntries(periodKeys.map(id=>[id,[id,139.781,35.218,0,12]])),
  destroyer129:['destroyer129',139.781,35.218,0,12],
  historic132:['historic132',139.68665,35.28822,78,3],
  yoshikura:['ropax',139.65565,35.29592,215,0],
  taura:['ropax',139.64044,35.29839,260,0],
  north:['escort',139.781,35.218,0,12],
  pivot:['escort',139.694,35.095,288,0],
  escort190:['escort190',139.781,35.218,0,12],
  yokosuka:['escort',139.781,35.218,0,12],
  inbound:['escort',139.7431,35.0865,14.4,12],
  outbound:['escort',139.773,35.219,194.4,12],
  pinnace:['pinnace',139.788,35.246,0,0],
  cutterWhite:['cutterWhite',139.788,35.246,0,0],
  cutter9:['cutter9',139.788,35.246,0,0],
  outside:['pleasure',139.788,35.246,0,0],
  free:['pleasure',139.7845,35.246,0,0],
  south:['escort',139.7104,35.323,145,12],
  container364:['container364',139.781,35.218,0,12],
  encounter:['escort',139.781,35.218,0,12],
  ferry:['pleasure',139.774,35.189,30,0],
  vhfFerry:['pleasure',139.774,35.189,30,0],
  fast:['pleasure',139.788,35.246,110,0],
  harumiRun:['escort',139.781,35.218,0,12],
  harumi:['pleasure',139.771,35.642,55,0]
};
export const alongsideStarts=[];
const commonHosts=['escort','escort150','coastal499',...patrolIds];
// A dedicated Uraga helm. Do not advertise these as merchant routes.
export const patrolRoutes=patrolIds.flatMap(key=>['north','south','free','inbound','outbound','harumiRun'].map(route=>{
  const scenario=route==='north'?key:key+'-'+route;
  situations[scenario]=[key,...situations[route].slice(1)];
  return {scenario,key,route};
}));
const alongsideChoices={yoshikura:[...commonHosts,'escort161','escort133','cruise230'],taura:commonHosts};
for(const [area,choices] of Object.entries(alongsideChoices))for(const key of choices){
  const scenario=area+'-'+key;
  situations[scenario]=[key,...situations[area].slice(1)];
  alongsideStarts.push({area,key,scenario});
}
const initialPose=([,lon,lat,heading])=>({...project(lon,lat),heading:heading*RAD});
export const START=initialPose(situations[DEFAULT_MODE]);
export const FREE_START=initialPose(situations.free);
const englishLights=['Kannon Saki','Ashika Shima','Daini Kaiho','Tsurugi Saki'];
export const PLACES = [
  ...projectedMarks.filter(m=>m.type==='lighthouse').map((m,i)=>({...m,ja:m.name,en:englishLights[i]})),
  ...places.map(p=>({...p,...project(p.lon,p.lat)}))
];

// Index the actual polygon edges, not a lower resolution chart bitmap.
// Small row buckets speed up parity tests, including narrow harbour entrances.
import {availableSpace} from './limits.js';
export function makeCoast({polygons,bounds,closed=[],terrainCount=polygons.length}) {
  const [west,north,east,south]=bounds;
  const bands = new Map();
  const row = z => Math.floor(z/64);
  for(const [i,ring] of polygons.entries()) {
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring) {
      const edge={x,z,u,v,left:Math.min(x,u),right:Math.max(x,u)};
      if(i>=terrainCount)edge.fixtureRing=i+1;
      for(let k=row(Math.min(z,v)); k<=row(Math.max(z,v)); k++) {
        if(!bands.has(k)) bands.set(k,[]);
        bands.get(k).push(edge);
      }
      x=u; z=v;
    }
  }
  function inland(x,z) {
    let on=false,fixtures;
    for(const s of bands.get(row(z))||[]) {
      if(s.right>=x && (s.z>z)!==(s.v>z) && x<s.x+(z-s.z)*(s.u-s.x)/(s.v-s.z)){
        // Overlapping solid piers must not cut holes in each other or the shore.
        if(s.fixtureRing){
          fixtures??=new Set();
          if(!fixtures.delete(s.fixtureRing))fixtures.add(s.fixtureRing);
        }else on=!on;
      }
    }
    return on||!!fixtures?.size;
  }
  function ground(b) {
    if(polygons===tokyoCoast.polygons&&breakwaterContact(b,touch))return true;
    const {x,z,heading,spec:{length,beam}}=b;
    const c=Math.cos(heading), s=Math.sin(heading);
    const hw=beam/2, hl=length/2;
    const rx=Math.abs(c)*hw+Math.abs(s)*hl, rz=Math.abs(s)*hw+Math.abs(c)*hl;
    for(let k=row(z-rz);k<=row(z+rz);k++) {
      for(const a of bands.get(k)||[]) {
        if(a.left>x+rx || a.right<x-rx) continue;
        // Local hull frame. The three separating axes are the two hull
        // axes and the normal to the coastline segment.
        const x1=(a.x-x)*c+(a.z-z)*s, y1=(a.x-x)*s-(a.z-z)*c;
        const x2=(a.u-x)*c+(a.v-z)*s, y2=(a.u-x)*s-(a.v-z)*c;
        if(Math.min(x1,x2)>hw || Math.max(x1,x2)<-hw ||
           Math.min(y1,y2)>hl || Math.max(y1,y2)<-hl) continue;
        if(Math.abs(x1*y2-x2*y1)<=hw*Math.abs(y2-y1)+hl*Math.abs(x2-x1)) return true;
      }
    }
    return inland(x,z);
  }
  const outside = p => availableSpace(p,bounds,closed)<0;
  function nearbyEdges({x,z},span){
    const found=new Set();
    for(let k=row(z-span);k<=row(z+span);k++)
      for(const a of bands.get(k)??[])if(a.left<=x+span&&a.right>=x-span)found.add(a);
    return found;
  }
  return {inland,ground,outside,bounds,closed,nearbyEdges};
}

export function trafficModel(p,id,overseas=false){
  const patrol=coastSpec(p,id,overseas);
  if(patrol)return patrol;
  // Preserve the broad traffic classes used for route planning. A container
  // ship, for example, still follows the same rules as other cargo ships.
  const kind=vesselKind(p);
  const model=kind==='container'?'cargo':kind==='ferry'?'passenger':kind==='tug'?'utility':
    kind==='generic'?([36,37].includes(Number(p.type))?'pleasure':'utility'):kind;
  const work=workSpec(p,model);
  if(work)return work;
  const spec={model,...vesselDimensions(p)};
  if(kind==='cargo')spec.appearance='generalCargo';
  if(kind==='container')spec.appearance=spec.length>=330?'container364':'container';
  if(kind==='tug')spec.appearance='tug';
  return spec;
}

function contact(id,name,spec,pos,course,knots) {
  const heading=course*RAD;
  const normal=knots;
  const initial=zone({...pos,heading});
  if(initial.limit)knots=Math.min(knots,LIMIT);
  return {id,name,spec,...pos,heading,baseHeading:heading,zone:initial,normal,speed:knots*KNOT,
    dx:Math.sin(heading)*knots*KNOT,dz:-Math.cos(heading)*knots*KNOT,active:true,checkIn:0};
}
export function readTraffic(snapshot,ships,own,observed=false,references=null) {
  const list=[];
  const allow=trafficFilter(own?.chartKey),merchant=cubaChart(own?.chartKey)||own?.chartKey==='djibouti';
  if(!observed&&snapshot.exerciseFleet){
    for(const entry of snapshot.exerciseFleet()){
      if(allow&&!civilianContact(entry))continue;
      const {id,name,spec,pos,course,knots,exercisePort}=entry;
      if(merchant&&!['cargo','tanker'].includes(spec.model))continue;
      if(!clearAtStart(own,pos))continue;
      const t=contact(id,name,spec,pos,course,knots);
      t.exercise=true;t.exercisePort=exercisePort;
      initTrafficTrack(t);
      list.push(t);
    }
  }
  for(const {id,geometry,properties:p} of snapshot.features) {
    if(p?.kind!=='vessel'||netBuoyReport(p)||geometry?.type!=='Point'||!Array.isArray(geometry.coordinates)||!geometry.coordinates.slice(0,2).every(Number.isFinite))continue;
    const pos=project(...geometry.coordinates);
    const reference=!clearAtStart(own,pos);
    if(reference&&(!observed||!references))continue;
    if(allow&&!allow(p))continue;
    const type=allow?reportType(p):p.type,nav=reportedStatus(p);
    const spec=trafficModel(allow?{...p,type:Number(type)}:p,id,!!allow);
    if(!allow&&nav===5&&!spec.workKey)applySupportModel(p,spec);
    else if(!allow)Object.assign(spec,supportIdentity(p));
    if(!allow&&!spec.jcg&&!spec.naval&&!spec.workKey&&['cargo','tanker'].includes(spec.model)){
      const appearance=coastalAppearanceFor(p,id);
      if(appearance){spec.appearance=appearance;spec.appearanceEstimate=true;}
    }
    if(merchant&&!spec.workKey)merchantAppearance(p,spec);
    if(Number.isFinite(p.draught)&&p.draught>0&&p.draught<=25.5)spec.draft=p.draught;
    const course=[p.cog,p.heading].find(a=>Number.isFinite(a)&&a>=0&&a<360);
    const stationary=nav===1 || nav===5 || course==null;
    const knots=stationary?0:clamp(p.sog||0,0,102.2);
    const bearing=knots===0 && Number.isFinite(p.heading) && p.heading>=0 && p.heading<360 ? p.heading : course??0;
    const t=contact(id,spec.naval?spec.name:shipLabel(p.name,id)||String(id),spec,pos,bearing,knots);
    t.aisType=type;
    t.flag=p.flag;
    if(!spec.naval)t.mmsi=p.mmsi;
    t.destinationRaw=!spec.naval&&typeof p.destination==='string'?p.destination:'';
    t.navStatus=nav;
    t.noBearing=course==null;
    if(nav===5){
      t.moored=true;
      if(!Number.isFinite(p.heading)||p.heading<0||p.heading>=360){t.headingMissing=true;t.reportedAxis=t.heading;}
    }
    t.restricted=[2,3,4,6,7,8].includes(nav);
    if(nav===6){t.normal=t.speed=t.dx=t.dz=0;}
    t.seen=Date.parse(p.seen);
    if(observed){
      // Keep the measured COG/SOG for labels. Limits on the simulated
      // motion are applied separately, without adding current twice.
      t.observed=true;t.speed=(nav===6?0:knots)*KNOT;
      t.reportedSog=Number.isFinite(p.sog)&&p.sog>=0&&p.sog<102.3?p.sog:null;
      t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
    }
    // Inside the initial clearance circle, preserve the report for the
    // overlay without adding an obstacle or a fictitious CPA prediction.
    if(reference){
      references.push({...t,reference:true,speed:0,dx:0,dz:0});
      continue;
    }
    initTrafficTrack(t);
    list.push(t);
  }
  // Additional prototypes can opt in to one placement via ships.json alone.
  for(const [id,spec] of Object.entries(ships)) {
    if(observed || !spec.spawn || allow) continue;
    const {lon,lat,course,knots}=spec.spawn;
    const pos=project(lon,lat);
    if(clearAtStart(own,pos)) list.push(contact(id,spec.name,spec,pos,course,clamp(knots,0,spec.maxKnots)));
  }
  return list;
}

// Keep each civilian ship independent of the geographic exercise.
import {foilTrack,foilStart} from './foil-track.js';
export const merchantRoutes=[];
for(const [id,key] of [['cargo','container'],['cadetGinga','cadetGinga'],['cadetSeiun','cadetSeiun'],['cadetNippon','cadetNippon'],['cadetKaiwo','cadetKaiwo'],['container364','container364'],['container400','container400'],['lng','lng'],['cape290','cape290'],['roro','roro'],['cable','cable'],['bunker95','bunker95'],...coastalKeys.map(id=>[id,id]),['jetfoil30','jetfoil30'],['ferry73','ferry73'],['ropax','ropax'],['izu118','izu118'],['cargoFerry121','cargoFerry121'],['ferry144','ferry144'],['ferry145','ferry145'],['ferry199','ferry199'],['cruise230','cruise230'],['ferry224','ferry224'],['tanker','tanker'],['vlcc','vlcc'],['liner1912','liner1912']]){
  for(const route of ['north','south','inbound','outbound','harumiRun']){
    if(route==='harumiRun'&&!['cargo','ropax',...coastalKeys].includes(id))continue;
    const scenario=route==='north'?id:id+'-'+route;
    situations[scenario]=[key,...(foilTrack(route,key)?foilStart(route):situations[route].slice(1))];
    merchantRoutes.push({scenario,key,route});
  }
}
export function startSim(ships,snapshot,coast,mode=DEFAULT_MODE) {
  const scenario=mode;
  const [model,lon,lat,hdg,knots]=situations[scenario];
  if(ships[model]?.patrol)mode=patrolRoutes.find(r=>r.scenario===scenario)?.route??mode;
  if(isPeriodVessel(mode)||['escort197','escort248','escort150','escort161','escort133','opv90','transport80','transport120','lha257','carrier337','usCruiser','usCarrier','kurofune','historic263','destroyer129','destroyer118a','destroyer118b'].includes(mode))mode='north';
  const local=alongsideStarts.find(e=>e.scenario===scenario);
  if(local)mode=local.area;
  const merchant=merchantRoutes.find(e=>e.scenario===scenario);
  if(merchant&&scenario!=='cargo'&&scenario!=='container364')mode=merchant.route;
  const {x,z}=project(lon,lat);
  const own=setCruise(createBoat(ships[model],x,z,hdg*RAD),knots);
  const scheduled=passengerTraffic(ships,mode);
  if(mode==='encounter'){
    for(const [id,label,spec,lon,lat,kt] of [
      ['demo-container364','コンテナ船364m級（演習）',{model:'cargo',appearance:'container364',length:364,beam:50.6},139.774,35.228,11],
      ['demo-cargo','SIM Cargo 105',{model:'generalCargo',length:105,beam:14.6},139.771,35.235,10],
      ['demo-utility','SIM Utility 30',{model:'utility',length:30,beam:6.5},139.766,35.224,7]
    ]){
      const t=contact(id,label,spec,project(lon,lat),180,kt);
      t.exercise=true;initTrafficTrack(t);scheduled.push(t);
    }
  }
  const ids=new Set(scheduled.map(t=>t.id));
  const traffic=readTraffic(snapshot,ships,own).filter(t=>!ids.has(t.id));
  for(const t of scheduled)if(clearAtStart(own,t))traffic.push(t);
  const trip={position:entranceInfo(own),entered:false,exited:false,crossedE:false,offSide:false,advisory:false,
    yokoLeaving:false,yokoExit:false};
  if(foilTrack(mode,model))trip.foilWest=true;
  const sim={ships,coast,own,traffic,scenario,mode,trip,trail:[{x,z}],zone:zone(own),time:0,frameRemainder:0,over:false,ended:null};
  if(own.spec.model==='pinnace')own.rig=rigDefaults('sail');
  if(own.spec.cutter||own.spec.patrol&&mode==='free')sim.freeSailing=true;
  if(mode==='bunkerPractice'){
    const spec=ships.ferry145;
    const berth={x:x-(own.spec.beam+spec.beam)/2-8,z};
    const host=contact(receiverId,'旅客フェリー（模擬）',spec,berth,0,0);
    host.nameEn='Passenger ferry (exercise)';
    traffic.length=0;
    traffic.push({...host,seaSide:1,moored:true,exercise:true});
    sim.freeSailing=true;
  }
  if(mode==='yoshikura'||mode==='taura'){
    for(const host of practiceHosts(sim,nearbyQuays(sim,2200),clearAtStart)){
      const {id,name,spec,x,z,heading,seaSide}=host;
      traffic.push({...contact(id,name,spec,{x,z},heading/RAD,0),seaSide,moored:true,exercise:true});
    }
  }
  prepareVoyages(sim);
  groundMotion(sim,Math.sin(own.heading)*own.speed,-Math.cos(own.heading)*own.speed);
  return sim;
}

export function setWater(sim,epoch,currentAt){
  sim.epoch=epoch;sim.currentAt=currentAt;sim.refreshAt=0;
  const b=sim.own;
  sim.current=departureCurrent(sim,currentAt(epoch+sim.time*1000,b.x,b.z));
  groundMotion(sim,Math.sin(b.heading)*b.speed+(sim.current?.vx||0),
    -Math.cos(b.heading)*b.speed+(sim.current?.vz||0));
}
// Accumulate fractions of a physics step, not wall time. A change of rate
// therefore affects only the new frame. Round away sub-nanostep noise at
// integer boundaries so that e.g. 144 frames still give 60 ticks per second.
import {departureStep} from './unberth.js';
import {landingStep} from './transport-landing.js';
export function advanceFrame(sim,wallSeconds,rate=1,log=null,guardedFree=false){
  if(sim.tender||sim.rescue?.done||sim.ended || !(wallSeconds>0) || !(rate>0))return 0;
  // Keep the lock sequence visible even on a fast passage.
  if(sim.west?.lock)rate=1;
  if(rate>=1000&&!guardedFree&&!sim.ocean?.fast)rate=1;
  const total=sim.frameRemainder+wallSeconds*rate/STEP;
  const count=Math.floor(total+1e-9);
  if(!Number.isSafeInteger(count))return 0;
  sim.frameRemainder=Math.max(0,total-count);
  let done=0;
  while(done<count && !sim.ended && !sim.rescue?.done){
    // The independent polar track controller integrates metres and seconds.
    // Offshore free sailing can take 0.1 s steps with the proximity guard
    // active. Close approaches return to the ordinary 60 Hz loop.
    const batch=sim.syowa&&sim.ocean.pilot&&rate>=60?
      Math.min(count-done,rate>=1000?120:15):guardedFree&&rate>=1000?Math.min(count-done,6):1;
    tick(sim,batch*STEP);
    if(log&&sim.time>=log.due&&!sim.ended)log.save(sim);
    done+=batch;
    if((rate>1&&(sim.west?.lock||sim.crossing?.reason))||(rate>=1000&&!guardedFree&&!sim.ocean.fast))break;
  }
  if(sim.ended)sim.frameRemainder=0;
  return done;
}

// Keep patrol manoeuvring separate from contact and accident scenarios.
// Reserve 0.75 m on each side, including when traffic advances into our path.
function patrolEnvelope(b) {
  return {x:b.x,z:b.z,heading:b.heading,spec:{length:b.spec.length+1.5,beam:b.spec.beam+1.5}};
}
function holdPatrol(sim,x,z,heading) {
  const b=sim.own;
  manualControl(sim,false);
  resetDocking(b);
  stopActuators(b);
  Object.assign(b,{x,z,heading,speed:0,yawRate:0,harbourSway:0,actualRudder:0});
  sim.patrolHold=sim.time+3;
  groundMotion(sim,0,0);
}
export function tick(sim,dt=STEP,coastingBoat=null) {
  if((sim.tender&&(sim.tender!==coastingBoat||!coastingBoat?.underway))||sim.rescue?.done)return;
  if(sim.ended) return;
  const {own,traffic,coast}=sim;
  sim.time+=dt;
  if(sim.mode==='redSea'){
    if(sim.time>=(sim.ocean.nextControl??0)){
      sim.ocean.nextControl=sim.time+1;
      monitorPassage(sim);
    }
    if(sim.ocean.wait){
      if(sim.time>=sim.ocean.wait.until)releasePassage(sim);
      else{groundMotion(sim,0,0);return;}
    }
  }
  const oldX=own.x,oldZ=own.z,oldHeading=own.heading;
  if(sim.syowa&&polarStep(sim,dt)){
    groundMotion(sim,Math.sin(own.heading)*own.speed,-Math.cos(own.heading)*own.speed);
    recordTrack(sim);
    if(coast.outside(own))sim.ended='edge';
    else if(coast.ground(own))sim.ended='land';
    return;
  }
  const landing=landingStep(sim,dt);
  if(sim.visit)visitStep(sim,dt);
  if(sim.automatic)stepAutomatic(sim,dt);
  if(!sim.departure&&sim.mooring?.work?.pilotSecured&&sim.mooring.work.release==null&&own.throttle)own.throttle=0;
  if(!departureStep(sim,dt)&&sim.mooring&&(own.throttle||sim.anchor||tendLines(sim,dt)))releaseLines(sim);
  sim.berthFace=own.spec.patrol?null:landingAt(sim);
  if(own.spec.model==='jetfoil30')sim.draft=foilDraft(own.speed/KNOT);
  const guided=sim.west?.locks&&stepLock(sim,dt);
  const assisted=landing||serviceStep(sim,dt);
  if(own.docking&&(sim.anchor||guided||sim.ocean?.pilot))setDocking(sim,false);
  if(sim.ocean)oceanStep(sim);
  if(own.spec.squareRig)stepRig(sim,dt);
  if(!sim.anchor&&!guided&&!sim.mooring&&!assisted){
  if(own.steady)stepHeading(own,dt);
  if(sim.automatic)blendOrders(sim,dt);
  beginTurn(own);
  const met=sim.feed?.weather;
  const waveDrag=windStep(own,own.rig?.userWind?{...met,wind:own.rig.ms,from:own.rig.from}:met,dt);
  if(own.docking)dockingStep(own,dt,waveDrag,sim.driftOff?0:sim.current?.gradient,sim);
  else{stepBoat(own,dt,waveDrag,sim.driftOff?0:sim.current?.gradient);settleHelm(own);}
  recordTurn(own,own.x-oldX,own.z-oldZ);
  tugStep(sim,dt);
  if(isUlcv(own))ulcvStep(sim,dt,depthAt(unproject(own)));
  if(own.spec.coastal499)lowSpeedStep(sim,dt);
  }
  if(sim.currentAt) {
    if(sim.time>=sim.refreshAt) {
      sim.current=departureCurrent(sim,sim.currentAt(sim.epoch+sim.time*1000,own.x,own.z));
      sim.refreshAt=sim.time+1;
    }
    if(sim.current&&!sim.anchor&&!guided&&!sim.mooring&&!assisted){own.x+=dt*sim.current.vx;own.z+=dt*sim.current.vz;}
  }
  if(sim.anchor)anchorStep(sim,dt);
  else if(sim.syowa?.manualRam)iceContact(sim);
  if(sim.berthFace&&!sim.mooring&&!guided&&fender(sim,oldX,oldZ,oldHeading,dt)&&own.docking)resetDocking(own);
  if(sim.mode==='blackFree')riverGate(sim,oldX,oldZ);
  bridgeStep(sim,oldX,oldZ,oldHeading);
  if(sim.crossing?.stop&&own.docking)setDocking(sim,false);
  // The tow is time-compressed. Never extrapolate its cinematic velocity
  // as a physical speed for the instruments or contact prediction.
  const vx=guided?Math.sin(own.heading)*own.speed:(own.x-oldX)/dt;
  const vz=guided?-Math.cos(own.heading)*own.speed:(own.z-oldZ)/dt;
  groundMotion(sim,vx,vz);
  if(sim.rescue){recordTrack(sim);sim.rescue.step(sim,dt);return;}
  if(!sim.mooring&&!guided){
    updateLines(sim);
    if(sim.mooring)delete sim.swayAssist;
    if(sim.mooring&&own.docking)resetDocking(own);
  }
  if(!sim.anchor)sim.west?.plotTravel?.(own,oldX,oldZ);
  recordTrack(sim);
  const previous=sim.zone;
  if(!sim.west||sim.west.geography?.mode==='bay'){
    sim.zone=zone(own,previous);
    if(sim.west)sim.west.speedLimit=sim.zone.limit?LIMIT:null;
  }
  const tokyoFairway=(!sim.west||sim.west.geography?.mode==='bay')&&
    (sim.zone.id==='uraga'||sim.zone.id==='nakanose');
  sim.over=sim.zone.limit && (tokyoFairway?Math.abs(own.speed)>=WARNING_KNOTS*KNOT:
    sim.west?.limitSOG?sim.groundSpeed>(sim.west.speedLimit+.001)*KNOT:
    Math.abs(own.speed)>(sim.west?.speedLimit??LIMIT)*KNOT);
  if(sim.west)stepBisan(sim,oldX,oldZ);
  if(!sim.west&&!sim.freeSailing)sim.ended=trainingResult(sim.mode,previous,sim.zone,own,sim.trip);
  if(sim.ended)return;
  if(coast.outside(own)) {sim.ended=coast.closed?.length&&availableSpace(own,coast.bounds)>=0?'blocked':'edge';return;}
  if(sim.visit)observePivot(sim,oldX,oldZ,oldHeading);
  if(sim.visit&&visitConflict(sim)){sim.ended='ship';return;}
  const clearance=own.spec.patrol?patrolEnvelope(own):null;
  if(clearance&&(coast.ground(clearance)||traffic.some(t=>t.active&&validContact(t)&&touch(clearance,t)))){
    holdPatrol(sim,oldX,oldZ,oldHeading);
    return;
  }
  if(coast.ground(own)) {sim.ended='land';return;}
  if(sim.west&&touchesRaft(sim,touch)){sim.ended='raft';return;}
  if(sim.west?.convoyEntry!=null&&own.z>=sim.west.convoyEntry){
    delete sim.west.convoyEntry;
    for(const t of traffic)if(t.awaitConvoy){delete t.awaitConvoy;t.active=true;}
  }
  if(sim.hazardTraffic!==traffic||sim.time>=(sim.scanAt??0)){
    sim.scanAt=sim.time+.1;sim.hazardTraffic=traffic;
    cleanTraffic(sim,touch,touchesRaft);
    {
      const stop=safetyScan(sim,vx,vz,touch,touchesRaft);
      if(clearance&&(stop==='land'||stop==='ship')){
        holdPatrol(sim,oldX,oldZ,oldHeading);
        return;
      }
      if(stop){sim.ended=stop;return;}
    }
  }
  planTraffic(sim,dt);
  checkHayatomo(sim,vx,vz);
  checkKurushima(sim,vx,vz);
  radioTick(sim);
  for(const t of traffic) {
    if(!t.active) continue;
    if(!validContact(t)){t.active=false;continue;}
    const beforeX=t.x,beforeZ=t.z,oldCourse=t.heading;
    const travelDt=dt*(t.giveWayFactor??1);
    if(t.tugRecovery){
      resumeCpu(t,travelDt,v=>safeAdvance(sim,v,0));
    }else if(t.workDistance!=null&&sim.trafficScene==='works'){
      moveHopper(t,travelDt);
    }else if(t.line){
      if(!t.routeHeld){
        const {x,z,heading}=t;
        updateSchedule(t,travelDt);
        if((t.x!==x||t.z!==z)&&!safeAdvance(sim,t,0)){
          // A timetable cannot override a blocked gate or a dry landing.
          Object.assign(t,{x,z,heading,routeHeld:true,speed:0,dx:0,dz:0});
        }
      }
    }
    else if(t.speed>0) {
      if(t.zone.limit&&t.speed>LIMIT*KNOT){
        t.speed=LIMIT*KNOT;
        t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
      }
      const travel=t.speed*travelDt;
      const beforeHeading=t.heading;
      advanceCourse(t,travel);
      if(travel>0&&!safeAdvance(sim,t,travel)){
        t.heading=t.baseHeading=beforeHeading;t.curvature=0;
        t.giveWayFactor=0;t.giveWayRule='coast';
        t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
      }else{
        t.x+=t.dx*travelDt;t.z+=t.dz*travelDt;
      }
      // The next route edge cannot be closer than the last range minus
      // travel. Resolve every step near an edge so side entries are distinct.
      if((t.zoneBudget=(t.zoneBudget??0)-travel)<=0 || t.zone.crossing) {
        const before=t.zone;
        t.zone=zone(t,before);
        t.zoneBudget=Math.min(25,Math.max(0,t.zone.distance-3));
        if(t.throughCandidate && (before.id!==t.zone.id || t.track?.route==='approach'))updateTrack(t,before);
        if(t.normal>LIMIT&&!t.whistleLeg){
          t.speed=(t.zone.limit?LIMIT:t.normal)*KNOT;
          t.dx=Math.sin(t.heading)*t.speed;t.dz=-Math.cos(t.heading)*t.speed;
        }
      }
      if((t.checkIn-=dt)<=0) {
        t.checkIn=0.5;
        if(coast.outside(t)) t.active=false;
        else if(coast.inland(t.x,t.z)) t.active=false;
      }
    }
    if(!t.active||!validContact(t)){t.active=false;continue;}
    if(beforeX!==t.x||beforeZ!==t.z)bridgeTraffic(sim,t,beforeX,beforeZ,oldCourse);
    if(clearance&&touch(clearance,t)){
      // Wait only for the obstructed step. Leave the helm free for withdrawal.
      Object.assign(t,{x:beforeX,z:beforeZ,heading:oldCourse});
      continue;
    }
    if(touch(own,t)) {sim.ended='ship';return;}
  }
}
