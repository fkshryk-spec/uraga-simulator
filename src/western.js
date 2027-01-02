import {atataMessage,atataPier} from './atata-route.js';
import {approachPatrol} from './patrol-register.js';
import {berthStart} from './berth-start.js';
import {ogataFootprints} from './ogata-frame.js';
import {shodoStart,shodoFits} from './shodo.js';
import {shodoFixtureCount,shodoPolygons,shodoTrip} from './shodo-water.js';
import {shodoCurrent} from './shodo-current.js';
import {nagoyaStart,nagoyaRoute} from './nagoya-berths.js';
import {callInfo,callStarts,amamiChart,isCall} from './amami-calls.js';
import tokyoCoast from '../data/coast.json' with {type:'json'};
import {allDockingStarts as dockingStarts,alongsideRoute} from './docking-starts.js';
import {ulcvStart,ulcvGuide} from './ulcv.js';
import {tatsumiPart,shibauraCue} from './tatsumi.js';
import {inletPart} from './uraga-inlet.js';
import {voyageProjection,ikiEpoch} from './offshore.js';
import {initSyowa,syowaEpoch,syowaPart} from './syowa.js';
import {isIseFerry,iseCrossing} from './ise-ferry.js';
import {isSakura,sakuraCrossing} from './sakura-route.js';
import {isNahaEntry,nahaEntry,isYamato,fitsYamato,yamatoNote,yamatoReefs} from './naha-approach.js';
import {isTane,taneShip,taneCrossing,fitsTane} from './tane-route.js';
import {viaAshibe} from './offshore.js';
import {ikiAids} from './iki-ports.js';
import {sadoSite,sadoApproach} from './sado-ports.js';
import {beachPart,landingExercise} from './transport-landing.js';
import {izuPort,izuApproach} from './izu-ports.js';
import {prepareOffshore,initOffshore,offshoreZone,offshoreInfo,seedPassage,groupDeparture} from './passage-ocean.js';
import {savedWeather} from './preset.js';
import {westWeather as weather,westCoast as raw,world} from '#area-data';
import {restoreInlet} from './ajigawa.js';
import {regions,sailingRegions,nagoyaDeparture} from './world.js';
import {westLane,nagoyaPosition,nagoyaEncounter} from './nagoya-navigation.js';
import {floridaCurrent} from './cuba-current.js';
import {courseOf,plotTravel} from './guide-path.js';
import {closedAreas,availableSpace} from './limits.js';
import {cubaStage} from './cuba-stages.js';
import {hazardNear} from './cuba-coast.js';
import {portRule,approachNote} from './australia-port.js';
import {prepareLocks} from './locks.js';
import {excluded,operatingDraft,flowAlong,limitText,inBoundary} from './passage-rules.js';
import {channelInfo,channelMessage,iragoEncounter} from './jp-route-status.js';
import {chartClearance} from './bridge-passage.js';
import {ondoInfo} from './ondo.js';
import {kisarazuApproach,kisarazuPart} from './kisarazu.js';
import {westRoutes,westBridges} from './west-routes.js';
import {awajiRoutes} from './awaji.js';
import {kurushima,hashihamaExit,kurushimaLimits,kurushimaSignals,tideYaw} from './kurushima.js';
import {hayatoAdvice} from './pilotage.js';
import {passageCurrent} from './passage-current-field.js';
import {islandStream} from './seto-streams.js';
import {straitFlow} from './strait-flow.js';
import {project,unproject,fixedEpoch} from './coordinates.js';
import {createBoat,setCruise,KNOT} from './dynamics.js';
import {makeCoast,setWater,RAD,dist,clamp} from './simulation.js';
import {formatDistance} from './distance.js';

