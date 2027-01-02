import shoals from './north-shoals.json' with {type:'json'};
import {isLand,nearestShore} from './north-land.js';
import {ports} from './north-routes.js';
import {advance,offset,sampleState} from './north-voyage.js';
import {closestTraffic} from './north-traffic.js';

export const rates=[1,5,20,100,600,1000,2000,3000];
export const savedRate=value=>rates.includes(value)?value:[3600,14400].includes(value)?2000:null;

// Transitions in the regional GEBCO mask, west to east from the North Pole.
// A non-match is not evidence of safe water or adequate under-keel clearance.
let edges;
export function shoalCell(lon,lat){
  if(!edges){
    const arr=[];
    let start=0,shift=0;
    for(const char of atob(shoals.data)){
      const b=char.charCodeAt(0);
      start+=(b&127)<<shift;
      if(b&128)shift+=7;
      else{arr.push(start);shift=0;}
    }
    edges=new Uint32Array(arr);
  }
  const x=Math.floor((lon+180-360*Math.floor((lon+180)/360))*30);
  const n=x+10800*Math.floor((90-lat)*30);
  let lo=0,hi=edges.length;
  while(lo<hi){
    const k=(lo+hi)>>>1;
    if(edges[k]<=n)lo=k+1;else hi=k;
  }
  return !!(lo&1);
}
function portRange(s){
  let d=Infinity;
  for(const p of ports){
    if(Math.abs(p.lat-s.lat)>.06)continue;
    d=Math.min(d,offset(s,p).d);
  }
  return d;
}
const river=new Set(['sa-amazon','sa-plata','af-nile','af-congo','af-niger']);
const narrow=new Set(['jp-hario','jp-lagoon','jp-tempo','jp-yard','jp-yard-back','jp-bulk']);
// Distances in metres. These are playback heuristics, not speed limits for navigation.
export function limitRate(s,contact=Infinity){
  let rate=savedRate(s.rate)??1,reason='';
  function cap(n,label){if(n<rate){rate=n;reason=label;}}
  if(rate>5){
    const p=portRange(s);
    const domestic=s.region==='jp';
    if(domestic&&narrow.has(s.id))cap(20,'国内狭水路');
    if(p<6000)cap(p<300?5:p<1400?20:p<3000?100:600,'港に接近');
    if(contact<1600)cap(contact<150?5:contact<300?20:contact<600?100:contact<1000?600:1000,'他船に接近');
    const d=nearestShore(s.lon,s.lat,4500)?.distance??Infinity;
    if(d<4500)cap(d<170?5:d<700?20:d<1700?100:600,'陸地に接近');
    if(rate>5&&isLand(s.lon,s.lat))cap(5,'海岸線付近');
    if(domestic&&d<1800)cap(d<350?5:20,'国内沿岸');
    if(river.has(s.id)||s.region==='uk'&&s.lon>1&&s.lon<2&&s.lat>50.8&&s.lat<51.84)cap(100,'浅瀬・河川（推定）');
    else if(rate>100&&shoalCell(s.lon,s.lat))cap(100,'浅海格子（推定）');
    if(s.pivoting||s.rejoining)cap(20,'変針・航路復帰');
    if(!s.pilot&&Math.abs(s.helm)>0)cap(20,'手動操舵中');
  }
  return {rate,reason};
}
// Spend the wall-clock frame incrementally. Capping only at frame start
// would let a slow device skip an entire approach in one 500-second jump.
export function voyageFrame(s,track,feeds,wall){
  let state=sampleState(s,feeds);
  let left=s.done||s.paused?0:Math.min(.25,Math.max(0,wall));
  do{
    const d=s.rate>5?closestTraffic(s,track,state.ice):Infinity;
    const {rate,reason}=limitRate(s,d);
    s.appliedRate=rate;s.rateReason=reason;
    const seconds=Math.min(20,left*rate);
    state=advance(s,track,feeds,seconds,isLand);
    left-=seconds/rate;
  }while(left>1e-8&&!s.paused&&!s.done);
  return state;
}
