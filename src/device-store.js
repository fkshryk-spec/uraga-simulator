// Device-only preferences. Never transfer a live connection, sharing consent,
// broker information, traffic, chart data or another application's storage.
import {validAlias} from './ghost-alias.js';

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
  'uraga.graphics.quality':enums(['auto','high','light']),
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
  const settings=Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]));
  check(settings);
  return JSON.stringify({format:'uraga-preferences',version:1,settings},null,2);
}
export function applySettings(raw,storage=globalThis.localStorage){
  if(typeof raw!=='string'||raw.length>200000)throw Error('Invalid size');
  const payload=JSON.parse(raw);
  if(payload?.format!=='uraga-preferences'||payload.version!==1)throw Error('Invalid preferences');
  check(payload.settings);
  const before=keys.map(k=>storage.getItem(k));
  const put=(k,v)=>v===null?storage.removeItem(k):storage.setItem(k,v);
  let n=0;
  try{
    for(const k of keys){put(k,payload.settings[k]);n++;}
  }catch(err){
    // Web Storage operations are atomic per key, not across the whole file.
    while(n>0){--n;try{put(keys[n],before[n]);}catch{}}
    throw err;
  }
}
