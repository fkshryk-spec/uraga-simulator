// Playback limits, deliberately independent of real navigation speed limits.
// A frame may span hundreds of simulated seconds. Re-scan during the frame
// and discard its unused high-speed budget immediately on an approach.
import {regions} from './world.js';
import {unproject} from './coordinates.js';
import {gridDepth} from './depth.js';
import {availableSpace} from './limits.js';
import {hazardNear} from './cuba-coast.js';
import {advanceFrame} from './simulation.js';
import {engageFast} from './passage-ocean.js';

export const rateCeiling=s=>s?.ocean||s?.west&&regions[s.mode]&&!regions[s.mode].domestic?2000:20;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cap=d=>d<130?1:d<480?5:d<1450?20:d<3700?200:2000;
const coastCache=new WeakMap();
function shoreDistance(coast,p){
  const last=coastCache.get(coast),travel=last&&dist(p,last);
  // Distance to the nearest segment can decrease by at most vessel travel.
  if(last&&travel<Math.max(5,last.range*.05))return last.range-travel;
  let range=4800;
  for(const e of coast.nearbyEdges(p,range)){
    const dx=e.u-e.x,dz=e.v-e.z,x=p.x-e.x,z=p.z-e.z;
    const k=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    range=Math.min(range,Math.hypot(x-k*dx,z-k*dz));
  }
  coastCache.set(coast,{x:p.x,z:p.z,range});
  return range;
}
// Additional guard for the *player's clock*. Trials and regressions can
// still run deterministic 60 Hz physics with advanceFrame directly.
export function rateGuard(s,request,readDepth=gridDepth){
  if(request<=1)return {rate:request,note:null};
  const b=s.own,{coast,west,syowa}=s,chart=west?.route.chart;
  const radius=Math.hypot(b.spec.length,b.spec.beam)/2;
  let rate=request,note=null;
  function lower(to,ja,en){
    if(to<rate){rate=to;note=[ja,en];}
  }
  lower(rateCeiling(s),'国内狭水域','Domestic waters');
  if(west?.lock||s.crossing?.reason||syowa?.warning||s.ocean?.wait)lower(1,'航行待機・注意','Hold or caution');
  if(s.anchor||s.mooring||b.docking||b.pivot||syowa?.manualRam)lower(5,'離接岸・手動操作','Close manoeuvres');
  if(s.shallowWarning||s.contactAlert)lower(1,s.shallowWarning?'浅瀬注意':'他船接近',s.shallowWarning?'Shoal':'Traffic');
  for(const t of s.traffic){
    if(!t.active)continue;
    const gap=dist(t,b)-radius-(t.spec?.length??0)/2;
    lower(cap(gap*.65),'他船接近','Traffic');
  }
  // Peer samples are refreshed once per rendered frame. Recompute the
  // gap from the moving hull at each substep, ignoring transparent peers.
  for(const g of s.ghosts??[]){
    if(!g.solid)continue;
    const d=Number.isFinite(g.x+g.z)?dist(g,b):g.d;
    lower(cap((d-radius-g.length/2)*.65),'実体化船接近','Solid ghost');
  }
  // The historical Fremantle call can last days. Allow skipping idle time
  // only during a stationary scripted layover; departure is scanned again.
  if(rate===1||syowa?.portUntil>s.time&&s.ocean.pilot&&b.speed===0)return {rate,note};
  if(syowa?.ramState)lower(20,'自動ラミング','Auto ramming');
  if(!s.ocean?.pilot&&!syowa&&(Math.abs(b.helm)>0||Math.abs(b.actualRudder)>2||Math.abs(b.yawRate)>.001||b.speed<.5))
    lower(20,'操舵中・微速','Manoeuvring');
  lower(cap(availableSpace(b,coast.bounds,coast.closed)-radius),'海域境界','Chart edge');
  lower(cap(shoreDistance(coast,b)-radius),'陸岸接近','Coast');
  if(chart?.ports)for(const q of chart.ports){
    if(!Number.isFinite(q.lon+q.lat))continue;
    lower(cap(dist(b,west.geography.toLocal(q.lon,q.lat))-radius),'港に接近','Port');
  }
  if(west&&!s.freeSailing&&(!west.loop||west.started))
    lower(cap(dist(b,west.path.at(-1))-radius),'終点接近','Destination');
  if(chart?.hazards&&hazardNear(chart,b,1852))lower(5,'浅瀬・礁','Shoal / reef');
  if(rate>1){
    const draft=(s.draft??b.spec.draft)+(s.ulcv?.squat??0);
    const direction=b.speed<0?-1:1,dx=Math.sin(b.heading)*direction,dz=-Math.cos(b.heading)*direction;
    // Unknown soundings do not stand for deep water. Only measured or
    // modelled shallow samples trigger this extra warning; coast checks stay on.
    for(const d of [0,radius,radius+100,radius+300,radius+600,radius+1100,radius+1750]){
      const h=readDepth(unproject({x:b.x+d*dx,z:b.z+d*dz}));
      if(h!=null&&h<Math.max(10,draft+1.5)){lower(d<radius+200?1:5,'浅瀬接近','Shoal');break;}
    }
  }
  return {rate,note};
}
const handFast=s=>!s.ocean||s.freeSailing&&!s.ocean.pilot;
export function chooseRate(s,requested){
  const result=rateGuard(s,requested);
  if(s.ocean&&result.rate<1000)s.ocean.fast=false;
  if(result.rate>=1000&&!handFast(s)&&!engageFast(s,result.rate)){
    s.ocean.fast=false;
    return {rate:1,note:s.ocean.note??['航路追従を確認','Check pilot']};
  }
  return result;
}
export function runAtRate(s,seconds,requested,log=null){
  if(requested<=1){advanceFrame(s,seconds,requested,log);return {rate:requested,note:null};}
  const initial=rateGuard(s,requested),rate=initial.rate;
  if(rate<1000&&s.ocean)s.ocean.fast=false;
  let remaining=seconds*rate;
  while(remaining>1e-8&&!s.ended){
    const duration=Math.min(remaining,2),manual=handFast(s);
    advanceFrame(s,duration/rate,rate,log,manual&&rate>=1000);
    if(rate>=1000&&!manual&&!s.ocean.fast)return {rate:1,note:s.ocean.note??['航路追従を確認','Check pilot']};
    const guard=rateGuard(s,rate);
    if(guard.rate<rate){if(s.ocean)s.ocean.fast=false;return guard;}
    remaining-=duration;
  }
  return initial;
}
