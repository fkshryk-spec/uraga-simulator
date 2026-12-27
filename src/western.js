import {savedWeather} from './preset.js';
import {westWeather as weather,westCoast as raw} from '#area-data';
import {prepareLocks} from './locks.js';
import {westRoutes,westBridges} from './west-routes.js';
import {awajiRoutes} from './awaji.js';
import {kurushima,kurushimaLimits,kurushimaSignals} from './kurushima.js';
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
  const k=kurushima({...pos,heading:own.heading/RAD,travel:v.travel,flow:v.flow,seconds:sim.time,epoch:ms,entry:v.tide?.entry,stw:own.speed/KNOT});
  v.tide=k;
  v.inKuru=Math.abs(pos.lon-132.992)<.113&&Math.abs(pos.lat-34.12)<.077;
  const local=straitFlow({...pos,seconds:sim.time,epoch:ms,reverse:false});
  v.local=local;
  const current=local||k;
  const speed=current.knots*KNOT, direction=current.bearing;
  v.path=v.westPath&&k.required==='west'?v.westPath:v.main;
  const nav=passage(own,v.path);
  if(nav.i>1)v.started=true;
  if(nav.i===v.path.length-1&&nav.distance<220&&(!v.loop||v.started))v.arrived=true;
  v.nav=nav;
  return {vx:speed*Math.sin(direction*RAD),vz:-speed*Math.cos(direction*RAD),speed,direction,
    time:ms,station:pos,source:(local?.forecast||(!local&&k.forecast&&v.inKuru))?'海上保安庁推算値を補間・局地流は模擬':'シミュレーション用の潮流モデル / Simulated current'};
}
export function startAt(mode,path,part){
  if(mode==='akashiKure'&&part===3){
    // Start a fresh westbound exercise on the shared track in Aki Nada,
    // after both Kurushima approaches have merged. Keep both branches intact.
    const {points,westPoints}=itineraries.akashiKure;
    return points.findLastIndex(([x,y],i)=>x!==westPoints[i][0]||y!==westPoints[i][1])+1;
  }
  const mid=({kurushima:2,kurushimaEast:5,kanmon:5,kanmonEast:8,naruto:1,akashi:2})[mode]??Math.floor((path.length-1)/2);
  return part===2?Math.max(0,path.length-3):part===1?mid:0;
}
export function startWest(ships,mode,ship='escort',flow='archive',part=0,epoch=fixedEpoch){
  const route=itineraries[mode],{geography,index}=westCoast();
  const travel=mode==='kurushimaEast'?'east':'west';
  const main=route.points.map(point),westPath=route.westPoints?.map(point);
  const branch=westPath&&kurushima({lon:route.points[0][0],lat:route.points[0][1],heading:0,travel,flow,epoch}).required;
  const path=branch==='west'?westPath:main;
  let j=startAt(mode,path,part);
  // Long hulls overlap the coarse shoal mask in Kure. In Naka Suido
  // the mask crosses the first few seconds of the route, so start all
  // classes at the following waypoint without changing channels.
  if(mode==='kureKanmon'&&part===0){
    if(shallowHull({...path[j],heading:course(path[j],path[j+1])*RAD,spec:ships[ship]}))j++;
  }
  if(mode==='akashiKure'&&part===1&&path===main)j++;
  const pos=path[j],heading=course(pos,path[j+1])*RAD;
  const knots=ship==='pleasure'?0:ship==='kurofune'?8:12;
  const own=setCruise(createBoat(ships[ship],pos.x,pos.z,heading),knots);
  const sim={ships,coast:index,own,traffic:[],mode,trip:{},trail:[{...pos}],time:0,frameRemainder:0,
    zone:{id:null,limit:false,distance:0},over:false,ended:null,
    west:{route,main,westPath,path,travel,flow,geography,loop:mode==='awaji',started:false,arrived:false}};
  sim.west.water=(ms,x,z)=>currents(sim,ms,x,z);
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
  }else if(local)cue=local.turnIn===null?tr('次の転流は範囲外','Next turn unknown'):(local.turnForecast?tr('推算　転流まで ','Forecast · Turn in '):tr('模擬　転流まで ','Model · Turn in '))+eta(local.turnIn);
  if(!k.inRoute&&v.nav.off>900&&!sim.freeSailing){
    warn=true;cue+='\n'+tr('参考線から ','Off track ')+yd(v.nav.off)+tr('・航行継続可',' · advisory');
  }
  return {status,cue,distance,warn};
}
