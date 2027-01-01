// A small, explicitly synthetic cast for each departure. Distances are
// metres forward and to starboard of the starting position, speeds in kt.
// The same contacts then use the normal collision and manoeuvring model.
import {readTraffic,merchantRoutes} from './simulation.js';
import {safeWater} from './traffic-water.js';
import {constructionTraffic} from './harbour-works.js';
import {workLabel} from './work-models.js';

export const trafficScenes={
  fishing:['漁船のいる海域','Fishing boats'],
  catching:['同航船に追いつく','Catching slower traffic'],
  meeting:['反航船とすれ違う','Meeting oncoming ships'],
  crossing:['航路を横切る船','Crossing traffic'],
  entrance:['航路出入口に集まる船','Busy channel entrance']
};
const passages=new Map(merchantRoutes.map(r=>[r.scenario,r.route]));
for(const id of ['north','south','inbound','outbound','harumiRun'])passages.set(id,id);
import {periodKeys} from './carrier-register.js';
for(const id of ['yokosuka','escort190','escort150','escort161','escort133','escort197','escort248','opv90','transport80','transport120','lha257','carrier337','usCarrier','usCruiser','kurofune','historic263','destroyer118a','destroyer118b','destroyer129',...periodKeys])passages.set(id,'north');
const northOptions={...trafficScenes,closeMeeting:['反航船の接近（自動操舵の試行）','Close encounter · pilot trial']};
const pilotScenes={...northOptions,
  starboard:['南口手前・右舷からの横切り','Before south gate · crossing from starboard'],
  port:['南口手前・左舷からの横切り','Before south gate · crossing from port'],
  leader:['南口手前・低速の先行船','Before south gate · slower ship ahead']
};
const chibaScenes={
  dezu:['出洲・仮バースチャレンジ（499総トン型ケミカル）','Dezu · temporary berth (499 GT chemical tanker)'],
  works:['千葉中央・浚渫船と港湾工事（模擬）','Chiba Chuo · Dredging and port works (simulated)']
};
export const trafficOptions=id=>id==='chiba'?chibaScenes:id==='cargo'?pilotScenes:passages.get(id)==='north'?northOptions:trafficScenes;
export const offersTrafficScenes=id=>id==='chiba'||passages.has(id);
export const validTrafficScene=(id,key)=>offersTrafficScenes(id)&&Object.hasOwn(trafficOptions(id),key);
const types={
  cargoFerry121:['貨客船','Cargo ferry'],bunker95:['燃料補給船','Bunkering vessel'],
  fishing:['漁船','Fishing boat'],coastal499:['内航貨物船','Coastal cargo ship'],
  ropax:['フェリー','Ferry'],roro:['RORO船','Ro-ro ship'],
  tanker:['タンカー','Tanker'],box499:['内航コンテナ船','Coastal box ship']
};
export function sceneTrafficLabel(t,tr){
  if(t?.workSite)return workLabel(t.spec.workKey,tr)+' '+t.workSite;
  return t?.sceneType?tr(...types[t.sceneType])+' '+t.sceneNumber:t?.name;
}
function slots(route,scene){
  const south=route==='south',out=route==='outbound';
  // The two north/south starts are not centred on the same lateral offset.
  // Keep contrary tracks on the other side of the buoy line.
  const other=south?-1110:-825,slow=south?-185:150;
  switch(scene){
    case 'fishing':return [
      ['fishing',890,640,6,2.6],['fishing',1160,845,172,2.1],['fishing',1580,695,12,3.4]];
    case 'catching':return [['coastal499',1060,slow,0,5.6]];
    case 'starboard':return [['cargoFerry121',1550,1550,-90,12]];
    case 'port':return [['cargoFerry121',1550,-1550,90,12]];
    case 'leader':return [['bunker95',1180,0,0,6]];
    case 'closeMeeting':return [['roro',1900,-50,180,11]];
    case 'meeting':return [['roro',1150,other,180,11],['tanker',2440,other-160,180,9.3]];
    // Keep the southbound crossing clear of the Nakanose junction.
    case 'crossing':return [['ropax',south?2450:1490,610,-90,11.6]];
    case 'entrance':return [
      ['tanker',1060,other,180,9.2],['roro',2390,other-158,180,10.2],
      ['box499',1460,slow,0,9.6],['coastal499',2950,0,0,9],
      ['fishing',760,out?775:895,5,3.5]];
    default:return [];
  }
}
export function createSceneTraffic(sim,key){
  if(key==='works')return constructionTraffic(sim);
  const route=passages.get(sim.scenario??sim.mode);
  if(!route||sim.west||!validTrafficScene(sim.scenario??sim.mode,key))return [];
  const own=sim.own,c=Math.cos(own.heading),s=Math.sin(own.heading);
  const entries=slots(route,key).map(([type,forward,right,turn,knots],i)=>{
    const ship=sim.ships[type],spec=type==='fishing'?{model:'fishing',length:19,beam:4.8,draft:1.6}:
      {model:ship.model==='container'?'cargo':ship.model,appearance:ship.appearance,length:ship.length,beam:ship.beam,draft:ship.draft};
    const pos={x:own.x+forward*s+right*c,z:own.z-forward*c+right*s};
    const course=(360+own.heading*180/Math.PI+turn)%360;
    return {id:'scene-'+key+'-'+(i+1),name:'SIM '+(i+1),spec,pos,course,knots,type};
  });
  const traffic=readTraffic({features:[],exerciseFleet:()=>entries},{},own);
  return traffic.filter((t,i)=>{
    const entry=entries.find(e=>e.id===t.id);
    t.sceneType=entry.type;t.sceneNumber=i+1;
    for(const seconds of [0,10,20,30,40,50,60]){
      if(!safeWater(sim,t,{x:t.x+t.dx*seconds,z:t.z+t.dz*seconds},6))return false;
    }
    return true;
  });
}
export function installScene(sim,key){
  const traffic=createSceneTraffic(sim,key);
  sim.traffic=traffic;
  sim.trafficScene=key;
  sim.feed={real:false,simulated:true,presetTime:!!sim.feed?.presetTime,received:0,placed:0,
    snapshot:{features:[]},weather:sim.feed?.weather};
}
