import {riverCheck} from './black-rivers.js';
import {polarPilot} from './syowa.js';
import {KNOT} from './dynamics.js';
import {project,unproject} from './coordinates.js';
import {courseOf} from './guide-path.js';
import {hazardNear} from './cuba-coast.js';
import {availableSpace} from './limits.js';
import {gridDepth} from './depth.js';

const nm=1852;
// Measured from the bridge at 1600 × 920 in fair weather, not a charted range.
export const sighting={tsushima:15,sado:14,oshima:10,miyake:17,mikura:17,chichi:17,haha:17,iwo:17,minami:9};
const degrees=180/Math.PI;
const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
const seaIndex=new WeakMap();
const cell=35000;
const key=(x,z)=>Math.floor(x/cell)*2000+Math.floor(z/cell);
// Search exact coastline segments, never a bounding box or a port centre.
function shoreIndex(geo){
  if(seaIndex.has(geo))return seaIndex.get(geo);
  const bins=new Map();
  for(const ring of geo.polygons){
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring){
      const dx=u-x,dz=v-z,l=dx*dx+dz*dz||1;
      const edge={x,z,dx,dz,l};
      for(let i=Math.floor(Math.min(x,u)/cell);i<=Math.floor(Math.max(x,u)/cell);i++)
        for(let j=Math.floor(Math.min(z,v)/cell);j<=Math.floor(Math.max(z,v)/cell);j++){
          const k=i*2000+j;
          if(!bins.has(k))bins.set(k,[]);
          bins.get(k).push(edge);
        }
      x=u;z=v;
    }
  }
  seaIndex.set(geo,bins);return bins;
}
export function nearestShore(geo,p,hit=null){
  const bins=shoreIndex(geo),k=key(p.x,p.z);
  let best=Infinity;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    const edges=bins.get(k+i*2000+j);
    if(!edges)continue;
    for(const e of edges){
      const x=p.x-e.x,z=p.z-e.z,t=Math.max(0,Math.min(1,(x*e.dx+z*e.dz)/e.l));
      const d=(x-t*e.dx)**2+(z-t*e.dz)**2;
      if(d<best){best=d;if(hit){hit.x=e.x+t*e.dx;hit.z=e.z+t*e.dz;}}
    }
  }
  return Math.sqrt(best);
}
export function prepareOffshore(mode,path,part,chart){
  if(!part||mode==='izuRun'&&part>=301||mode==='sadoRun'&&part>=401)return 0;
  if(mode==='ikiTsushima'||mode==='syowa'||mode==='ryukyu')return chart.starts[part]??0;
  if(mode==='redSea')return chart.zones[part===1?'suez':'dardanelles'][0];
  const starts={blackFree:[4,12],sadoRun:[0,2],tsushimaRun:[4,5],izuRun:[0,7],ogasawara:[7,9],iwoto:[2,3]};
  if(starts[mode])return starts[mode][part-1];
  if(mode==='aden'&&part!==2)return 0;
  const q=path.at(-1),p=path.at(-2);
  const a=part===2?Math.max(.1,1-22*nm/dist(p,q)):.5;
  path.splice(-1,0,{x:p.x+(q.x-p.x)*a,z:p.z+(q.z-p.z)*a});
  return path.length-2;
}
export function initOffshore(sim,part){
  sim.ocean={part,fast:false,pilot:false,scan:0,target:0,shore:Infinity};
}
// The general offshore pilot looks 430 m ahead. Release it before the
// tight harbour turns, leaving the helm and engine to the player.
function manualApproach(sim){
  if(sim.west.route.sado)return sim.west.route.sado.quay||sim.west.route.sado.short||Math.min(dist(sim.own,sim.west.path[0]),dist(sim.own,sim.west.path.at(-1)))<1500;
  if(sim.west.route.sado&&manualApproach(sim))return tr(sim.west.route.name+'・港内手動（推定）',sim.west.route.en+' · manual harbour (est.)');
  if(sim.west.route.izu?.beach)return tr('新島・模擬着浜（推定）','Niijima · simulated beach');
  if(sim.west.route.izu)return true;
  if(sim.mode==='ryukyu')return dist(sim.own,sim.west.path.at(-1))<1800||dist(sim.own,sim.west.path[0])<1800;
  if(sim.mode==='ikiTsushima'&&sim.west.route.chart.viaAshibe)
    return dist(sim.own,sim.west.path.at(-1))<1550||sim.west.toIzuhara&&dist(sim.own,sim.west.path[0])<1550;
  return sim.mode==='ikiTsushima'&&dist(sim.own,sim.west.path.at(-1))<550;
}
const takeHelm=['入港・航路追従を解除。手動で減速・操船してください','Port approach · pilot off. Slow down and steer manually'];
export function setPilot(sim,on){
  if(!sim.ocean)return;
  if(sim.syowa)return polarPilot(sim,on);
  if(on&&manualApproach(sim))return reduce(sim,takeHelm);
  sim.ocean.pilot=on;
  if(!on){
    sim.ocean.fast=false;
    if(sim.own.steady?.ocean){sim.own.steady=null;sim.own.rudder=0;}
  }else steer(sim);
}
function steer(sim){
  const {own:b,west:{nav,path}}=sim;
  if(!nav)return;
  const a=path[nav.i-1],q=path[nav.i],dx=q.x-a.x,dz=q.z-a.z,len=Math.hypot(dx,dz);
  const t=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(len*len)+Math.max(430,b.speed*100)/len));
  const aim={x:a.x+dx*t,z:a.z+dz*t};
  // Cuba uses a constant chart scale for geography, but plots vessel travel
  // on the local WGS84 scale. Use true bearing for the same physical course.
  const target=sim.mode==='cubaLoop'||sim.mode==='ryukyu'?courseOf(b,aim):(Math.atan2(aim.x-b.x,b.z-aim.z)*degrees+360)%360;
  b.steady={target,holding:false,ocean:true};
}
function check(sim){
  const {ocean:o,west,own:b}=sim;
  const hit={};o.shore=nearestShore(west.geography,b,hit);
  // Daylight bridge sighting thresholds for this scene. Visibility affects
  // the cue, never the minimum safety guard in darkness or poor weather.
  o.island=west.geography.elevation?.grids?.find(g=>{
    if(!g.island||!Number.isFinite(hit.x))return false;
    const {lon,lat}=unproject(hit);
    return lon>=g.lon[0]-.002&&lon<=g.lon.at(-1)+.002&&lat<=g.lat[0]+.002&&lat>=g.lat.at(-1)-.002;
  })?.island;
  o.range=(sighting[o.island]??10)*nm;
  if(o.wait)return ['管制待機中','Traffic hold'];
  if(sim.anchor||b.speed<KNOT||b.throttle<0||!o.pilot||!b.steady?.ocean)return ['航路追従を解除','Pilot disengaged'];
  if(sim.shallowWarning)return ['浅瀬に接近','Shoal ahead'];
  if(sim.traffic.some(t=>t.active&&dist(t,b)<3*nm))return ['他船に接近','Traffic nearby'];
  if(o.shore<=o.range)return sim.feed?.weather?.visibility<o.shore?['陸岸に接近・視程注意','Land near · low visibility']:['陸が見えた','Land ahead'];
  const chart=west.route.chart,local=west.geography.toLocal??project;
  if(chart.ports?.some(q=>!q.offshoreStart&&dist(local(q.lon,q.lat),b)<5*nm))return ['港に接近','Port ahead'];
  if(sim.mode==='cubaLoop'){
    if(hazardNear(chart,b,2*nm))return ['浅瀬・サンゴ礁に接近','Shoal or reef ahead'];
    if(availableSpace(b,west.geography.bounds)<2*nm)return ['航行エリア端に接近','Chart edge near'];
  }
  const nearFinish=(!west.loop||west.started)&&dist(b,west.path.at(-1))<nm;
  if(west.nav.off>nm||nearFinish)return ['参考線または終点を確認','Check route or destination'];
  for(const d of [0,500,1000,1500,2000]){
    const z=gridDepth(unproject({x:b.x+d*Math.sin(b.heading),z:b.z-d*Math.cos(b.heading)}));
    if(z!=null&&z<b.spec.draft+1)return ['浅瀬に接近','Shoal ahead'];
  }
  return null;
}
function reduce(sim,message){
  sim.ocean.note=message;sim.ocean.until=sim.time+25;
  setPilot(sim,false);
  return false;
}
export function engageFast(sim,rate=1000){
  if(!sim.ocean||![1000,2000].includes(rate))return false;
  setPilot(sim,true);
  if(!sim.ocean.pilot)return false;
  if(sim.syowa){
    if(sim.syowa.warning)return false;
    Object.assign(sim.ocean,{fast:true,rate,note:null});
    return true;
  }
  const msg=check(sim);
  if(msg)return reduce(sim,msg[0]==='陸が見えた'?['沿岸のため'+rate+'倍は使えません','Offshore only']:msg);
  Object.assign(sim.ocean,{fast:true,rate,scan:sim.time,note:null});
  return true;
}
export function riverGate(sim,x,z){
  const p=unproject(sim.own),reason=riverCheck(sim.own,p,false,sim.draft);
  if(!reason)return;
  sim.ocean.note=[reason,riverCheck(sim.own,p,true,sim.draft)];
  sim.ocean.until=sim.time+15;
  setPilot(sim,false);
  sim.own.x=x;sim.own.z=z;sim.own.speed=0;sim.own.throttle=0;
}
export function oceanStep(sim){
  const o=sim.ocean;
  if(!o.pilot)return;
  if(manualApproach(sim))return reduce(sim,takeHelm);
  if(o.fast&&(sim.anchor||sim.own.throttle<0||sim.shallowWarning||!sim.own.steady?.ocean||sim.time>=o.scan)){
    const msg=check(sim);if(msg)return reduce(sim,msg);
    o.scan=sim.time+2;
  }
  if(!sim.own.steady?.ocean){setPilot(sim,false);return;}
  if(sim.time>=o.target){steer(sim);o.target=sim.time+1;}
}
export function offshoreZone(sim){
  const o=sim.ocean,v=sim.west;
  if(sim.mode!=='redSea')return sim.mode;
  const zone=Object.entries(v.route.chart.zones).find(([,r])=>v.nav.i>r[0]&&v.nav.i<=r[1])?.[0];
  o.zone=zone;
  v.limitSOG=zone==='dardanelles'||zone==='bosporus';
  v.speedLimit=v.limitSOG?10:zone==='suez'?(sim.own.spec.model==='tanker'&&sim.own.spec.draft>44*.3048?14:16)/1.852:null;
  sim.zone.limit=!!v.speedLimit;
  return zone;
}
export const groupTimes=[[60,330,510,660,780],[900,1260,60,330,420]];
export function groupDeparture(part,knots){
  return groupTimes[part===1?1:0][(knots-10)/2]??groupTimes[0][1];
}
export function seedPassage(sim){
  if(sim.mode!=='aden')return;
  const {part}=sim.ocean;
  const knots=sim.ocean.groupKnots??12;
  const minutes=groupDeparture(part,knots);
  sim.ocean.group=knots+' kt · '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+' UTC';
  if(part>=17)return; // Do not spawn a parallel formation inside a port.
  const b=sim.own,h=b.heading;
  sim.traffic=[-1,1].map((side,i)=>({id:'exercise-'+i,name:'Group '+(i+1),spec:sim.ships.container,
    x:b.x+side*550*Math.cos(h)+(3000+i*1600)*Math.sin(h),z:b.z+side*550*Math.sin(h)-(3000+i*1600)*Math.cos(h),heading:h,baseHeading:h,
    zone:{limit:false},normal:knots,speed:knots*KNOT,dx:Math.sin(h)*knots*KNOT,dz:-Math.cos(h)*knots*KNOT,active:true,checkIn:0}));
}
export function offshoreInfo(sim,tr){
  const o=sim.ocean;
  if(o.note&&sim.time<o.until)return tr(...o.note)+' · 1×';
  if(o.fast)return tr('外洋・航路追従中','Ocean pilot')+' · '+o.rate+'×';
  if(o.group){
    if(o.part>=17&&unproject(sim.own).lon<45)return tr('IRTC合流・集合 ','IRTC rendezvous ')+o.group;
    if(sim.time<30)return tr('MSCHOA 登録・模擬通報 ','MSCHOA simulated report ')+o.group;
    const {lon}=unproject(sim.own);
    if(lon>=47&&lon<=49)return tr('IRTC 中部・模擬位置通報 ','IRTC · simulated position report ')+lon.toFixed(2)+'°E';
    return tr('船団集合 ','Group transit ')+o.group;
  }
  if(o.zone==='suez')return tr('北航船団・大苦湖で待機可','Northbound convoy · hold at Great Bitter Lake');
  if(o.zone==='bosporus')return tr('北航・一方通航演習','Northbound · one-way exercise');
  if(sim.west.route.izu)return tr(sim.west.route.name+'・手動接岸（推定）',sim.west.route.en+' · manual berthing (est.)');
  if(o.pilot)return tr('参考線に追従中','Following exercise track');
  return '';
}
