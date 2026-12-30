// Local parts share one decode per place and per play scene. The existing
// drawing remains in place until a full, validated Blender mesh can replace
// it. Preserve the live object's layers, picking, shader and timetable.
const jobs=new WeakMap();
export async function installLandmark(parent,pack,parts){
  // The waterfront is attached to its scene after all children are made.
  await Promise.resolve();
  let scene=parent;
  while(scene&&!scene.userData.decodeLandmark)scene=scene.parent;
  if(!scene||!pack)return false;
  if(!jobs.has(scene))jobs.set(scene,new Map());
  const cache=jobs.get(scene);
  if(!cache.has(pack))cache.set(pack,Promise.resolve().then(()=>scene.userData.decodeLandmark(pack)).then(root=>{
    const meshes=new Map();
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry.applyMatrix4(o.matrixWorld);
      g.name=o.name;g.userData.blender=o.name;
      g.computeBoundingSphere();
      o.material.dispose();
      meshes.set(o.name,g);
    });
    return meshes;
  }).catch(e=>{console.warn('Landmark',e);return null;}));
  const meshes=await cache.get(pack);
  if(!meshes||!parts.every(({key})=>meshes.get(key)?.attributes.color))return false;
  const removed=new Set();
  for(const {key,mesh,drop=[],offset,prep} of parts){
    mesh.geometry.dispose();mesh.geometry=meshes.get(key);
    if(offset)mesh.position.set(...offset);
    if(prep)prep(mesh.geometry);
    mesh.receiveShadow=true;mesh.castShadow=true;
    for(const old of drop){
      old.removeFromParent();old.dispose();old.geometry.dispose();
      if(old.material!==mesh.material)removed.add(old.material);
    }
  }
  for(const material of removed)material.dispose();
  return true;
}
