import {project} from './coordinates.js';
import {workFrames} from './work-models.js';
import {KNOT} from './dynamics.js';

// Fictional sites in the local Chiba chart. All west/east and north/south
// offsets are from one fixed quay datum, not the player's changing position.
const datum=project(140.095306,35.594096);
const centre=(x,z)=>({x:datum.x+x,z:datum.z+z});
export const worksSites=[centre(-198,165),centre(214,167),centre(-510,137)];
const sites=[
  [['cutterDredger',-38,-6],['grabDredger',27,10],['spoilBarge',8,-8]],
  [['bucketDredger',-30,3],['spoilBarge',-14,3],['backhoeDredger',25,6]],
  [['sheerCrane',-37,0],['pileBarge',0,0],['workPontoon',34,-39],['grabCoaster',34,20]]
];
function contact(key,i,p){
  const [length,beam,,ja,en]=workFrames[key],guard=key==='worksGuard';
  const active=!guard&&!['spoilBarge','workPontoon','grabCoaster'].includes(key);
  // No progress indication implies a real operation. No live AIS flags,
  // MMSI, voyage assignment or real radio contact is created.
  return {id:'works-'+i+'-'+key,name:ja,nameEn:en,exercise:true,workSite:i+1,
    spec:{model:'utility',appearance:key,length,beam,workKey:key},active:true,
    navStatus:active?3:guard?0:5,restricted:active,heading:0,baseHeading:0,
    speed:0,normal:0,dx:0,dz:0,checkIn:0,zone:{id:null,limit:false,distance:0},...p};
}
const radius=101,straight=926,turn=Math.PI*radius,run=2*(straight+turn);
const centreline=centre(-118,512);
// Continuous stadium track in the exercise basin. Never move a reported
// vessel or extrapolate this motion from a type-33 report.
export function moveHopper(t,dt){
  const s=t.workDistance=(t.workDistance+dt*t.speed)%run;
  const dir=s>=straight+turn?-1:1;
  const a=s%(straight+turn);
  const angle=Math.max(0,a-straight)/radius;
  t.x=centreline.x+dir*(Math.min(a,straight)-straight/2+radius*Math.sin(angle));
  t.z=centreline.z-dir*radius*Math.cos(angle);
  t.heading=t.baseHeading=(Math.PI-dir*Math.PI/2+angle)%(2*Math.PI);
  t.dx=Math.sin(t.heading)*t.speed;
  t.dz=-Math.cos(t.heading)*t.speed;
}
// A straight-line CPA on a return bend can erroneously extend across a
// guard boat. For stopped contacts recheck the actual rounded track before
// accepting that prediction. Include one sample of travel in the margin.
export function hopperCloses(t,other){
  const probe={workDistance:t.workDistance,speed:t.speed};
  const lengths=t.spec.length+other.spec.length;
  const keepClear=.5*lengths+Math.min(110,24+.21*lengths)+5*t.speed;
  for(let sec=0;sec<=600;sec+=5){
    moveHopper(probe,sec?5:0);
    if(Math.hypot(probe.x-other.x,probe.z-other.z)<=keepClear)return true;
  }
  return false;
}
export function constructionTraffic(sim){
  if(sim.mode!=='chiba'||!sim.west?.route.chibaQuay)return [];
  const boats=[];
  for(const [i,p] of worksSites.entries()){
    for(const [key,x,z] of sites[i])boats.push(contact(key,i,{x:p.x+x,z:p.z+z}));
    boats.push(contact('worksGuard',i,{x:p.x+21,z:p.z+89,heading:Math.PI/2,baseHeading:Math.PI/2}));
  }
  const t=contact('trailingDredger',3,{workDistance:486,speed:2.5*KNOT,normal:2.5});
  moveHopper(t,0);boats.push(t);
  return boats;
}
export function constructionInfo(sim,tr){
  const b=sim.own;
  // Distance from the vessel's projected envelope to a marked work area.
  const c=Math.abs(Math.cos(b.heading)),s=Math.abs(Math.sin(b.heading));
  const {length,beam}=b.spec;
  const dx=66+(s*length+c*beam)/2,dz=70+(c*length+s*beam)/2;
  const gap=Math.min(...worksSites.map(p=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-dx),Math.max(0,Math.abs(p.z-b.z)-dz))));
  return {
    status:tr('千葉港 · 港湾工事（模擬）','Chiba · Simulated works'),
    distance:tr('工事区域まで約 ','Work zone ~')+Math.round(gap)+' m',
    cue:gap===0?tr('工事区域に進入 · 黄標の外へ','Inside work zone · Stay outside yellow marks'):
      tr('黄標内は航行禁止（模擬）· 移動中の浚渫船に注意','Keep out of marked areas · Watch for the moving dredger'),
    warn:gap<90
  };
}
