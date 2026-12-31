// Device-only preferences. Never transfer a live connection, sharing consent,
// broker information, traffic, chart data or another application's storage.
import {validAlias} from './ghost-alias.js';

// A named, origin-local lock separates concurrent tabs. sessionStorage alone
// isn't enough: a duplicate tab initially inherits a copy of its opener's.
// The in-memory object is shared by the separately bundled bridge and ocean
// modules. No slot number, lock name or saved identifier goes out on the wire.
const slotKey='uraga.ship.slot', shared=Symbol.for(slotKey);
const validSlot=id=>typeof id==='string'&&/^(?:[1-9]\d{0,4}|r[0-9a-f]{24})$/.test(id);
export function uniqueSaveId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function allocateShipSlot(host){
  const state={id:'r'+uniqueSaveId()};
  let preferred;
  try{preferred=host.sessionStorage.getItem(slotKey);}catch{}
  state.ready=new Promise(resolve=>{
    function assign(id){
      state.id=id;
      try{host.sessionStorage.setItem(slotKey,id);}catch{}
      resolve(id);
    }
    function isolated(){
      // Insecure contexts and embedded browsers may lack Web Locks. Never
      // write a shared slot in that case, even when a tab is duplicated.
      let reload=false;
      try{reload=host.performance.getEntriesByType('navigation')[0]?.type==='reload';}catch{}
      if(reload&&validSlot(preferred)&&preferred.startsWith('r'))state.id=preferred;
      else try{
        const db=host.localStorage;
        for(const key of ['uraga.ghost.alias','uraga.ocean.v1']){
          const prior=db.getItem(key+'.recentSlot');
          const value=db.getItem(shipKey(key,validSlot(prior)?prior:'1'));
          if(value)db.setItem(shipKey(key,state.id),value);
        }
      }catch{}
      assign(state.id);
    }
    let next=validSlot(preferred)&&!preferred.startsWith('r')?1:2;
    function attempt(id){
      try{
        host.navigator.locks.request(slotKey+'.'+id,{ifAvailable:true},lock=>{
          if(!lock){
            if(String(next)===preferred)next++;
            attempt(String(next++));
            return;
          }
          assign(id);
          // A browsing context releases all Web Locks when destroyed.
          return new Promise(()=>{});
        }).catch(isolated);
      }catch{isolated();}
    }
    attempt(validSlot(preferred)&&!preferred.startsWith('r')?preferred:'1');
  });
  return state;
}
const profile=typeof window==='undefined'?{id:'1',ready:Promise.resolve('1')}:
  (window[shared]??=allocateShipSlot(window));
export const shipSlotReady=profile.ready;
export function shipSlot(){return profile.id;}
export function shipKey(key,id=shipSlot()){
  return id==='1'?key:key+'.slot-'+id;
}
export function saveShipValue(key,value,storage=globalThis.localStorage){
  const slot=shipSlot(),k=shipKey(key,slot);
  if(value==null)storage.removeItem(k);else storage.setItem(k,value);
  if(slot.startsWith('r'))try{storage.setItem(key+'.recentSlot',slot);}catch{}
}

const preferenceKey=k=>k==='uraga.ghost.alias'?shipKey(k):k;

const statusKey='uraga.persistence';
let latest='';
function remember(status){
  latest=status;
  try{sessionStorage.setItem(statusKey,status);}catch{}
  return status;
}
// Called directly by an explicit save action. A refusal must never fail the save.
export async function requestPersistence(manager){
  try{
    const storage=manager??globalThis.navigator?.storage;
    if(typeof storage?.persist!=='function')return remember('unsupported');
    return remember(await storage.persist()?'persistent':'denied');
  }catch{return remember('error');}
}
export async function persistenceStatus(manager){
  try{
    const storage=manager??globalThis.navigator?.storage;
    if(typeof storage?.persist!=='function')return 'unsupported';
    if(typeof storage.persisted!=='function')return latest||'unknown';
    if(await storage.persisted())return 'persistent';
    let result=latest;
    try{result||=sessionStorage.getItem(statusKey);}catch{}
    return result==='denied'||result==='error'?result:'normal';
  }catch{return 'error';}
}

const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const enums=values=>v=>values.includes(v);
const toggle=enums(['off','on']);
function validDeparture(raw){
  const d=JSON.parse(raw);
  const ids=xs=>Array.isArray(xs)&&xs.length<=2048&&xs.every(id=>typeof id==='string'&&/^[-.\w@\p{L}\p{M}\p{N}・]{1,128}$/u.test(id));
  return plain(d)&&Object.keys(d).every(k=>['favourites','recent','filters'].includes(k))&&
    ids(d.favourites)&&ids(d.recent)&&plain(d.filters)&&
    Object.entries(d.filters).every(([region,obj])=>['jp','foreign','all'].includes(region)&&plain(obj)&&
      Object.entries(obj).every(([k,v])=>['z','kind','key','band','course'].includes(k)&&typeof v==='string'&&/^[-.\w@]{0,128}$/.test(v)));
}
const fields={
  'uraga.language':enums(['ja','en']),
  'uraga.ghost.alias':v=>v!==''&&validAlias(v)===v,
  'uraga.bridge.interior':toggle,
  'uraga.graphics.quality':enums(['auto','high','medium','light']),
  'uraga.reading.auto':toggle,
  'uraga.distance.v1':enums(['auto','nm','yd','m']),
  'uraga.harbour.labels':toggle,
  'uraga.vhf.receive':toggle,
  'uraga.vhf.captions':toggle,
  'uraga.pilot.advice':enums(['minimal','normal','none']),
  'uraga.departure.v1':validDeparture
};
const keys=Object.keys(fields);
function check(settings){
  if(!plain(settings)||Object.keys(settings).length!==keys.length||
    !keys.every(k=>Object.hasOwn(settings,k)&&(settings[k]===null||typeof settings[k]==='string'&&fields[k](settings[k]))))
    throw Error('Invalid preferences');
}
export function settingsFile(storage=globalThis.localStorage){
  // An absent preference means "use the default" on the destination as well.
  const settings=Object.fromEntries(keys.map(k=>[k,storage.getItem(preferenceKey(k))]));
  check(settings);
  return JSON.stringify({format:'uraga-preferences',version:1,settings},null,2);
}
export function applySettings(raw,storage=globalThis.localStorage){
  if(typeof raw!=='string'||raw.length>200000)throw Error('Invalid size');
  const payload=JSON.parse(raw);
  if(payload?.format!=='uraga-preferences'||payload.version!==1)throw Error('Invalid preferences');
  check(payload.settings);
  const before=keys.map(k=>storage.getItem(preferenceKey(k)));
  const put=(k,v)=>k==='uraga.ghost.alias'?saveShipValue(k,v,storage):v===null?storage.removeItem(k):storage.setItem(k,v);
  let n=0;
  try{
    for(const k of keys){put(k,payload.settings[k]);n++;}
  }catch(err){
    // Web Storage operations are atomic per key, not across the whole file.
    while(n>0){--n;try{put(keys[n],before[n]);}catch{}}
    throw err;
  }
}
