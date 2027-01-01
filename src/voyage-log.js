import {copyRadio,restoreRadio} from './radio.js';
import {civilianOnly,civilianNotice,navalHull,foreign,excluded} from './passage-rules.js';
import {domesticHull,domesticNote} from './coastal-fleet.js';
import {screenRestoredTraffic} from './merchant-port.js';
import {soloSyowa} from './syowa.js';
import {resetDocking} from './docking-drive.js';

// One simulation only. No browser storage, file export, refetch or AIS reseeding.
// Preserve identity of the graph and current sampler (the western sampler closes
// over sim). Route geometry is replaced as a unit on a tide change, never edited.
function copyState(source){
  const cache=new Map();
  function share(value){if(value&&typeof value==='object')cache.set(value,value);}
  const west=source.west;
  for(const v of [source.ships,source.coast,source.feed,source.own.spec,
    west?.callBase,west?.main,west?.westPath,west?.route,west?.geography,west?.path])share(v);
  for(const t of source.traffic){
    for(const v of [t.spec,t.line,t.etajima,t.track?.path,t.voyage?.net,t.voyage?.edges,t.voyage?.path])share(v);
  }
  // Trail vertices are append-only. The array can be pruned by recordTrack.
  if(source.trail)cache.set(source.trail,source.trail.slice());
  function copy(v){
    if(v===null||typeof v!=='object')return v;
    if(cache.has(v))return cache.get(v);
    if(v instanceof Map||v instanceof Set||v instanceof Date||ArrayBuffer.isView(v))return structuredClone(v);
    const out=Array.isArray(v)?[]:{};
    cache.set(v,out);
    for(const key of Object.keys(v))out[key]=copy(v[key]);
    return out;
  }
  const {forecast,raftX,raftZ,nearRafts,...state}=source;
  return copy(state);
}

export function snapshot(sim,controls={},now=performance.now()){
  const state=copyState(sim);
  if(state.signal)state.signal.start-=now;
  // Propagation timers use real time. Do not include time spent reviewing.
  for(const ship of state.traffic){
    if(ship.hornArrivalMs!=null)ship.hornArrivalMs-=now;
    if(ship.whistleDue!=null)ship.whistleDue-=now;
  }
  return {state,controls:{...controls},radio:copyRadio(sim),time:sim.time};
}
// A log belongs to one voyage. Reject a stale or incompatible page before
// touching the live vessel, her controls, the feed, or the radio.
export function resumeRestriction(sim,entry,en=false){
  const saved=entry.state;
  // copyState shares registered vessel specs. An appearance label alone
  // must never authorize a different ship or a mismatched chart checkpoint.
  const polar=!!sim.ships?.icebreaker&&saved.own.spec===sim.ships.icebreaker;
  if([saved,sim].some(state=>(state.mode==='syowa')!==polar||
      !!state.syowa!==polar||[state.own.chartKey,state.west?.route?.chart?.key].some(key=>key&&((key==='syowa')!==polar))))
    return excluded('syowa','',en);
  if(domesticHull(saved.own.spec)&&[saved,sim].some(state=>
    [state.mode,state.own.chartKey,state.west?.route?.chart?.key].some(id=>foreign(id)||id==='world')))
    return domesticNote(en);
  if(!navalHull(saved.own.spec))return '';
  for(const state of [saved,sim]){
    const mode=[state.mode,state.own?.chartKey,state.west?.route?.chart?.key].find(k=>k==='world'||civilianOnly(k));
    if(mode==='world')return en?'Civilian vessels only in world sailing':'世界航行では民間船のみ選択できます';
    if(mode)return civilianNotice(mode,en);
  }
  return '';
}
export function restore(sim,entry,now=performance.now()){
  const reason=resumeRestriction(sim,entry);
  if(reason)throw new RangeError(reason);
  const value=copyState(entry.state);
  // A saved pointer or key press must not keep steering after a resume.
  if(value.own.docking)resetDocking(value.own);
  if(value.own.spec.coastal499&&value.berthing){
    const h=value.berthing;
    h.x=h.y=h.twist=0;
    if(h.assisted){
      value.own.throttle=0;h.assisted=false;h.braking=true;
    }
  }
  if(!soloSyowa(value))screenRestoredTraffic(value);
  if(value.signal)value.signal.start+=now;
  for(const ship of value.traffic){
    if(ship.hornArrivalMs!=null)ship.hornArrivalMs+=now;
    if(ship.whistleDue!=null)ship.whistleDue+=now;
  }
  for(const key of Object.keys(sim))if(!Object.hasOwn(value,key))delete sim[key];
  Object.assign(sim,value);
  restoreRadio(sim,entry.radio);
  return entry.controls;
}

export function voyageLog(controls=()=>({})){
  const pages=[];
  let next=0;
  function save(sim){
    if(sim.ended||sim.atPark||sim.time+1e-5<next)return;
    const page=snapshot(sim,controls());
    // No subsequent fraction of the drawing frame belongs to this physics tick.
    page.state.frameRemainder=0;
    pages.push(page);
    if(pages.length>31)pages.shift();
    next=60*(Math.floor((sim.time+1e-5)/60)+1);
  }
  return {
    pages,save,
    get due(){return next-1e-5;},
    clear(){pages.length=0;next=0;},
    tenBack(time){
      const desired=Math.max(0,time-600);
      return pages.reduce((best,p,i)=>Math.abs(p.time-desired)<Math.abs(pages[best].time-desired)?i:best,0);
    },
    resume(sim,index){
      const page=pages[index];
      if(!page||page.state.ended)throw new RangeError('No valid voyage checkpoint');
      const control=restore(sim,page);
      pages.length=index+1;
      next=(Math.round(page.time/60)+1)*60;
      return control;
    }
  };
}