import {westernLanes} from './traffic-west.js';
import {etajimaTraffic} from './etajima.js';
import {etajimaRoutes} from './etajima-water.js';
import {bisanPorts,okayamaChannel} from './bisan-ports.js';
import {addFishing} from './seto-fishing.js';
import {shallowHull} from './safety.js';
function kanmonRun(ids){
  const lanes=westernLanes();
  return ids.flatMap((id,i)=>lanes.find(e=>e.id===id).points.slice(i?1:0));
}
const westbound=kanmonRun(['sekib-mojiw','mojiw-portw','portw-kanmon']);
const eastbound=kanmonRun(['kanmon-porte','porte-mojie','mojie-sekia']);
export const itineraries={...westRoutes,...awajiRoutes,
  ...Object.fromEntries(sailingRegions.filter(id=>world[regions[id].pack??id]).map(id=>{
    const {label,route,pack}=regions[id];
    const data=world[pack??id];
    return [id,{id,name:label[0]+'　'+route[0],en:label[1]+' · '+route[1],
      get chart(){
        if(id==='syowa')return {...data,key:id};
        if(id==='ikiTsushima')return {...data,marks:ikiAids};
        if(pack==='cuba')return {...data,...(id==='mariel'?data.mariel:null),key:pack,fairways:true};
        if(id==='cubaLoop')return {...data,key:id};
        return pack&&data.routes?{...data,...data.routes[id]}:data;
      },get points(){return this.chart.route;}}];
  })),
  kanmon:{...westRoutes.kanmon,points:westbound},
  kanmonEast:{name:'関門海峡・東航',en:'Kanmon eastbound',points:eastbound},
  kureKanmon:{...westRoutes.kureKanmon,points:[...westRoutes.kureKanmon.points.slice(0,-westbound.length),...westbound]}
};
const point=p=>project(...p);
const toMap=p=>{const v=point(p);return [v.x,v.z];};
export const bridges=westBridges.map(p=>({...p,...point(p.point)}));
export const signals=kurushimaSignals.map(p=>({...p,...project(p.lon,p.lat)}));
export const limits=Object.values(kurushimaLimits).map(ring=>ring.map(point));
const course=(a,b)=>(Math.atan2(b.x-a.x,a.z-b.z)/RAD+360)%360;
const [w,s,e,n]=raw.bounds;
const foreignCoasts=new WeakMap();
function chartCoast(chart,mode){
  if(!foreignCoasts.has(chart.polygons)){
    const toLocal=chart.toLocal??project;
    const toMap=([lon,lat])=>{const p=toLocal(lon,lat);return [p.x,p.z];};
    const [w,s,e,n]=chart.bounds;
    const geography={toLocal,closed:chart.toLocal?[]:closedAreas(mode,chart.bounds,project),polygons:regions[mode].pack==='bay'?tokyoCoast.polygons:chart.polygons.map(r=>r.map(toMap)),bounds:[...toMap([w,n]),...toMap([e,s])],elevation:chart.elevation,mode:regions[mode].pack??mode};
    if(chart.nishi||chart.minami){
      geography.terrainCount=geography.polygons.length;
      for(const site of [chart.nishi,chart.minami])if(site)geography.polygons.push(...site.outlines.map(r=>r.map(toMap)));
    }
    if(chart.hazards)geography.hazards=chart.hazards;
    foreignCoasts.set(chart.polygons,{geography,index:makeCoast(geography)});
  }
  return foreignCoasts.get(chart.polygons);
}
let geography,index,shodoGeo;
let otakeGeo;
function shodoCoast(otake){
  if(otake){
    if(!otakeGeo){
      const geo={...westCoast().geography,polygons:[...westCoast().geography.polygons,atataPier.map(toMap)]};
      otakeGeo={geography:geo,index:makeCoast({...geo,terrainCount:geo.polygons.length-1})};
    }
    return otakeGeo;
  }
  if(!shodoGeo){
    const geo={polygons:shodoPolygons(raw.polygons).map(r=>restoreInlet(r).map(toMap)),bounds:[...toMap([w,n]),...toMap([e,s])],elevation:raw.elevation};
    shodoGeo={geography:geo,index:makeCoast({...geo,terrainCount:geo.polygons.length-shodoFixtureCount})};
  }
  return shodoGeo;
}
export function releaseWestCoast(){geography=index=shodoGeo=otakeGeo=null;}
export function westCoast(){
  if(!geography){
    geography={polygons:raw.polygons.map(r=>restoreInlet(r).map(toMap)),bounds:[...toMap([w,n]),...toMap([e,s])],elevation:raw.elevation};
    index=makeCoast(geography);
  }
  return {geography,index};
}
const distance=(p,a,b)=>{
  const x=b.x-a.x,z=b.z-a.z;
  const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);
};
export function passage(point,path,lead=120){
  let closest=Infinity,i=1;
  for(let j=1;j<path.length;j++){
    const d=distance(point,path[j-1],path[j]);
    if(d<closest){closest=d;i=j;}
  }
  if(i<path.length-1&&dist(point,path[i])<lead)i++;
  return {i,off:closest,bearing:course(point,path[i]),distance:dist(point,path[i])};
}
// Keep the two passages through the same narrow breakwater gap separate.
// Casting off changes only the active guide, never position or the clock.
export function departGonoura(sim){
  if(sim.mode!=='ikiTsushima'||sim.west.toIzuhara)return false;
  const v=sim.west;
  v.toIzuhara=true;
  v.path=v.main.slice(v.route.chart.stopover);
  v.nav=passage(sim.own,v.path,25);
  return true;
}
// Inbound and outbound tracks share the entrance to each island harbour.
// Advance the active polyline only at the stop, never by proximity to a return leg.
function ferryLeg(v,leg){
  const {stops}=v.route.sakura??v.route.chart;
  v.ryukyuLeg=leg;
  v.path=v.main.slice(stops[leg],stops[leg+1]+1);
}
function currents(sim,ms,x,z){
  const {west:v,own}=sim;
  const pos=unproject({x,z});
  if(sim.mode==='ondoKure'){
    // No live current for Ondo. Do not reuse the remote Kurushima station.
    v.tide={inRoute:false};v.nav=passage(own,v.path);
    if(v.nav.i===v.path.length-1&&v.nav.distance<220)v.arrived=true;
    return null;
  }
  if(v.route.chart){
    v.tide={inRoute:false};
    if(sim.syowa){
      v.nav=passage(own,v.path,.02);
      return null;
    }
    if(sim.mode==='ryukyu'){
      if(dist(own,v.path.at(-1))<100){
        if(v.ryukyuLeg+2<(v.route.sakura??v.route.chart).stops.length)ferryLeg(v,v.ryukyuLeg+1);
        else v.arrived=true;
      }
      v.nav=passage(own,v.path,35);
    }else if(sim.mode==='ikiTsushima'){
      const quay=v.main[v.route.chart.stopover];
      // A vessel that skips mooring can still depart west of the quay,
      // or continue around the south of Iki without entering the harbour.
      if(!v.toIzuhara&&(v.route.chart.viaAshibe?x<quay.x-58&&dist(own,quay)<220:
        x<quay.x-1100||x<quay.x-124&&dist(own,quay)<450))departGonoura(sim);
      v.nav=passage(own,v.path,25);
    }else v.nav=passage(own,v.path);
    if(v.loop){
      // A closed course shares the same last and first waypoint. Require
      // passage through successive quadrants before accepting a return.
      const fraction=(v.nav.i-1)/(v.path.length-1);
      if(fraction>=v.quarter/4&&fraction<(v.quarter+1)/4)v.quarter++;
      v.started=v.quarter>3;
    }
    if(!v.route.izu&&!v.route.sado&&sim.mode!=='ikiTsushima'&&sim.mode!=='ryukyu'&&!sim.freeSailing&&!regions[sim.mode].port&&(!v.loop||v.started)&&
      (v.loop||v.nav.i===v.path.length-1)&&dist(own,v.path.at(-1))<(v.route.iseFerry?80:220))v.arrived=true;
    const i=v.nav.i,a=v.path[i-1],b=v.path[i];
    const along=course(a,b);
    v.wrongLane=false;
    if(v.other&&v.route.chart.tss&&v.nav.off>100){
      const opposite=passage(own,v.other);
      v.wrongLane=opposite.off<Math.min(1300,v.nav.off*.85);
    }
    if(sim.mode==='darwin'||sim.mode==='cairns'){
      v.portRule=portRule(sim.mode,pos,own.spec,sim.draft??own.spec.draft,v.route.chart);
      v.speedLimit=v.portRule.speed;
      v.limitSOG=true;
      sim.zone.limit=v.speedLimit!=null;
    }
    if(sim.mode==='irago'){
      v.channelRule=channelInfo(sim);
      v.speedLimit=v.channelRule?.limit??null;
      sim.zone.limit=v.speedLimit!=null;
      v.wrongLane=!!v.channelRule?.wrong;
      v.nav.bearing=courseOf(own,b);
      v.nagoyaChannel=v.route.chart.channels?.findIndex(r=>inBoundary(pos,r))??-1;
      if(v.nagoyaChannel<0&&inBoundary(pos,westLane))v.nagoyaChannel=2;
    }
    if(sim.mode==='malacca'&&(own.spec.draft>=15||own.spec===sim.ships.vlcc)){
      sim.zone.limit=malaccaRule7(v.route.chart,pos,own.heading);
      v.speedLimit=sim.zone.limit?12:null;
    }
    if(sim.mode==='blacksea'){
      sim.zone.limit=pos.lat<=41.2257;
      v.speedLimit=sim.zone.limit?10:null;
    }
    if(sim.mode==='cubaLoop'||sim.mode==='ryukyu')v.nav.bearing=courseOf(own,b);
    if(v.route.chart.key==='cuba'){
      v.nav.bearing=courseOf(own,b);
      return floridaCurrent(pos,ms);
    }
    const current=passageCurrent(pos.lon,pos.lat,ms);
    if(current)return current;
    const currentMode=sim.ocean?offshoreZone(sim):sim.mode;
    const kt=flowAlong(currentMode,sim.time,pos.lon,pos.lat);
    const direction=(sim.mode==='gibraltar'?270:along)+(kt<0?180:0);
    const speed=Math.abs(kt)*KNOT;
    return {vx:Math.sin(direction*RAD)*speed,vz:-Math.cos(direction*RAD)*speed,direction:direction%360,speed,
      time:ms,station:pos,source:'推定表層流 / Modelled surface current'};
  }
  v.channelRule=pos.lon>=134.97&&pos.lon<=135.06&&pos.lat>=34.59&&pos.lat<=34.64?channelInfo(sim):null;
  const k=kurushima({...pos,heading:own.heading/RAD,travel:v.travel,flow:v.flow,seconds:sim.time,epoch:ms,entry:v.tide?.entry,stw:own.speed/KNOT,hashihama:v.hashihama});
  v.tide=k;
  v.inKuru=Math.abs(pos.lon-132.992)<.113&&Math.abs(pos.lat-34.12)<.077;
  const local=straitFlow({...pos,seconds:sim.time,epoch:ms,reverse:false})??islandStream(pos.lon,pos.lat,ms);
  v.local=local;
  const island=v.route.shodo;
  const coastal=v.islandRev===2&&!island.tide&&!island.quay&&!island.near;
  const current=local||(coastal&&shodoCurrent(pos.lon,pos.lat,ms))||k;
  const gradient=v.westPath&&v.inKuru&&!local&&!sim.driftOff?
    tideYaw(pos.lon,pos.lat,own.heading,own.spec.length,v.flow,sim.time,ms):0;
  const field=!local&&!coastal&&!v.inKuru&&passageCurrent(pos.lon,pos.lat,ms);
  const speed=current.knots*KNOT, direction=current.bearing;
  v.path=v.westPath&&k.required==='west'?v.westPath:v.main;
  // A new tide may change the recommended side after clearing the passage.
  // Do not draw an intercept or turn the helm towards the opposite stream.
  // Resume guidance only once the player has safely joined the new side.
  if(v.westPath&&!v.hashihama&&v.inKuru){
    const other=v.path===v.main?v.westPath:v.main;
    const off=passage(own,v.path).off,alternate=passage(own,other).off;
    k.handoff=!k.channel&&alternate+15<off&&(k.inRoute||pos.lon<132.92&&pos.lon>132.869);
  }
  k.noGuide=!!(k.warning||k.handoff);
  const nav=passage(own,v.path);
  if(nav.i>1)v.started=true;
  if(nav.i===v.path.length-1&&nav.distance<220&&(!v.loop||v.started)&&!v.route.shodo?.quay&&!v.route.shodo?.tide&&!v.route.shodo?.stop)v.arrived=true;
  v.nav=nav;
  if(field)return {...field,time:ms,station:pos,gradient};
  return {vx:speed*Math.sin(direction*RAD),vz:-speed*Math.cos(direction*RAD),speed,direction,gradient,
    time:ms,station:pos,source:(local?.forecast||(!local&&k.forecast&&v.inKuru))?'海上保安庁推算値を補間・局地流は模擬':'シミュレーション用の潮流モデル / Simulated current'};
}
// MPA Rule 7, not an area-wide speed limit. Use each TSS footprint
// and the actual direction of travel, including a turn back to the west.
export function malaccaRule7(chart,pos,heading){
  const zones=chart.rule7;
  if(!zones)return false;
  const inside=ring=>inBoundary(pos,ring);
  return zones.oneFathom.some(inside)||
    (Math.sin(heading)<0?zones.westbound:zones.eastbound).some(inside);
}
export function startAt(mode,path,part){
  if(mode==='irago')return part===1?4:part===2?9:0;
  if(mode==='ondoKure')return part===1?2:part===2?path.length-3:0;
  if(mode==='havana'&&part===24)return path.length-5;
  if(mode==='mariel'&&part===25)return path.length-2;
  if(mode==='sunda'&&part===21)return 2;
  if(mode==='sunda'&&part===23)return 4;
  if(mode==='malacca'&&part===1)return Math.max(0,path.findIndex(p=>unproject(p).lon>=102.78));
  if(mode==='malacca'&&part===22)return Math.max(0,path.findIndex(p=>unproject(p).lon>=103.65));
  if(part===1&&mode==='okayama')return path.length-okayamaChannel.length;
  if(part===1&&(mode==='mizushima'||mode==='tamashima'))return 8; // 港内航路南口
  if(mode==='panama'&&part===7)return 30; // 120 m before the first gate
  if(mode==='panama'&&part===8)return 45; // Gatún Lake
  if(mode==='suez'&&part===4)return 32;
  if(mode==='suez'&&part===5)return 132;
  if(mode==='gibraltar'&&part===6)return 1;
  if(mode==='akashiKure'&&part===3){
    // Start a fresh westbound exercise on the shared track in Aki Nada,
    // after both Kurushima approaches have merged. Keep both branches intact.
    const {points,westPoints}=itineraries.akashiKure;
    return points.findLastIndex(([x,y],i)=>x!==westPoints[i][0]||y!==westPoints[i][1])+1;
  }
  const mid=({kurushima:2,kurushimaEast:5,kanmon:5,kanmonEast:8,naruto:1,akashi:2})[mode]??Math.floor((path.length-1)/2);
  return part===2?Math.max(0,path.length-3):part===1?mid:0;
}
export function startWest(ships,mode,ship,flow='archive',part=0,epoch=mode==='syowa'?syowaEpoch(part):mode==='ikiTsushima'?ikiEpoch(part):fixedEpoch,groupKnots=12,scene=''){
  const sd=shodoStart(mode,part);
  if(sd)ship??=sd.ship;
  if(!shodoFits(sd,ship))throw new RangeError('Shodoshima vessel mismatch');
  if(isYamato(mode,part)){
    ship??='coastal499';
    if(!fitsYamato(ships[ship]))throw new RangeError('倭口は内航499総トン型または73m級カーフェリーの練習用です');
  }
  if(isTane(mode,part))ship??=taneShip(part);
  ship??=mode==='bayTokyo'&&inletPart(part)?'pleasure':mode==='bayTokyo'&&ulcvStart(part)?'container400':mode==='bayTokyo'&&tatsumiPart(part)?'coastal499':mode==='syowa'?'icebreaker':mode==='ikiTsushima'?(viaAshibe(part)?'ropax':'cargoFerry121'):
    isIseFerry(mode,part)?'ferry73':isSakura(mode,part)?'ropax':mode==='ryukyu'?'ferry145':mode==='ondoKure'?'pleasure':regions[mode]&&!regions[mode].domestic?'container':'escort';
  if(mode==='syowa')part=syowaPart(part);
  const reason=excluded(mode,ship);
  if(reason)throw new RangeError(reason);
  let route=itineraries[mode];
  if(sd)route=shodoTrip(route,sd,ships[ship]);
  if(isSakura(mode,part))route=sakuraCrossing(route,part);
  if(isNahaEntry(mode,part))route=nahaEntry(route,part);
  if(isTane(mode,part)){
    if(!fitsTane(ships[ship],part))throw new RangeError('船型が種子島・屋久島の選択航路と一致しません');
    route=taneCrossing(route,part);
  }
  // Keep both navigable lanes, the visual guide and traffic aligned. The
  // outbound guide follows its own simulated track on the other side.
  if(mode==='irago'){
    const chart=route.chart;
    const terminal=nagoyaStart(mode,part);
    if(terminal)route=nagoyaRoute(route,terminal,ships[ship]);
    else if(isIseFerry(mode,part)){
      if(ship!=='ferry73'&&!ships[ship].patrol)throw new RangeError('73m級カーフェリー専用です');
      route=iseCrossing(route,part);
    }else if(part===nagoyaDeparture.part){
      route={...route,name:nagoyaDeparture.ja,en:nagoyaDeparture.en,fromNagoya:true,
        points:chart.opposite,chart:{...chart,route:chart.opposite,opposite:chart.route}};
    }else route={...route,name:'伊良湖水道・伊勢湾　太平洋 → 名古屋港（金城ふ頭沖）',en:'Irago · Pacific to Nagoya (off Kinjo Pier)'};
  }
  const exercise=dockingStarts.find(e=>e.mode===mode&&e.part===part);
  if(exercise?.ulcv){
    if(ship!=='container400')throw new RangeError('400m級コンテナ船専用です');
    if(exercise.light)ships={...ships,container400:{...ships.container400,draft:ships.container400.lightDraftM}};
  }
  if(exercise)route=alongsideRoute(route,exercise,ships[ship]);
  const chibaQuay=mode==='chiba'&&part===127;
  if(chibaQuay){
    if(!ships[ship].coastal499&&!approachPatrol(ships[ship]))throw new RangeError('千葉中央ふ頭の接岸開始点は内航499型用です');
    // Follow the OSM waterfront in the same local metric plane as collision.
    const dezu=scene==='dezu'&&ship==='oil499';
    const a=dezu?project(140.10546,35.59346):project(140.101652,35.593919);
    const b=dezu?project(140.10886,35.59989):project(140.088980,35.594543);
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    const offset=ships[ship].beam/2+(ships[ship].joystick?9:6.05);
    // Keep the reference endpoint beyond the general 220 m arrival trigger.
    const points=(dezu?[.32,.77]:[.5,.72]).map(f=>{
      const p=unproject({x:a.x+f*dx+offset*dz/len,z:a.z+f*dz-offset*dx/len});
      return [p.lon,p.lat];
    });
    route={...route,points,chibaQuay:true,dezu};
  }
  const kimitsu=mode==='bayKisarazu'&&part===kisarazuPart;
  if(kimitsu){
    if(!ships[ship].coastal499&&!approachPatrol(ships[ship]))throw new RangeError('木更津港・全天候岸壁の開始地点は内航499型用です');
    route={...route,points:kisarazuApproach,kimitsu:true};
  }
  // Keep the same coast and unchanged launch positions for original starts.
  let callBase,callMask=0;
  if(mode==='ryukyu'&&([0,1,2,140,141,142,143].includes(part)||isCall(mode,part))){
    callBase={...route.chart,shoals:[...route.chart.shoals,...yamatoReefs],toLocal:voyageProjection(mode).local};
    if(isCall(mode,part))callMask=part-226;
    const [name,en]=callStarts[part]??[route.name,route.en];
    route={...route,name,en,chart:amamiChart(callBase,callMask)};
  }
  const offshore=regions[mode]?.long;
  if(offshore){
    let chart=route.chart;
    if(mode==='ikiTsushima'&&viaAshibe(part)){
      chart={...chart,...chart.ashibe,viaAshibe:true};
    }
    if(mode==='izuRun'&&part===beachPart){
      if(ship!=='transport80')throw new RangeError('着浜練習は輸送艦80m級のみ');
      route={...route,izu:landingExercise(voyageProjection(mode)),name:'新島・模擬着浜',en:'Niijima · practice beach'};
    }
    const site=izuPort(mode,part);
    if(site){
      const izu=izuApproach(site,part,ships[ship],voyageProjection(mode));
      route={...route,izu,name:site.name,en:site.en};
    }
    const sa=sadoSite(mode,part);
    if(sa)route={...route,sado:sadoApproach(sa,part,ships[ship],voyageProjection(mode)),name:sa.name,en:sa.en};
    const points=route.sado?.points||route.izu?.points||part===17&&chart.fromDjibouti||part===18&&chart.fromMandeb||part===1&&chart.alternate||chart.route;
    route={...route,points,chart:{...chart,original:chart.route,route:points,showLanes:true,toLocal:voyageProjection(mode).local}};
  }
  const {geography,index}=route.chart?chartCoast(route.chart,mode):sd?shodoCoast(sd.atata):westCoast();
  const travel=mode==='kurushimaEast'?'east':'west';
  const hashihama=mode==='kurushima'&&part===19||mode==='kurushimaEast'&&part===20;
  if(hashihama){
    const branch=travel==='west'?hashihamaExit:hashihamaExit.toReversed();
    route={...route,points:branch,westPoints:branch};
  }
  const free=regions[mode]?.port===true||!!regions[mode]?.free;
  const stage=mode==='cubaLoop'?cubaStage(route.chart,part):null;
  const cuba=regions[mode]?.pack==='cuba';
  const lanes=!exercise&&!chibaQuay&&(free||cuba)&&route.chart.fairways;
  const branchIndex=mode==='newyork'?({9:0,10:0})[part]:mode==='djibouti'?({11:0,12:0,13:1,14:1})[part]:undefined;
  const alternate=lanes?route.chart.extraRoutes?.[branchIndex]:null;
  const leg=alternate??route.chart;
  // A berth departure is a separate, cold start parallel to the quay.
  // The first outbound guide point is in the turning basin ahead.
  const berth=((mode==='aomori'&&part===15)||(mode==='hakodate'&&part===16))&&route.chart.berth;
  const outbound=(free||cuba)&&!offshore&&(!!berth||part===2||alternate&&[10,12,14].includes(part));
  const main=(stage?.points??(lanes?(outbound?leg.opposite:leg.route):route.points)).map(offshore?p=>route.chart.toLocal(...p):point),westPath=route.westPoints?.map(point);
  if(!lanes&&outbound){
    if(regions[mode].pack==='bay'&&leg.opposite?.length)main.splice(0,main.length,...leg.opposite.map(point));
    else main.reverse();
  }
  const branch=westPath&&kurushima({lon:route.points[0][0],lat:route.points[0][1],heading:0,travel,flow,epoch}).required;
  const path=branch==='west'?westPath:main;
  let j=sd?0:offshore?prepareOffshore(mode,path,part,route.chart):outbound||stage?0:startAt(mode,path,part);
  if(lanes&&part===1&&Number.isInteger(leg.approach))j=leg.approach;
  // Long hulls overlap the coarse shoal mask in Kure. In Naka Suido
  // the mask crosses the first few seconds of the route, so start all
  // classes at the following waypoint without changing channels.
  if(mode==='kureKanmon'&&part===0){
    if(shallowHull({...path[j],heading:course(path[j],path[j+1])*RAD,spec:ships[ship]}))j++;
  }
  if(mode==='akashiKure'&&part===1&&path===main)j++;
  const kagoshima=mode==='ryukyu'&&j===0;
  let pos=berth?project(berth.lon,berth.lat):mode==='ikiTsushima'||kagoshima?{...path[j]}:path[j];
  const heading=(berth?berth.heading:(cuba||stage||mode==='irago'||mode==='ryukyu'?courseOf:course)(pos,path[j+1]))*RAD;
  // Maintain a five-metre minimum exercise margin along the starboard
  // quay at Hakata. Do not move the guide or the regular ferry start.
  if(mode==='ikiTsushima'&&(part===0||part===144)){
    const extra=Math.max(0,ships[ship].beam/2+5-30);
    pos.x-=extra*Math.cos(heading);pos.z-=extra*Math.sin(heading);
  }
  // A long stern at the last reference point can overlap a quay on an
  // outbound start. Move just far enough along the same initial leg, never
  // cross a bend, move the route itself, or alter the manoeuvring model.
  if((outbound||kagoshima)&&!berth&&index.ground({...pos,spec:ships[ship],heading})){
    const start={...pos},reach=Math.min(ships[ship].length/2,dist(pos,path[j+1]));
    for(let d=5;d<reach;d+=5){
      const p={x:start.x+Math.sin(heading)*d,z:start.z-Math.cos(heading)*d};
      if(index.outside(p)||index.ground({...p,spec:ships[ship],heading}))continue;
      Object.assign(pos,p);break;
    }
  }
  if(berth){
    // The 26 m centre offset is for a ferry. Give overhanging hulls more
    // room on the water side and clear the ends of the short quay.
    const extra=Math.max(0,(ships[ship].beam-26)/2,(ships[ship].length-224.5)/4);
    const direction=mode==='aomori'?1:-1;
    // At Aomori the 199 m ferry needs 79.6 m of quay either side of
    // midships for lines. The shared departure point leaves 74 m forward.
    const lead=mode==='aomori'&&ship==='ferry199'?-10:Math.max(0,(ships[ship].length-224.5)*.55);
    pos.x+=direction*extra*Math.cos(heading)+lead*Math.sin(heading);
    pos.z+=direction*extra*Math.sin(heading)-lead*Math.cos(heading);
  }
  const limit=mode==='suez'||mode==='redSea'&&part===1?(ships[ship].model==='tanker'&&ships[ship].draft>44*.3048?14:16)/1.852:
    mode==='bosporus'||mode==='dardanelles'||mode==='redSea'&&part===2||mode==='blacksea'&&route.points[j][1]<=41.2257?10:null;
  if(mode==='aden'&&part<2)epoch=Math.floor(epoch/86400000)*86400000+60000*groupDeparture(part,groupKnots);
  const knots=route.sado?(route.sado.quay?0:3):route.izu?(route.izu.quay?0:route.izu.site.key==='aoga'?2:4):sd?(sd.tide||sd.quay||sd.stop?0:sd.near||sd.returning?4:sd.atata?3:8):route.nagoya?(route.nagoya.face?0:5):route.iseFerry?(part>=185?13:4):route.sakura?3:route.tane?(ship==='jetfoil30'?(route.floatStart?0:3):4):mode==='ryukyu'?(part===0?4:6):mode==='ikiTsushima'?(part===0||part===144?3:4):mode==='ondoKure'?6:berth||ship==='pleasure'?0:mode==='irago'&&(part===2||route.fromNagoya)?Math.min(8,ships[ship].maxKnots):mode==='aden'?groupKnots:free&&!offshore&&regions[mode].pack!=='bay'?6:ship==='kurofune'?8:mode==='panama'?8.5:limit?Math.floor(limit*10)/10:12;
  const startHeading=route.initialHeading??heading;
  if(ships[ship].patrol&&(sd?.quay||sd?.stop||route.floatStart)){
    const fixtures=sd?.port==='ogata'&&sd.stop
      ?makeCoast({bounds:index.bounds,terrainCount:0,polygons:ogataFootprints(project)}):null;
    pos=berthStart(index,pos,startHeading,ships[ship],knots,fixtures);
  }
  const own=setCruise(createBoat(ships[ship],pos.x,pos.z,startHeading),mode==='syowa'?[6,5,6.65,0,3][part]:kimitsu?2:exercise?.approach?2:chibaQuay||exercise?0:knots);
  if(route.chart)own.chartKey=route.chart.key??regions[mode].pack??mode;
  const sim={ships,coast:index,own,traffic:[],mode,trip:{},trail:[{...pos}],time:0,frameRemainder:0,
    zone:{id:null,limit:false,distance:0},over:false,ended:null,
    west:{route,main,westPath,path,travel,flow,hashihama,geography,loop:mode==='awaji',started:false,arrived:false}};
  if(sd?.stop)sim.west.stopOrigin={x:pos.x,z:pos.z};
  if(route.floatStart)sim.castOff=true;
  sim.freeSailing=free||!!route.nagoya?.face||!!sd?.quay||!!sd?.tide||!!sd?.stop;
  if(route.nagoya||sd)sim.west.part=part;
  if(sd?.mode==='bisan')sim.west.islandRev=2;
  if(stage)Object.assign(sim.west,{loop:stage.loop,quarter:1,part});
  if(cuba||stage){
    sim.west.fromCuba=!!outbound;
    sim.west.plotTravel=(boat,x,z)=>plotTravel(regions.cuba,boat,x,z);
  }
  if(mode==='irago')sim.west.plotTravel=(boat,x,z)=>plotTravel(regions.irago,boat,x,z);
  if(offshore||stage){initOffshore(sim,part);sim.ocean.groupKnots=groupKnots;}
  if(mode==='syowa')initSyowa(sim,epoch);
  if(mode==='ryukyu'){
    if(callBase)Object.assign(sim.west,{callBase,callMask});
    // Account for the northing offset of the domestic offshore projection.
    const plane={lat:32+1550000/110950,kx:111320*Math.cos(32*RAD),kz:110950};
    sim.west.plotTravel=(boat,x,z)=>plotTravel(plane,boat,x,z);
    ferryLeg(sim.west,(route.sakura??route.chart).stops.findIndex(n=>n>j)-1);
  }
  if(mode==='ikiTsushima'){
    sim.west.departGonoura=departGonoura;
    if(part===2||part===146)departGonoura(sim);
    else sim.west.path=main.slice(0,route.chart.stopover+1);
  }
  sim.west.water=(ms,x,z)=>currents(sim,ms,x,z);
  if(route.chart?.opposite?.length)sim.west.other=(!lanes&&outbound&&regions[mode].pack==='bay'?leg.route:lanes?(outbound?leg.route:leg.opposite):route.chart.opposite).map(point);
  if(mode==='panama'){
    sim.draft=operatingDraft(mode,ship);
    prepareLocks(sim.west,j);
  }
  if(['bosporus','dardanelles','blacksea','malacca'].includes(mode))sim.west.limitSOG=true;
  if(limit){sim.zone.limit=true;sim.west.speedLimit=limit;}
  resetWest(sim,false,epoch);
  return sim;
}
export function resetWest(sim,failed=false,epoch=fixedEpoch){
  sim.traffic=Object.hasOwn(etajimaRoutes,sim.mode)||['hiroshima','akashiKure','kureKanmon'].includes(sim.mode)
    ?etajimaTraffic(sim.own,epoch+1000*sim.time):[];
  sim.feed={real:false,failed,localSample:true,snapshot:{type:'FeatureCollection',features:[]},latest:0,first:0};
  const {lon,lat}=unproject(sim.own);
  sim.feed.weather=epoch!==fixedEpoch?savedWeather(sim.own,epoch):weather.find(p=>Math.abs(p.lon-lon)<.00001&&Math.abs(p.lat-lat)<.00001);
  setWater(sim,epoch,sim.west.water);
  addFishing(sim);
  if(sim.ocean)seedPassage(sim);
}
import {constructionInfo} from './harbour-works.js';
export function westInfo(sim,tr){
  if(sim.trafficScene==='works'&&sim.mode==='chiba'&&sim.west.route.chibaQuay)return constructionInfo(sim,tr);
  const v=sim.west,k=v.tide,{nav,local}=v;
  const name=tr(v.route.name,v.route.en);
  const hdg=(Math.round(nav.bearing)%360).toString().padStart(3,'0')+'°';
  const eta=sec=>Math.floor(sec/3600)+tr('時間','h ')+Math.floor(sec/60%60)+tr('分','m');
  const distance=k?.noGuide?tr('針路案内を保留・周囲を確認','Guidance held · check traffic'):v.arrived?tr('到達圏内に入りました','Arrived'):tr('次の目安 ','Next ')+nav.i+'/'+(v.path.length-1)+' · '+hdg+' · '+formatDistance(nav.distance);
  let status=local?tr(local.name,local.en)+'　'+tr(({N:'北流',S:'南流',W:'西流',E:'東流'})[local.flow]??local.flow,local.flow)+' '+local.knots.toFixed(1)+' kt':name;
  let cue=tr('白破線は練習用の参考線','White dashes · exercise track');
  if(sim.mode==='ondoKure')cue=ondoInfo(sim.own,tr);
  if(Object.hasOwn(etajimaRoutes,sim.mode))cue=tr('白破線は港沖までの参考線・水深は推定','Offshore guide · estimated depth');
  if(Object.hasOwn(bisanPorts,sim.mode))cue=tr('白破線は練習線・錨地や水深、岸壁設備は推定','Exercise track · estimated anchorages, depth & quays');
  if(v.route.shodo){
    const s=v.route.shodo;
    status=s.atata?atataMessage(s,sim.epoch,sim.time,tr):name;
    cue=s.tide?tr('潮位は模擬・実際の干潮時刻と異なります','Simulated water level · not actual tide times'):tr('推定経路・水深未確認・港内は手動','Estimated track · depths unknown · manual docking');
  }
  let warn=false;
  if(v.route.chart){
    const canal=['suez','panama','chaophraya'].includes(sim.mode);
    const nearby=v.route.chart.bridges?.find(b=>dist(sim.own,(v.route.chart.toLocal??project)(b.lon,b.lat))<(sim.mode==='chaophraya'?850:2600));
    status=tr(...regions[sim.mode].direction)+(v.speedLimit?' · '+limitText(sim.ocean?.zone??sim.mode,v.speedLimit)+(v.limitSOG?' SOG':' STW'):'');
    if(sim.mode==='irago'){
      const outbound=v.route.fromNagoya,{lat}=unproject(sim.own);
      if(outbound)status=tr('南航','Outbound')+(v.speedLimit?' · '+v.speedLimit+' kt STW':'');
      if(v.route.nagoya?.face){
        const quay=v.route.nagoya;
        status=name;
        cue=quay.key==='R2'?tr('改良工事の想定・沖から見学','Simulated construction · remain offshore'):
          quay.key.startsWith('V')?tr('岸壁に平行に。船尾の水空きを確認','Align alongside · watch the stern gap'):
          tr('手動接岸・岸壁区分は推定','Manual berthing · estimated berth limits');
      }else if(v.route.iseFerry){
        status=name+tr('・模擬交通',' · simulated traffic')+(v.speedLimit?' · '+v.speedLimit+' kt STW':'');
        cue=tr('航路船・巨大船を避航。横断時は12 kt制限の対象外','Give way to through traffic including giants · 12 kt limit except when crossing');
      }else if(v.nagoyaChannel===2){
        status=tr('名古屋港・西航路','Nagoya · West Channel');
        cue=nagoyaPosition(unproject(sim.own),v.route.chart.channels).bend?
          tr('屈曲部 · 追越し禁止／付近の他船は出入・横断禁止','Bend · no overtaking. Nearby vessels may not enter, exit or cross'):
          tr('金城交差部 · 東航路船を避け、東航路内で出会う北航路船も避ける','Give way to East traffic and to North traffic when meeting in East');
      }else if(v.nagoyaChannel>=0){
        const east=v.nagoyaChannel===0;
        status=(east?tr('名古屋港・東航路','Nagoya · East Channel'):tr('名古屋港・北航路','Nagoya · North Channel'))+
          (outbound?tr(' 出港',' outbound'):tr(' 入港',' inbound'));
        if(!east)cue=outbound?
          tr('東航路へ合流 · 東航路を航行中の船を優先','Joining East Channel · give way to its traffic'):
          tr('金城ふ頭沖 · 目安は北航路第3・4号の手前','Off Kinjo Pier · approach North Nos. 3 and 4');
        else if(lat>35.014&&!outbound)cue=tr('北航路へ · 左舷に北第1号、行き会いは右側','North Channel ahead · No. 1 to port, keep right when meeting');
        else if(outbound&&lat<34.993)cue=tr('東航路南口へ · 右舷に緑の奇数標','South entrance · green odd numbers to starboard');
        else if(!outbound&&lat>34.998)cue=tr('北航路へ · 第11号と第12号の間を通過','North Channel ahead · pass between Nos. 11 and 12');
        else cue=outbound?
          tr('高潮防波堤へ · 第7号は右舷、第8号は左舷','Breakwater · No. 7 to starboard, No. 8 to port'):
          tr('高潮防波堤へ · 第7号は左舷、第8号は右舷','Breakwater · No. 7 to port, No. 8 to starboard');
        if((!east||!outbound&&lat>35.014)&&sim.own.spec.draft>=10)
          cue+=tr(' · 北航路10〜12 m、船底余裕未確認',' · North 10–12 m, clearance unknown');
      }else if(lat>34.9184){
        cue=outbound?tr('伊勢湾へ · 第6号から第4号を左舷に（500総トン以上への指導）','Ise Bay · Nos. 6–4 to port (guidance for 500+ GT)'):
          tr('名古屋港・東航路南口へ · 第2号の赤い灯標は右舷','Nagoya East Channel · red No. 2 to starboard');
      }else if(lat>(outbound?34.62:34.59)){
        cue=outbound?tr('航行指導 · 500総トン以上は伊勢湾第6・5・4号を左舷に','JCG guidance · 500+ GT leave Nos. 6, 5, 4 to port'):
          tr('航行指導 · 500総トン以上は伊勢湾第4〜6号を左舷に','JCG guidance · 500+ GT leave Nos. 4–6 to port');
      }else if(outbound&&lat<34.554){
        cue=tr('太平洋へ · 伊勢湾第2号、第1号を左舷に','Pacific · leave Ise Nos. 2 and 1 to port');
      }else cue=sim.own.spec.length>=200?
        tr('伊良湖水道へ · 巨大船の通航は個別指示。現示は未再現','Irago · giant ship instructions not simulated'):
        sim.own.spec.length>=130?
          tr('伊良湖水道へ · 130 m以上200 m未満は管制信号に従う。現示は未再現','Irago · 130 to under 200 m obey control signals. Indications not simulated'):
          tr('伊良湖水道へ · 航路内はできる限り右側、横断時を除き対水12 kt以下','Irago · keep right where possible, 12 kt STW except crossing');
    }else if(sim.mode==='ryukyu'){
      const [from,to]=(v.route.sakura??v.route.chart).ports.slice(v.ryukyuLeg,v.ryukyuLeg+2);
      status=tr(from.name,from.en)+' → '+tr(to.name,to.en);
      const diversion=to.key==='inobe'?0:to.key==='chabana'?1:null;
      cue=diversion!=null?tr(...callInfo[diversion]):sim.automatic?.mode==='berth'?tr('自動接岸の試作・仮想岸壁','Trial auto berth · simulated quay'):v.route.sakura?tr('推定経路。港内は手動操船。目標は可動橋の約160 m沖。','Estimated track. Steer manually in port. Aim about 160 m off the ramp.'):tr('推定経路。各港の目標点で次の区間を表示。港内は手動操船。','Estimated track. Next leg at each stop. Steer manually in port.');
      if(v.route.tane)cue=tr('推定経路・港内は手動操船。岸壁位置は概略、水深未確認。','Estimated track. Steer manually in port. Quays approximate, depths unverified.');
      if(to.key==='naha'&&!v.route.nahaEntry)cue=tr('北側の推定経路は浅礁に接近。水深未確認。実航海不可。','Northern guide near reefs. Depth unverified. Not for navigation.');
      if(v.route.yamato)cue=tr(...yamatoNote);
      else if(v.route.nahaEntry)cue=tr('唐口から那覇水路。管制信号は模擬、経路は推定。水深未確認。','Tokuchi to Naha Channel. Simulated signals, estimated track. Depth unverified.');
    }else if(sim.mode==='ikiTsushima'){
      status=v.route.chart.viaAshibe?(v.toIzuhara?tr('芦辺 → 厳原','Ashibe → Izuhara'):tr('博多 → 芦辺','Hakata → Ashibe')):
        v.toIzuhara?tr('郷ノ浦新港 → 厳原','Gonoura → Izuhara'):tr('博多 → 郷ノ浦新港','Hakata → Gonoura');
      cue=tr('白破線は推定経路。港内は手動で操船してください。','Estimated track. Manoeuvre manually inside the harbour.');
    }else if(sim.mode==='cubaLoop'){
      status=tr(...regions.cubaLoop.starts[v.part]);
      cue=tr('白破線は模擬コース・礁は概略・浅瀬は推定','Exercise track · reefs approximate, shoals estimated');
    }else if(v.route.chart.key==='cuba'){
      status=tr(...regions[sim.mode].starts[v.fromCuba?2:0]);
      cue=tr('白破線は民間船の模擬コース・海流は推定','Civilian exercise track in white · modelled current');
    }else if(nearby)cue=tr(nearby.name,nearby.en)+' · '+chartClearance(nearby,tr);
    else if(sim.mode==='panama')cue=(v.nextLock===1?tr('ガトゥン湖','Gatún Lake'):v.nextLock===2?tr('ミラフローレス湖','Miraflores Lake'):tr('パナマ運河','Panama Canal'))+tr(' · 水位 ',' · Level ')+v.waterLevel.toFixed(1)+' m';
    else if(sim.mode==='suez')cue=tr('対向船団は大苦湖・複線部を使用','Convoys pass in the lake / parallel channel');
    else if(sim.mode==='gibraltar')cue=tr('西航は北側の通航路　東航は南側','Westbound north · Eastbound south');
    else if(v.route.chart.berth){
      const b=v.route.chart.berth,p=project(b.lon,b.lat);
      const range=dist(sim.own,p),angle=Math.round(course(sim.own,p))%360;
      cue=tr(b.name,b.en)+tr('・離着岸目安 ',' · Berth guide ')+formatDistance(range)+(Math.round(range)>5?' · '+String(angle).padStart(3,'0')+'°':'');
    }
    else if(regions[sim.mode].homePort)cue=tr('港内自由航行・白破線は推定経路','Free sailing · estimated track in white');
    else if(v.route.chart.tss)cue=tr('白破線は自船側の参考線・水色は対向','White dashes · your track, cyan · opposing');
    else if(v.portRule)cue=approachNote(v.portRule,tr);
    else if(v.route.chibaQuay){
      status=v.route.dezu?tr('出洲ふ頭・右舷仮バース（推定）','Dezu · simulated starboard berth'):tr('千葉中央ふ頭・右舷接岸','Chiba Chuo · starboard berth');
      cue=tr('停止・岸壁から約4 m以内でもやい','Stop within ~4 m to tie up');
    }
    else if(v.route.kimitsu){
      status=tr('君津地区・西製品岸壁','Kimitsu · west quay');
      cue=tr('全天候岸壁付近へ · 位置は概略、水深は未確認','Covered berth · approximate position, depth unknown');
    }
    else cue=tr(...regions[sim.mode].route);
    if(v.route.exercise){
      status=tr(v.route.exercise.ja,v.route.exercise.en);
      cue=v.route.exercise.ulcv?ulcvGuide(v.route.exercise,tr(false,true)):v.route.exercise.fromShibaura?shibauraCue(sim.own.spec,tr):
        v.route.exercise.uraga?tr('渡船場の先がレンガドック。参考線・水深未確認','Brick dock beyond the ferry. Simulated track · depth unverified'):
        v.route.exercise.tatsumi?tr('青い上屋前へ・接岸位置は模擬、岸壁公表水深5 m','Blue shed · simulated berth, published depth 5 m'):
        tr('接岸位置は模擬・水深未確認','Simulated berth · unverified depth');
    }
    if(sim.ocean)cue=offshoreInfo(sim,tr)||cue;
    const nagoya=sim.mode==='irago'&&unproject(sim.own).lat>34.95;
    warn=v.wrongLane||nav.off>(canal||nagoya?120:2600);
    if(nagoya&&!v.route.iseFerry){
      const alert=nagoyaEncounter(sim,tr);
      if(alert){cue=alert;warn=true;}
    }
    if(v.channelRule){
      warn ||= v.channelRule.giant;
      cue=channelMessage(v.channelRule,tr);
    }else if(v.route.iseFerry){
      const approaching=iragoEncounter(sim);
      if(approaching){
        warn=true;
        cue=approaching==='giant'?tr('巨大船接近・航路船を避けて横断','Giant ship approaching · give way before crossing'):
          tr('航路船接近・横断前に避航','Through traffic approaching · give way before crossing');
      }
    }else if(v.wrongLane)cue=tr('対向側に接近・白破線を確認','Near opposing lane · check white dashes');
    if(warn&&!sim.freeSailing&&(!v.route.iseFerry||nav.off>2600))cue+='\n'+tr('参考線から ','Off track ')+formatDistance(nav.off);
    if(sim.mode==='cubaLoop'){
      const edge=availableSpace(sim.own,v.geography.bounds);
      const hazard=hazardNear(v.route.chart,sim.own,1852);
      if(edge<3704||hazard){
        warn=true;
        cue=edge<0?tr('航行エリア外','Outside chart'):edge<3704?tr('航行エリア端に接近','Chart edge near'):
          hazard.type==='reef'?tr('礁・サンゴ礁に接近（概略）','Reef nearby (approx.)'):tr('浅瀬に接近（推定）','Shoal nearby (est.)');
      }
    }
    if(v.route.chart.avoidance?.some(r=>inBoundary(unproject(sim.own),r))){
      cue=tr('船舶回避区域内・タンク船と登録長50m超は原則航行禁止','ATBA · tank vessels and vessels over 50 m registered length generally prohibited');
      warn=true;
    }
    return {status,cue,distance,warn};
  }
  if(v.inKuru||(!local&&v.westPath&&v.nav.i<=v.path.findLastIndex(p=>unproject(p).lon>=132.87))){
    const side=k.required==='middle'?tr('中水道','Middle'):tr('西水道','West');
    const label=k.flow==='N'?tr('北流','N current'):tr('南流','S current');
    const way=v.travel==='east'?tr('東航','East'):tr('西航','West');
    status=tr('来島 ','Kurushima ')+way+'・'+label+'　'+(k.continuing?tr('継続','Stay'):k.against?tr('逆潮','Against'):tr('順潮','With'))+' → '+side;
    if(!v.inKuru)status=tr('来島の現在想定　','Kurushima now · ')+way+' '+label+' → '+side;
    cue=(k.forecast?tr('推算 ','Forecast '):tr('模擬信号 ','Model '))+k.signal+tr('　転流まで ',' · Turn in ')+eta(k.turnIn);
    if(k.hashihama)cue+='\n'+tr('小島・波止浜間の出入　他船の四国側','Hashihama transit · keep to Shikoku side of others');
    if(k.handoff){warn=true;cue+='\n'+tr('対向流を確認。安全に移れるときに指定側へ','Observe opposing traffic. Rejoin the indicated side when safe.');}
    else if(k.warning){warn=true;cue+='\n'+tr('水道違い・航行は続けられます','Wrong channel · sailing continues');}
    else if(k.continuing)cue+='\n'+tr('水道内で転流・同じ水道を継続','Reversal within channel · continue');
    else if(v.inKuru)cue+='\n'+tr('北流　西航は中・東航は西\n南流　西航は西・東航は中','N · west→middle, east→west\nS · west→west, east→middle');
    else cue+='\n'+tr('到着時の流向を再確認','Recheck current on approach');
    if(k.minKnots!=null){
      warn ||= k.speedWarning;
      cue+='\n'+(k.speedWarning?tr('対水速力不足　','Low STW · '):'')+tr('逆潮＋4 kt　必要対水 ','Current + 4 kt · min STW ')+(Math.ceil(k.minKnots*10)/10).toFixed(1)+' kt';
    }
    if(k.noPassing){
      warn ||= !!v.kuruOvertake;
      cue+='\n'+(v.kuruOvertake?tr('追越し禁止・先行船に接近','No passing · closing on vessel ahead'):tr('追越し禁止区間','No overtaking zone'));
    }
    if(v.inKuru&&v.westPath&&!sim.driftOff){
      const value=(sim.current?.gradient||0)/RAD*60;
      cue+='\n'+tr('潮流による回頭傾向（推定）','Est. current yaw tendency ')+(value>0?' +':' ')+value.toFixed(1)+'°/min';
    }
  }else if(local)cue=local.turnIn===null?tr('次の転流は範囲外','Next turn unknown'):(local.turnForecast?tr('推算　転流まで ','Forecast · Turn in '):tr('模擬　転流まで ','Model · Turn in '))+eta(local.turnIn);
  if(v.part===251&&v.islandRev===1)cue=tr('旧保存の斜交線・横断はできるだけ直角に','Legacy oblique guide · cross as nearly perpendicular as possible');
  if(v.islandRev===2&&!local&&!sim.driftOff&&!v.route.shodo.tide&&!v.route.shodo.quay&&!v.route.shodo.near){
    cue+=tr('・局地潮流は模擬',' · Local flow simulated');
  }
  if(v.channelRule){
    warn ||= v.channelRule.wrong;
    cue=channelMessage(v.channelRule,tr)+'\n'+cue;
  }
  if(!k.inRoute&&v.nav.off>900&&!sim.freeSailing){
    warn=true;cue+='\n'+tr('参考線から ','Off track ')+formatDistance(v.nav.off)+tr('・航行継続可',' · advisory');
  }
  const advice=hayatoAdvice(sim.mode,local,sim.own.speed/KNOT,sim.own.spec,tr(false,true));
  if(advice){warn ||=advice.warn;cue=advice.text+'\n'+cue;}
  if(v.overtakeWarning){
    warn=true;
    cue=tr('早鞆瀬戸水路では追越し禁止です。速力を調整してください',
      'No overtaking in Hayatomo Suido. Adjust speed.')+'\n'+cue;
  }
  return {status,cue,distance,warn};
}
