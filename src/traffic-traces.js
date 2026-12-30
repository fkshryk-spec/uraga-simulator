import {project} from './coordinates.js';
import {withinDeadline} from './ais.js';
import {hubAt,trackBudget} from './morning.js';
import {KNOT} from './dynamics.js';

const hour=3600000;

export function speedLabel(ship,en){
  const speed=ship.observed?ship.reportedSog:ship.speed*(ship.giveWayFactor??1)/KNOT;
  const source=ship.observed?'AIS':en?'Sim':'模擬';
  return source+' '+(Number.isFinite(speed)?speed.toFixed(1)+' kt':'—');
}

// Use the timestamp of the original report, not the accelerated clock. Do
// not splice a game position onto an observed track or bridge data gaps.
export function observedTrace(track,{id,seen}){
  const p=track?.properties,g=track?.geometry;
  if(g?.type!=='LineString'||Number(p?.mmsi)!==Number(id)||!Array.isArray(p.times)||
    !Array.isArray(g.coordinates)||g.coordinates.length!==p.times.length)return [];
  let previous=null;
  const points=[],breaks=new Set(Array.isArray(p.breaks)?p.breaks:[]);
  for(const [i,xy] of g.coordinates.entries()){
    const time=Date.parse(p.times[i]);
    if(!Number.isFinite(time)||time>seen||time<seen-hour||!hubAt(track,i)||
        !Array.isArray(xy)||!Number.isFinite(xy[0])||!Number.isFinite(xy[1])||
        Math.abs(xy[0])>180||Math.abs(xy[1])>90){
      previous=null;
      continue;
    }
    const pt={...project(...xy),time};
    const dt=previous?(time-previous.time)/1000:0;
    pt.start=breaks.has(i)||dt<=0||dt>300||Math.hypot(pt.x-previous.x,pt.z-previous.z)>100+dt*55;
    points.push(pt);
    previous=pt;
  }
  return points;
}

// Demand-driven by the visible set. No timers, per-frame retries, storage
// or competing rate limits with the historical departure selector.
export function createTrackLoader(now,requests){
  const cache=new Map();
  let pending=0,after=0;
  return function requestTrace(ship){
    const {id,seen}=ship;
    if(ship.spec?.coastKey||!ship.observed||!/^[1-9][0-9]{8}$/.test(String(id))||!Number.isFinite(seen))return null;
    const key=id+':'+seen;
    if(cache.has(key))return cache.get(key);
    const stamp=now();
    while(requests.length&&requests[0]<=stamp-61000)requests.shift();
    if(pending>=2||stamp<after||requests.length>=trackBudget-2)return null;
    const state={status:'loading',points:[]};
    cache.set(key,state);
    requests.push(stamp);
    pending++;
    const params=new URLSearchParams({from:new Date(seen-hour).toISOString(),
      to:new Date(seen+1000).toISOString(),interval:'30'});
    withinDeadline(7000,async signal=>{
      const res=await fetch('https://ais.openwaters.io/v1/vessels/'+id+'/track?'+params,{
        signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(res.status===429)after=now()+61000;
      if(!res.ok)throw Error('Track HTTP '+res.status);
      return observedTrace(await res.json(),ship);
    }).then(points=>{
      state.points=points;
      state.status=points.some(point=>!point.start)?'ready':'empty';
    }).catch(()=>{state.status='failed';}).finally(()=>{pending--;});
    return state;
  };
}

// This buffer lives outside voyage checkpoints. Always sample synthetic
// vessels, including offscreen ones, independently of the label toggle.
const buffers=new WeakMap();
export function sampleSynthetic(ship,seconds){
  if(ship.observed)return;
  let points=buffers.get(ship);
  if(!points)buffers.set(ship,points=[]);
  const time=seconds*1000;
  while(points.length&&points.at(-1).time>time)points.pop();
  const last=points.at(-1);
  if(last&&time-last.time<5000)return;
  while(points.length&&points[0].time<time-hour)points.shift();
  points.push({time,x:ship.x,z:ship.z,start:!last||time-last.time>60000});
}
export function traceFor(ship,seconds,minutes,requestTrace){
  const state=ship.observed?requestTrace?.(ship):null;
  const points=ship.observed?state?.points:buffers.get(ship);
  const from=(ship.observed?ship.seen:seconds*1000)-minutes*60000;
  return {points:points??[],from,status:ship.observed?(state?.status??'waiting'):'synthetic'};
}
