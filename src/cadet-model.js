// The GLBs use metres and a waterline origin. Decode once per design, but
// keep moving parts independent for every ship (including translucent guests).
import {pinRig} from './pinnace.js';
const rad=Math.PI/180;
const finite=n=>Number.isFinite(n)?n:0;
function rigParts(model){
  const get=name=>{
    const node=model.getObjectByName(name);
    if(!node)throw Error('Missing rig part '+name);
    return node;
  };
  get('BarkHull');get('BarkRig');
  const helm=get('BarkHelm'),yards=[],stays=[];
  for(let i=1;i<=3;i++)for(let j=1;j<=6;j++){
    const suffix=i+'_'+j,yard=get('Yard'+suffix);
    const sail=get('Sail'+suffix),roll=get('Roll'+suffix);
    if([sail,roll,get('Spar'+suffix)].some(o=>o.parent!==yard))throw Error('Invalid yard hierarchy');
    yards.push({yard,sail,roll,level:j});
  }
  for(let i=1;i<=18;i++){
    const stay=get('Stay'+String(i).padStart(2,'0'));
    const g=stay.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    stays.push(stay);
  }
  // Reduced canvas takes in the highest stays first, across all four masts.
  stays.sort((a,b)=>a.geometry.boundingBox.max.y-b.geometry.boundingBox.max.y);
  return {helm,yards,stays};
}
function trim(parts,b){
  const canvas=Math.max(0,Math.min(1,finite(b.rig?.canvas)));
  const angle=finite(b.rig?.yard)*rad;
  const levels=Math.round(canvas*6);
  for(const {yard,sail,roll,level} of parts.yards){
    yard.rotation.y=angle;
    sail.visible=level<=levels;
    roll.visible=!sail.visible;
  }
  const count=Math.round(canvas*parts.stays.length);
  parts.stays.forEach((o,i)=>{o.visible=i<count;});
  parts.helm.rotation.z=-finite(b.actualRudder)*rad;
}
function release(root){
  const materials=new Set(),geometries=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    geometries.add(o.geometry);
    for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
  });
  for(const g of geometries)g.dispose();
  for(const m of materials)m?.dispose();
}
export function cadetModels(T,scene,canvas,packs=typeof CADET_GLB==='undefined'?{}:CADET_GLB){
  const cache=new Map(),instances=new WeakMap(),ready=new Set();
  let closed=false;
  // Cloth is two sided. Do not run the steel hull's plate shader on it.
  const paint=new Map();
  function cloth(ghost){
    if(!paint.has(ghost))paint.set(ghost,new T.MeshLambertMaterial({
      side:T.DoubleSide,vertexColors:true,transparent:ghost,
      opacity:ghost?.32:1,depthWrite:!ghost
    }));
    return paint.get(ghost);
  }
  function start(key){
    const entry={pending:true,bark:key==='cadetKaiwo'||key==='cadetNippon'};
    cache.set(key,entry);
    Promise.resolve().then(()=>closed?null:scene.userData.decodeLandmark(packs[key])).then(model=>{
      if(closed){if(model)release(model);return;}
      try{
        if(entry.bark)rigParts(model);
        if(key==='pinnace')pinRig(T,model);
        let count=0;
        model.traverse(o=>{
          if(!o.isMesh)return;
          if(!o.geometry.attributes.color)throw Error('Missing vertex paint');
          count++;
        });
        if(!count)throw Error('Empty school ship');
        entry.model=model;
      }catch(error){release(model);throw error;}
    }).catch(err=>{
      if(!closed)console.warn('Keeping school ship silhouette',key,err);
    }).finally(()=>{entry.pending=false;});
    return entry;
  }
  function apply(body,b,distance=null,reduced=false){
    if(closed)return false;
    const key=b.spec?.appearance;
    const hull=body.children[0];
    let instance=instances.get(body);
    const own=distance===null;
    const near=own||distance<(reduced?420:1200);
    if(instance&&(instance.key!==key||!near)){
      instance.model.visible=false;
      hull.visible=true;
      delete body.userData.fleetReady;
      if(instance.key!==key){
        instance.model.removeFromParent();
        instances.delete(body);
        instance=null;
      }
    }
    if(!near||!hull||!Object.hasOwn(packs,key))return false;
    const entry=cache.get(key)??start(key);
    if(entry.pending)return true;
    if(!entry.model)return false;
    if(!instance){
      const model=entry.model.clone(true);
      const ghost=!!(body.userData.reference||b.reference);
      model.traverse(o=>{
        if(!o.isMesh)return;
        o.layers.mask=hull.layers.mask;
        o.material=(!hull.material||/^(Sail|Stay|Roll)/.test(o.name))?cloth(ghost):hull.material;
        o.castShadow=hull.castShadow&&!ghost&&!reduced;
        o.receiveShadow=hull.receiveShadow&&!reduced;
      });
      instance={key,model,rig:entry.bark?rigParts(model):null,
        pin:key==='pinnace'?pinRig(T,model):null};
      instances.set(body,instance);
      body.add(model);
      ready.add(key);
      if(canvas?.dataset)canvas.dataset.cadet=[...ready].join(' ');
    }
    if(instance.rig)trim(instance.rig,b);
    instance.pin?.(b);
    instance.model.visible=true;
    hull.visible=false;
    body.userData.fleetReady=key;
    return false;
  }
  function dispose(){
    closed=true;
    for(const entry of cache.values())if(entry.model)release(entry.model);
    for(const m of paint.values())m.dispose();
    cache.clear();paint.clear();ready.clear();
    if(canvas?.dataset)delete canvas.dataset.cadet;
  }
  return {apply,dispose};
}
