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
  function restore(body){
    const mesh=body.children[0];
    if(mesh&&base.has(mesh)){
      mesh.geometry=base.get(mesh);
      base.delete(mesh);
      delete body.userData.fleetReady;
    }
    pool.delete(body);
  }
  function apply(body,distance=null){
    if(closed)return false;
    const state=body.userData;
    const name=state.fleetKey??state.appearance;
    const mesh=body.children[0];
    // Forecast references and distant AIS targets only need their original
    // silhouettes. Do not replace the independent icebreaker in polar-scene.
    const near=distance===null||distance<Math.min(1300,Math.max(230,state.length*5));
    if(!near||!mesh?.isMesh||state.reference||!Object.hasOwn(packs,name)){
      if(state.fleetReady)restore(body);
      return false;
    }
    if(state.fleetReady===name)return false;
    const item=request(name,distance===null);
    if(!item)return false;
    if(item.geometry){
      if(!base.has(mesh))base.set(mesh,mesh.geometry);
      mesh.geometry=item.geometry;state.fleetReady=name;
      pool.add(body);
      for(const b of pool)if(!b.parent&&b!==body)restore(b);
    }
    return item.loading;
  }
  // Read-only lookup for the separate AIS renderer. Never put its batches
  // in the pool that swaps meshes on attached sailing vessels.
  return {apply,geometryFor:name=>request(name)?.geometry,get pending(){return loading>0;},dispose(){
    closed=true;
    for(const b of pool)restore(b);
    for(const {geometry} of known.values())geometry?.dispose();
    known.clear();
  }};
}
