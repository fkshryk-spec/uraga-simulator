import {savedWeather} from './preset.js';
import {westWeather as weather,westCoast as raw,world} from '#area-data';
import {regions,sailingRegions} from './world.js';
import {closedAreas} from './limits.js';
import {portRule,approachNote} from './australia-port.js';
import {prepareLocks} from './locks.js';
import {excluded,operatingDraft,flowAlong,inBoundary,limitText} from './passage-rules.js';
import {westRoutes,westBridges} from './west-routes.js';
import {awajiRoutes} from './awaji.js';
import {kurushima,kurushimaLimits,kurushimaSignals,tideYaw} from './kurushima.js';
import {hayatoAdvice} from './pilotage.js';
import {straitFlow} from './strait-flow.js';
import {project,unproject,fixedEpoch} from './coordinates.js';
import {createBoat,setCruise,KNOT} from './dynamics.js';
import {makeCoast,setWater,RAD,dist,clamp,toYards} from './simulation.js';

import {westernLanes} from './traffic-west.js';
import {etajimaTraffic} from './etajima.js';
import {etajimaRoutes} from './etajima-water.js';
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
      get chart(){return pack&&data.routes?{...data,...data.routes[id]}:data;},get points(){return this.chart.route;}}];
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
    const [w,s,e,n]=chart.bounds;
    const geography={closed:closedAreas(mode,chart.bounds,project),polygons:chart.polygons.map(r=>r.map(toMap)),bounds:[...toMap([w,n]),...toMap([e,s])],elevation:chart.elevation,mode:regions[mode].pack??mode};
    foreignCoasts.set(chart.polygons,{geography,index:makeCoast(geography)});
  }
  return foreignCoasts.get(chart.polygons);
}
let geography,index;
export function releaseWestCoast(){geography=index=null;}
export function westCoast(){
  if(!geography){
    geography={polygons:raw.polygons.map(r=>r.map(toMap)),bounds:[...toMap([w,n]),...toMap([e,s])],elevation:raw.elevation};
    index=makeCoast(geography);
  }
  return {geography,index};
}
const distance=(p,a,b)=>{
  const x=b.x-a.x,z=b.z-a.z;
  const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);
};
export function passage(point,path){
  let closest=Infinity,i=1;
  for(let j=1;j<path.length;j++){
    const d=distance(point,path[j-1],path[j]);
    if(d<closest){closest=d;i=j;}
  }
  if(i<path.length-1&&dist(point,path[i])<120)i++;
  return {i,off:closest,bearing:course(point,path[i]),distance:dist(point,path[i])};
}
function currents(sim,ms,x,z){
  const {west:v,own}=sim;
  const pos=unproject({x,z});
  if(v.route.chart){
    v.tide={inRoute:false};
    v.nav=passage(own,v.path);
    if(!regions[sim.mode].port&&v.nav.i===v.path.length-1&&v.nav.distance<220)v.arrived=true;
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
      const t=v.route.chart.tss;
      sim.zone.limit=inBoundary(pos,[...t.north[0],...t.south[0].slice().reverse()]);
      v.speedLimit=sim.zone.limit?12:null;
    }
    if(sim.mode==='malacca'&&(own.spec.draft>=15||own.spec.model==='tanker'&&own.spec.length>300)){
      sim.zone.limit=pos.lon<=101.16||pos.lon>=103.55&&pos.lon<=103.82;
      v.speedLimit=sim.zone.limit?12:null;
    }
    if(sim.mode==='blacksea'){
      sim.zone.limit=pos.lat<=41.2257;
      v.speedLimit=sim.zone.limit?10:null;
    }
    const kt=flowAlong(sim.mode,sim.time,pos.lon,pos.lat);
    const direction=(sim.mode==='gibraltar'?270:along)+(kt<0?180:0);
    const speed=Math.abs(kt)*KNOT;
    return {vx:Math.sin(direction*RAD)*speed,vz:-Math.cos(direction*RAD)*speed,direction:direction%360,speed,
      time:ms,station:pos,source:'推定表層流 / Modelled surface current'};
  }
  const k=kurushima({...pos,heading:own.heading/RAD,travel:v.travel,flow:v.flow,seconds:sim.time,epoch:ms,entry:v.tide?.entry,stw:own.speed/KNOT});
  v.tide=k;
  v.inKuru=Math.abs(pos.lon-132.992)<.113&&Math.abs(pos.lat-34.12)<.077;
  const local=straitFlow({...pos,seconds:sim.time,epoch:ms,reverse:false});
  v.local=local;
  const current=local||k;
  const gradient=v.westPath&&v.inKuru&&!local&&!sim.driftOff?
    tideYaw(pos.lon,pos.lat,own.heading,own.spec.length,v.flow,sim.time,ms):0;
  const speed=current.knots*KNOT, direction=current.bearing;
  v.path=v.westPath&&k.required==='west'?v.westPath:v.main;
  const nav=passage(own,v.path);
  if(nav.i>1)v.started=true;
  if(nav.i===v.path.length-1&&nav.distance<220&&(!v.loop||v.started))v.arrived=true;
  v.nav=nav;
  return {vx:speed*Math.sin(direction*RAD),vz:-speed*Math.cos(direction*RAD),speed,direction,gradient,
    time:ms,station:pos,source:(local?.forecast||(!local&&k.forecast&&v.inKuru))?'海上保安庁推算値を補間・局地流は模擬':'シミュレーション用の潮流モデル / Simulated current'};
}
export function startAt(mode,path,part){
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
export function startWest(ships,mode,ship=regions[mode]&&!regions[mode].domestic?'container':'escort',flow='archive',part=0,epoch=fixedEpoch){
  const reason=excluded(mode,ship);
  if(reason)throw new RangeError(reason);
  const route=itineraries[mode],{geography,index}=route.chart?chartCoast(route.chart,mode):westCoast();
  const travel=mode==='kurushimaEast'?'east':'west';
  const free=regions[mode]?.port===true;
  const lanes=free&&route.chart.fairways;
  const branchIndex=mode==='newyork'?({9:0,10:0})[part]:mode==='djibouti'?({11:0,12:0,13:1,14:1})[part]:undefined;
  const alternate=lanes?route.chart.extraRoutes?.[branchIndex]:null;
  const leg=alternate??route.chart;
  // A berth departure is a separate, cold start parallel to the quay.
  // The first outbound guide point is in the turning basin ahead.
  const berth=((mode==='aomori'&&part===15)||(mode==='hakodate'&&part===16))&&route.chart.berth;
  const outbound=free&&(!!berth||part===2||alternate&&[10,12,14].includes(part));
  const main=(lanes?(outbound?leg.opposite:leg.route):route.points).map(point),westPath=route.westPoints?.map(point);
  if(!lanes&&outbound)main.reverse();
  const branch=westPath&&kurushima({lon:route.points[0][0],lat:route.points[0][1],heading:0,travel,flow,epoch}).required;
  const path=branch==='west'?westPath:main;
  let j=outbound?0:startAt(mode,path,part);
  if(lanes&&part===1&&Number.isInteger(leg.approach))j=leg.approach;
  // Long hulls overlap the coarse shoal mask in Kure. In Naka Suido
  // the mask crosses the first few seconds of the route, so start all
  // classes at the following waypoint without changing channels.
  if(mode==='kureKanmon'&&part===0){
    if(shallowHull({...path[j],heading:course(path[j],path[j+1])*RAD,spec:ships[ship]}))j++;
  }
  if(mode==='akashiKure'&&part===1&&path===main)j++;
  const pos=berth?project(berth.lon,berth.lat):path[j],heading=(berth?berth.heading:course(pos,path[j+1]))*RAD;
  if(berth){
    // The 26 m centre offset is for a ferry. Give overhanging hulls more
    // room on the water side and clear the ends of the short quay.
    const extra=Math.max(0,(ships[ship].beam-26)/2,(ships[ship].length-224.5)/4);
    const direction=mode==='aomori'?1:-1;
    const lead=Math.max(0,(ships[ship].length-224.5)*.55);
    pos.x+=direction*extra*Math.cos(heading)+lead*Math.sin(heading);
    pos.z+=direction*extra*Math.sin(heading)-lead*Math.cos(heading);
  }
  const limit=mode==='suez'?(ships[ship].model==='tanker'&&ships[ship].draft>44*.3048?14:16)/1.852:
    mode==='bosporus'||mode==='dardanelles'||mode==='blacksea'&&route.points[j][1]<=41.2257?10:null;
  const knots=berth||ship==='pleasure'?0:free?6:ship==='kurofune'?8:mode==='panama'?8.5:limit?Math.floor(limit*10)/10:12;
  const own=setCruise(createBoat(ships[ship],pos.x,pos.z,heading),knots);
  if(route.chart)own.chartKey=route.chart.key??regions[mode].pack??mode;
  const sim={ships,coast:index,own,traffic:[],mode,trip:{},trail:[{...pos}],time:0,frameRemainder:0,
    zone:{id:null,limit:false,distance:0},over:false,ended:null,
    west:{route,main,westPath,path,travel,flow,geography,loop:mode==='awaji',started:false,arrived:false}};
  sim.freeSailing=free;
  sim.west.water=(ms,x,z)=>currents(sim,ms,x,z);
  if(route.chart?.opposite?.length)sim.west.other=(lanes?(outbound?leg.route:leg.opposite):route.chart.opposite).map(point);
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
}
export function westInfo(sim,tr){
  const v=sim.west,k=v.tide,{nav,local}=v;
  const name=tr(v.route.name,v.route.en);
  const yd=n=>toYards(n).toLocaleString('en-US')+' yd';
  const hdg=(Math.round(nav.bearing)%360).toString().padStart(3,'0')+'°';
  const eta=sec=>Math.floor(sec/3600)+tr('時間','h ')+Math.floor(sec/60%60)+tr('分','m');
  const distance=v.arrived?tr('到達圏内に入りました','Arrived'):tr('次の目安 ','Next ')+nav.i+'/'+(v.path.length-1)+' · '+hdg+' · '+yd(nav.distance);
  let status=local?tr(local.name,local.en)+'　'+tr(({N:'北流',S:'南流',W:'西流',E:'東流'})[local.flow]??local.flow,local.flow)+' '+local.knots.toFixed(1)+' kt':name;
  let cue=tr('白破線は練習用の参考線','White dashes · exercise track');
  if(Object.hasOwn(etajimaRoutes,sim.mode))cue=tr('白破線は港沖までの参考線・水深は推定','Offshore guide · estimated depth');
  let warn=false;
  if(v.route.chart){
    const canal=['suez','panama','chaophraya'].includes(sim.mode);
    const nearby=v.route.chart.bridges?.find(b=>dist(sim.own,project(b.lon,b.lat))<(sim.mode==='chaophraya'?850:2600));
    status=tr(...regions[sim.mode].direction)+(v.speedLimit?' · '+limitText(sim.mode,v.speedLimit)+(v.limitSOG?' SOG':' STW'):'');
    if(nearby)cue=tr(nearby.name,nearby.en)+' · '+tr('桁下 約','Clearance ~')+nearby.height+' m';
    else if(sim.mode==='panama')cue=(v.nextLock===1?tr('ガトゥン湖','Gatún Lake'):v.nextLock===2?tr('ミラフローレス湖','Miraflores Lake'):tr('パナマ運河','Panama Canal'))+tr(' · 水位 ',' · Level ')+v.waterLevel.toFixed(1)+' m';
    else if(sim.mode==='suez')cue=tr('対向船団は大苦湖・複線部を使用','Convoys pass in the lake / parallel channel');
    else if(sim.mode==='gibraltar')cue=tr('西航は北側の通航路　東航は南側','Westbound north · Eastbound south');
    else if(v.route.chart.berth){
      const b=v.route.chart.berth,p=project(b.lon,b.lat);
      const range=Math.round(dist(sim.own,p)),angle=Math.round(course(sim.own,p))%360;
      cue=tr(b.name,b.en)+tr('・離着岸目安 ',' · Berth guide ')+range+' m'+(range>5?' · '+String(angle).padStart(3,'0')+'°':'');
    }
    else if(regions[sim.mode].homePort)cue=tr('港内自由航行・白破線は推定経路','Free sailing · estimated track in white');
    else if(v.route.chart.tss)cue=tr('白破線は自船側の参考線・水色は対向','White dashes · your track, cyan · opposing');
    else if(v.portRule)cue=approachNote(v.portRule,tr);
    else cue=tr(...regions[sim.mode].route);
    warn=v.wrongLane||nav.off>(canal?120:2600);
    if(v.wrongLane)cue=tr('対向側に接近・白破線を確認','Near opposing lane · check white dashes');
    if(warn&&!sim.freeSailing)cue+='\n'+tr('参考線から ','Off track ')+yd(nav.off);
    return {status,cue,distance,warn};
  }
  if(v.inKuru||(!local&&v.westPath&&v.nav.i<=v.path.findLastIndex(p=>unproject(p).lon>=132.87))){
    const side=k.required==='middle'?tr('中水道','Middle'):tr('西水道','West');
    const label=k.flow==='N'?tr('北流','N current'):tr('南流','S current');
    const way=v.travel==='east'?tr('東航','East'):tr('西航','West');
    status=tr('来島 ','Kurushima ')+way+'・'+label+'　'+(k.continuing?tr('継続','Stay'):k.against?tr('逆潮','Against'):tr('順潮','With'))+' → '+side;
    if(!v.inKuru)status=tr('来島の現在想定　','Kurushima now · ')+way+' '+label+' → '+side;
    cue=(k.forecast?tr('推算 ','Forecast '):tr('模擬信号 ','Model '))+k.signal+tr('　転流まで ',' · Turn in ')+eta(k.turnIn);
    if(k.warning){warn=true;cue+='\n'+tr('水道違い・航行は続けられます','Wrong channel · sailing continues');}
    else if(k.continuing)cue+='\n'+tr('水道内で転流・同じ水道を継続','Reversal within channel · continue');
    else if(k.speedWarning){warn=true;cue+='\n'+tr('逆潮時の速力不足に注意','Check speed against current');}
    else if(v.inKuru)cue+='\n'+tr('北流　西航は中・東航は西\n南流　西航は西・東航は中','N · west→middle, east→west\nS · west→west, east→middle');
    else cue+='\n'+tr('到着時の流向を再確認','Recheck current on approach');
    if(v.inKuru&&v.westPath&&!sim.driftOff){
      const value=(sim.current?.gradient||0)/RAD*60;
      cue+='\n'+tr('潮流による回頭傾向（推定）','Est. current yaw tendency ')+(value>0?' +':' ')+value.toFixed(1)+'°/min';
    }
  }else if(local)cue=local.turnIn===null?tr('次の転流は範囲外','Next turn unknown'):(local.turnForecast?tr('推算　転流まで ','Forecast · Turn in '):tr('模擬　転流まで ','Model · Turn in '))+eta(local.turnIn);
  if(!k.inRoute&&v.nav.off>900&&!sim.freeSailing){
    warn=true;cue+='\n'+tr('参考線から ','Off track ')+yd(v.nav.off)+tr('・航行継続可',' · advisory');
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
