import * as data from '#area-data';

import {regions} from './world.js';
import {etajimaRoutes} from './etajima-water.js';
// Kure to Kanmon is one voyage across two detailed ports. The shared coast
// keeps the same rings across chart boundaries, even on long passages.
export function routePacks(route){
  if(regions[route]?.pack)return [regions[route].pack];
  if(Object.hasOwn(data.world,route))return [route];
  if(route==='kureKanmon')return ['west','kure','kanmon'];
  if(route==='kanmon'||route==='kanmonEast')return ['west','kanmon'];
  if(route==='akashiKure'||route==='hiroshima'||route==='ondoKure'||Object.hasOwn(etajimaRoutes,route))return ['west','kure'];
  return ['west'];
}

export function attachArea(collections,payload){
  if(!payload||typeof payload!=='object')throw Error('Missing area data');
  // Validate the destinations first. A retry must never append half a pack twice.
  const changes=Object.entries(payload).map(([path,value])=>{
    const target=path.split('.').reduce((obj,key)=>obj&&Object.hasOwn(obj,key)?obj[key]:null,collections);
    if(!target||!value||typeof value!=='object'||Array.isArray(value)!==Array.isArray(target))
      throw Error('Invalid area field '+path);
    return [target,value];
  });
  const undo=changes.map(([target,value])=>{
    if(Array.isArray(target)){
      const start=target.length,count=value.length;
      for(const row of value)target.push(row);
      return ()=>{target.splice(start,count);};
    }
    const keys=Object.keys(value);
    Object.assign(target,value);
    return ()=>{for(const key of keys)delete target[key];};
  });
  return ()=>undo.reverse().forEach(fn=>fn());
}

export function readPack({file,integrity}){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timer=setTimeout(()=>finish(false),45000);
    function finish(ok){
      clearTimeout(timer);
      script.onload=script.onerror=null;
      script.remove();
      if(ok&&script.areaData)resolve(script.areaData);
      else reject(Error('Cannot read '+file));
    }
    script.async=true;
    if(location.protocol!=='file:')script.integrity=integrity;
    script.onload=()=>finish(true);
    script.onerror=()=>finish(false);
    script.src=file;
    document.head.append(script);
  });
}

// A late completion cannot repopulate a chart the user has left. On the
// bridge keep the previous chart until the new departure has succeeded.
export function createAreaLoader(collections=data,read=readPack){
  const loaded=new Map(),pending=new Map();
  function ensure(id){
    if(loaded.has(id))return;
    if(!pending.has(id)){
      const task=read(collections.areaPacks[id]).then(payload=>{
        if(pending.get(id)===task)loaded.set(id,attachArea(collections,payload));
      }).finally(()=>{if(pending.get(id)===task)pending.delete(id);});
      pending.set(id,task);
    }
    return pending.get(id);
  }
  function load(route){
    const packs=routePacks(route).filter(key=>!loaded.has(key));
    return packs.length?Promise.all(packs.map(ensure)):null;
  }
  load.retain=(...routes)=>{
    const keep=new Set(routes.filter(Boolean).flatMap(routePacks));
    const dropped=[];
    for(const id of pending.keys())if(!keep.has(id))pending.delete(id);
    for(const [id,release] of loaded)if(!keep.has(id)){
      release();loaded.delete(id);dropped.push(id);
    }
    return dropped;
  };
  return load;
}
