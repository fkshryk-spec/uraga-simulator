import * as data from '#area-data';

import {etajimaRoutes} from './etajima-water.js';
// Kure to Kanmon is one voyage across two detailed ports. The shared coast
// keeps the same rings across chart boundaries, even on long passages.
export function routePacks(route){
  if(route==='kureKanmon')return ['west','kure','kanmon'];
  if(route==='kanmon'||route==='kanmonEast')return ['west','kanmon'];
  if(route==='akashiKure'||route==='hiroshima'||Object.hasOwn(etajimaRoutes,route))return ['west','kure'];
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
  for(const [target,value] of changes){
    if(Array.isArray(target))target.push(...value);
    else Object.assign(target,value);
  }
}

function readPack({file,integrity}){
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

// A late completion only warms the cache. The UI owns the choice to depart.
export function createAreaLoader(collections=data,read=readPack){
  const loaded=new Set(),pending=new Map();
  function ensure(id){
    if(loaded.has(id))return;
    if(!pending.has(id)){
      const task=read(collections.areaPacks[id]).then(payload=>{
        attachArea(collections,payload);
        loaded.add(id);
      }).finally(()=>pending.delete(id));
      pending.set(id,task);
    }
    return pending.get(id);
  }
  return route=>{
    const packs=routePacks(route).filter(key=>!loaded.has(key));
    return packs.length?Promise.all(packs.map(ensure)):null;
  };
}
