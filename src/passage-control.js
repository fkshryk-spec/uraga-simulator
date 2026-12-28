import {setCruise} from './dynamics.js';

// SCA Navigation System, northbound convoy starts at 04:00 local time.
// The exercise omits pilot bookings and cut-off formalities. Istanbul has
// variable VTS direction windows. The exercise alternation below is fictional.
const cairo=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
export function waitSeconds(gate,ms){
  if(gate==='suez'){
    const [h,m,s]=cairo.format(ms).split(':').map(Number);
    return (86400+4*3600-(3600*h+60*m+s))%86400;
  }
  const phase=(Math.floor(ms/1000)+3*3600)%43200;
  return phase<21600?0:43200-phase;
}
export function monitorPassage(sim){
  const {ocean:o,west:v,own}=sim;
  if(o.wait)return;
  for(const gate of ['suez','bosporus']){
    if(o[gate])continue;
    const i=v.route.chart.zones[gate][0],a=v.path[i];
    if(Math.abs(v.nav.i-i)>1||Math.hypot(a.x-own.x,a.z-own.z)>1800)continue;
    o[gate]='waiting';
    const delay=waitSeconds(gate,sim.epoch+sim.time*1000);
    o.wait={gate,until:sim.time+delay,moving:own.throttle>0};
    o.fast=false;
    setCruise(own,0);
    if(!delay)releasePassage(sim);
    return;
  }
}
export function releasePassage(sim){
  const o=sim.ocean,w=o?.wait;
  if(!w)return false;
  // Waiting holds the local scene. Skipping advances the astronomical clock
  // and re-evaluates the current, never teleports the vessel down the route.
  sim.time=Math.max(sim.time,w.until);
  sim.refreshAt=0;
  o[w.gate]='open';
  o.wait=null;
  if(w.moving){
    const s=sim.own.spec;
    const knots=w.gate==='suez'?(s.model==='tanker'&&s.draft>44*.3048?7.5:8.6):10;
    setCruise(sim.own,knots);
  }
  return true;
}
export function waitText(sim,tr){
  const {gate,until}=sim.ocean.wait;
  const t=Math.max(0,Math.ceil(until-sim.time));
  const clock=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(q=>String(q).padStart(2,'0')).join(':');
  return [gate==='suez'?tr('スエズ北航船団・現地 04:00 発','Suez convoy · 04:00 local'):
    tr('ボスポラス・北航待機（模擬管制）','Bosphorus · simulated one-way hold'),tr('待機時間 ','Holding ')+clock];
}

