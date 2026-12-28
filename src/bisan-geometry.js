// 備讃瀬戸海上交通センター 通航ガイド §§2–3, manual V and VIII
// https://www6.kaiho.mlit.go.jp/bisan/info/tab/kouhou.htm
// 海上交通安全法施行規則 (348M50000800009), 港則法施行規則 別表第二・第四.
// For exercise only. Never use terrain estimates or these signals to navigate.
import {setoSurvey} from '#area-data';
import {project} from './coordinates.js';
import {setoFairways} from './seto-fairways.js';
import {mizushimaInner} from './bisan-ports.js';

const dms=(d,m,s)=>d+m/60+s/3600;
const west=[dms(133,47,12),dms(34,26,9)];
export const controlSites=[
  ['西ノ埼','Nishinosaki',west],
  ['三ツ子島','Mitsugoshima',[dms(133,49,23),dms(34,22,19)]],
  ['三ツ子島','Mitsugoshima',[dms(133,49,21),dms(34,22,18)]],
  ['水島港','Mizushima port',[dms(133,45,31),dms(34,28,43)]]
];

const rad=Math.PI/180;
function offset([lon,lat],bearing,metres){
  const a=bearing*rad;
  return [lon+metres*Math.sin(a)/(111440*Math.cos(lat*rad)),lat+metres*Math.cos(a)/110930];
}

// Endpoints on headlands are approximate readings of the guide, N03
// coastline and GSI maps. The two arms of ES represent one reporting line.
const tano=[dms(133,45,12),dms(34,26,52)],kosei=[133.85285139,34.37317759];
const sw=dms(133,37,19);
const reports=[
  ['SW',[sw,dms(34,18,5)],[sw,34.2844]],
  ['SS',[133.65632,34.28124],[133.81949,34.35326]],
  ['MN',tano,[133.77445,34.45245]],
  ['MW',tano,offset(tano,180,2000)],
  ['ME',west,[133.7956,34.4253]],
  ['ES',offset(kosei,238,2860),kosei,[133.88922,34.37318]],
  ['US',[dms(134,2,27),dms(34,23,9)],[dms(133,58,32),dms(34,21,41)]],
  ['UN',[133.8366,34.4255],[dms(133,58,9),dms(34,26,50)]],
  ['EN',[134.01259,34.45343],[134.07247,34.46487]],
  ['ET',[134.0551,34.4163],[134.1053,34.4148]],
  ['EY',[134.1264,34.4213],[134.1737,34.3979]],
  ['EE',[134.2330,34.4147],[134.20673,34.36966]]
];
const chart=ll=>project(...ll);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
function bounds(ring){
  const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z);
  return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
}
const within=(box,p)=>p.x>=box.x0&&p.x<=box.x1&&p.z>=box.z0&&p.z<=box.z1;
let area;
export function inBisanArea(p){
  area??=bounds([project(133.58,34.27),project(134.30,34.66)]);
  return !!p&&within(area,p);
}
export function inside(p,ring){
  let yes=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;
  }
  return yes;
}
const side=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
export function segmentCut(a,b,c,d){
  const ac=side(c,d,a),bc=side(c,d,b);
  if(ac===bc||ac*bc>0||side(a,b,c)*side(a,b,d)>0)return null;
  return ac/(ac-bc);
}
function clip(ring,distance){
  const out=[];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],da=distance(a),db=distance(b);
    if(da>=0)out.push(a);
    if((da<0)!==(db<0))out.push(mix(a,b,da/(da-db)));
  }
  return out;
}
// The area is in a local plane centred on Tokyo. Convert to local metres
// before offsetting the statutory strips from each edge of the Uko lanes.
function crossingZone(ring,a,b,width){
  const ref=project(134,34.42);
  const kx=111440*Math.cos(34.42*rad)/(project(135,34.42).x-ref.x);
  const kz=110930/(project(134,33.42).z-ref.z);
  const dx=(b.x-a.x)*kx,dz=(b.z-a.z)*kz;
  const scale=-Math.sign(dz*width)*kx*kz/Math.hypot(dx,dz);
  const gap=p=>side(a,b,p)*scale;
  return clip(clip(ring,gap),p=>Math.abs(width)-gap(p));
}

let cache;
export function bisanGeometry(){
  if(cache)return cache;
  const data=setoFairways();
  if(!data)return null;
  const lanes=[],byId={};
  for(const route of data.routes){
    if(!['bisanEast','bisanNorth','bisanSouth','ukoEast','ukoWest','mizushima'].includes(route.id))continue;
    const ring=route.rings[0];
    const axis=setoSurvey.routes.find(r=>r.id===route.id).axis.map(([a,b])=>mix(ring[a-1],ring[b-1],.5));
    const lane={...route,ring,axis,box:bounds(ring)};
    lanes.push(lane);
    byId[route.id]=lane;
  }
  const inner=mizushimaInner.map(chart);
  lanes.push({id:'mizushimaInner',name:'水島港内航路',en:'Mizushima inner channel',
    ring:inner,axis:[],box:bounds(inner)});
  const reportLines=reports.map(([label,...p])=>({label,kind:'report',points:p.map(chart),estimated:label!=='US'}));
  const lines=reportLines.slice();
  const east=byId.bisanEast.ring;
  function limitGate(lane,a,b,towardsEast,estimated=true){
    const points=[];
    for(let i=0;i<lane.ring.length;i++){
      const u=lane.ring[i],v=lane.ring[(i+1)%lane.ring.length],da=side(a,b,u),db=side(a,b,v);
      if((da>=0)!==(db>=0))points.push(mix(u,v,da/(da-db)));
    }
    const sign=Math.sign(side(a,b,project(towardsEast?134.26:133.70,34.37)));
    lane.limited=p=>side(a,b,p)*sign>=0;
    lane.limitRing=clip(lane.ring,p=>side(a,b,p)*sign);
    if(points.length>=2)lines.push({kind:'limit',points,label:'12 kt',estimated});
  }
  // 男木島灯台 353° (points 3 & 10 of the East route);
  // 本島ジョウケンボ鼻 to 牛島北東端, 牛島ザトーメ鼻 160°.
  limitGate(byId.bisanEast,east[2],east[9],false,false);
  limitGate(byId.bisanNorth,project(133.78182,34.38033),project(133.7798,34.36665),true);
  const zato=[133.78063,34.35616];
  limitGate(byId.bisanSouth,chart(zato),chart(offset(zato,160,4000)),true);
  byId.mizushima.limited=()=>true;
  byId.mizushima.limitRing=byId.mizushima.ring;
  lines.push({kind:'limit',points:[byId.mizushima.ring[0],byId.mizushima.ring[12]],label:'12 kt',estimated:false});
  const ue=byId.ukoEast.ring,uw=byId.ukoWest.ring;
  const prohibited=[[ue[1],ue[2],1000],[ue[4],ue[3],-500],[uw[0],uw[1],500],[uw[5],uw[4],-1000]]
    .map(([a,b,width])=>crossingZone(east,a,b,width));
  for(const ring of prohibited)lines.push({kind:'cross',label:'×',estimated:true,points:[...ring,ring[0]]});
  const sites=controlSites.map(([name,en,ll])=>({...chart(ll),name,en,estimated:false}));
  cache={lanes,byId,inner,reportLines,lines,prohibited,sites};
  return cache;
}
export const inLane=(lane,p)=>within(lane.box,p)&&inside(p,lane.ring);
export function inBisanLane(p){
  return inBisanArea(p)&&!!bisanGeometry()?.lanes.some(l=>inLane(l,p));
}
