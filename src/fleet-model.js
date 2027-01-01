import {vesselLodStyle} from './vessel-lod.js';
import {finishMaterial,markFinishes} from './hull-optics.js';
import {airGroup} from './deck-air.js';
import {workRig} from './work-motion.js';
// One compressed ship per file, not a catalogue download. All visible copies
// of a design reuse the same geometry. Keep the original hierarchy, paint,
// paddles, heave, hydrofoil lift, navigation lights and shadow settings.
export function mountFleet(T,scene){
  let source;
  scene.traverse(o=>{
    if(o.isMesh){
      if(source)throw new Error('Expected one baked ship mesh');
      source=o;
    }
  });
  if(!source?.geometry?.attributes?.color)throw new Error('Missing fleet paint');
  source.updateWorldMatrix(true,false);
  const mesh=source.geometry;
  if(!source.matrixWorld.equals(new T.Matrix4()))mesh.applyMatrix4(source.matrixWorld);
  mesh.computeBoundingBox();mesh.computeBoundingSphere();
  if(!mesh.attributes.normal)mesh.computeVertexNormals();
  for(const m of new Set(Array.isArray(source.material)?source.material:[source.material]))m?.dispose?.();
  return mesh;
}

export async function fleetModel(T,{readPack,decode,packs=FLEET_GLB}){
  const finishes=new Map(),originals=new WeakMap();
  const known=new Map(),base=new WeakMap(),pool=new Set();
  let closed=false,loading=0;
  function start(name){
    loading++;
    const item={loading:true};
    known.set(name,item);
    decode(packs[name],readPack).then(scene=>{
      const geometry=mountFleet(T,scene);
      if(closed)geometry.dispose();
      else item.geometry=geometry;
    }).catch(e=>{
      item.failed=true;
      console.warn('Vessel remains at base detail',name,e);
    }).finally(()=>{loading--;item.loading=false;});
    return item;
  }
  function request(name,priority=false){
    if(closed||!Object.hasOwn(packs,name))return;
    return known.get(name)??((priority||loading<2)?start(name):undefined);
  }
  // Request a design family only when needed. Keep the legacy pack for unclassified traffic.
  // Its loader never requests a detailed ship. Scale once per source frame,
  // not once per contact, so AIS batches and moving traffic can share it.
  const scaled=new Map();
  const silhouettes=new Map(),retryAt=new Map();
  function silhouette(style){
    const pack=style?.pack??'traffic';
    if(!style||closed||!Object.hasOwn(packs,pack))return;
    let traffic=silhouettes.get(pack);
    if(traffic&&retryAt.has(pack)&&performance.now()>=retryAt.get(pack)){
      retryAt.set(pack,Infinity);
      silhouettes.delete(pack);traffic=null;
    }
    if(!traffic){
      if(loading>=2)return;
      traffic=new Map();silhouettes.set(pack,traffic);
      loading++;
      decode(packs[pack],readPack).then(scene=>{
        scene.traverse(o=>{
          if(!o.isMesh)return;
          const geometry=mountFleet(T,o);
          if(closed)geometry.dispose();
          else traffic.set(o.name,geometry);
        });
      }).catch(e=>{
        if(!closed&&!traffic.size&&!retryAt.has(pack))retryAt.set(pack,performance.now()+12000);
        console.warn('Keeping previous traffic geometry',e);
      })
        .finally(()=>{loading--;});
    }
    const source=traffic.get(style.key);
    if(!source||!style.x||style.x===1&&style.z===1)return source;
    if(!scaled.has(style))scaled.set(style,source.clone().scale(style.x,style.y,style.z));
    return scaled.get(style);
  }
  let deck;
  const aircraft=new WeakMap();
  function flightDeck(){
    if(!packs.deckair)return;
    if(!deck){
      deck={parts:new Map(),loading:true};
      loading++;
      decode(packs.deckair,readPack).then(root=>root.traverse(obj=>{
        if(!obj.isMesh)return;
        const geometry=mountFleet(T,obj);
        if(closed)geometry.dispose();
        else deck.parts.set(obj.name,geometry);
      })).catch(err=>{deck.parts.clear();console.warn('Deck detail unavailable',err);})
        .finally(()=>{deck.loading=false;loading--;});
    }
    return deck;
  }
  function restore(body){
    body.userData.workRig?.geometry.dispose();
    delete body.userData.workRig;
    aircraft.get(body)?.userData.release();
    aircraft.delete(body);
    const mesh=body.children[0];
    if(mesh&&base.has(mesh)){
      mesh.geometry=base.get(mesh);
      if(originals.has(mesh)){
        mesh.material=originals.get(mesh);
        originals.delete(mesh);
      }
      base.delete(mesh);
      delete body.userData.fleetReady;
    }
    pool.delete(body);
  }
  function apply(body,distance=null,tier){
    if(closed)return false;
    const state=body.userData;
    const name=state.fleetKey??state.appearance;
    const mesh=body.children[0];
    const style=tier&&vesselLodStyle(name,tier==='far');
    const dedicated=style&&Object.hasOwn(packs,style.pack);
    const shape=dedicated?style:state.silhouette;
    const near=dedicated?tier==='near':distance===null||distance<Math.min(1300,Math.max(230,state.length*5));
    const reduced=shape?.direct||!near;
    if(!mesh?.isMesh||state.reference||distance===Infinity||
       (reduced?(!shape||!Object.hasOwn(packs,shape.pack??'traffic')):!Object.hasOwn(packs,name))){
      if(state.fleetReady)restore(body);
      return false;
    }
    const key=reduced?shape.key:name;
    if(state.fleetReady===key)return false;
    // Swap only after decode. A slow, failed or superseded request must not
    // erase the last successful tier, even when the load queue is full.
    const item=reduced?undefined:request(name,distance===null);
    const air=key==='usCarrier'||key==='carrier337'?flightDeck():null;
    if(air&&(air.loading||!air.parts.size))return air.loading;
    const geometry=reduced?silhouette(shape):item?.geometry;
    if(geometry){
      if(state.fleetReady)restore(body);
      // Retain the original non-indexed silhouette if the Havana fallback
      // happened to finish before the Blender package.
      if(!base.has(mesh))base.set(mesh,mesh.userData?.havanaBase??mesh.geometry);
      mesh.geometry=geometry;state.fleetReady=key;
      if(!reduced&&['cargo','jpFeeder','box499','shirahama'].includes(name)&&
          mesh.material?.userData?.hullEnamel&&markFinishes(T,geometry,name)){
        const original=mesh.material;
        if(!finishes.has(original))finishes.set(original,finishMaterial(original));
        originals.set(mesh,original);
        mesh.material=finishes.get(original);
      }
      if(state.workSite&&geometry.attributes._rig){
        state.workRig=workRig(geometry);
        mesh.geometry=state.workRig.geometry;
      }
      if(air){
        const display=airGroup(T,air.parts,mesh);
        body.add(display);
        aircraft.set(body,display);
      }
      pool.add(body);
      for(const b of pool)if(!b.parent&&b!==body)restore(b);
    }
    return reduced?!geometry&&loading>0:!!item?.loading||(!item&&loading>0);
  }
  // Read-only lookup for the separate AIS renderer. Never put its batches
  // in the pool that swaps meshes on attached sailing vessels.
  return {apply,silhouette,deckParts:()=>flightDeck()?.parts,geometryFor:name=>/^traffic-|Mid$|Far$/.test(name)
    ?silhouette({key:name}):request(name)?.geometry,get pending(){return loading>0;},dispose(){
    closed=true;
    for(const b of pool)restore(b);
    for(const {geometry} of known.values())geometry?.dispose();
    for(const group of silhouettes.values())for(const geometry of group.values())geometry.dispose();
    for(const geometry of scaled.values())geometry.dispose();
    for(const geometry of deck?.parts.values()??[])geometry.dispose();
    silhouettes.clear();retryAt.clear();scaled.clear();
    for(const m of finishes.values())m.dispose();
    finishes.clear();known.clear();
  }};
}
