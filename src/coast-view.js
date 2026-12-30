import {coastFrames} from './ais-coast.js';

// The complete pack is only fetched when a qualifying report reaches the
// camera frustum. Do not depend on fleet detail, disabled on lighter devices.
export function coastView(T,decode){
  const parts=new Map();
  let loading=false,requested=false,closed=false;
  function load(){
    requested=loading=true;
    decode().then(scene=>{
      scene.updateMatrixWorld(true);
      scene.traverse(node=>{
        if(!node.isMesh)return;
        const g=node.geometry;
        for(const m of Array.isArray(node.material)?node.material:[node.material])m?.dispose();
        if(closed||!g?.attributes.color||!Object.hasOwn(coastFrames,node.name.replace(/Far$/,''))){
          g?.dispose();return;
        }
        g.applyMatrix4(node.matrixWorld);
        if(!g.attributes.normal)g.computeVertexNormals();
        g.computeBoundingSphere();
        parts.set(node.name,g);
      });
    }).catch(err=>console.warn('AIS patrol detail unavailable',err)).finally(()=>{loading=false;});
  }
  function apply(body,spec,distance,low){
    if(closed||!Object.hasOwn(coastFrames,spec.coastKey))return false;
    if(!requested)load();
    const state=body.userData,mesh=body.children[0],frame=spec.coastKey;
    // Avoid flicker on the transition between representations.
    const range=Math.max(low?140:200,spec.length*(low?3.5:6));
    const far=distance>range*(state.coastLevel===frame?1.12:1);
    const key=frame+(far?'Far':'');
    if(mesh?.isMesh&&key!==state.coastLevel&&parts.has(key)){
      const [length,beam]=coastFrames[frame],sx=spec.beam/beam,sz=spec.length/length;
      mesh.geometry=parts.get(key);
      mesh.scale.set(sx,Math.sqrt(sx*sz),sz);
      state.coastLevel=key;
    }
    return loading;
  }
  return {apply,dispose(){closed=true;for(const g of parts.values())g.dispose();parts.clear();}};
}
