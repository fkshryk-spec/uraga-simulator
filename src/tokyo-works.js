import {wharfMaterial} from './shibaura.js';
// Visual layer only. The source and omitted sites are listed in data/tokyo-harbor-works.json.
export async function tokyoWorks(T,{scene,decode,readPack,loadSurface}){
  const model=await decode(TOKYO_WORKS_GLB,readPack);
  const material=wharfMaterial(T,loadSurface()),sources=new Set();
  model.traverse(n=>{
    if(!n.isMesh)return;
    if(!n.geometry.hasAttribute('normal'))n.geometry.computeVertexNormals();
    sources.add(n.material);
    n.material=material;
    n.layers.enable(12);
    n.castShadow=true;
    n.receiveShadow=true;
  });
  for(const source of sources)source.dispose();
  model.visible=false;
  scene.add(model);
  return {
    update(visible,offset,day){
      model.visible=visible;
      model.position.y=-offset;
      material.emissive.setScalar(.009*(1-day));
    },
    dispose(){
      scene.remove(model);
      model.traverse(n=>n.geometry?.dispose());
      material.dispose();
    }
  };
}
