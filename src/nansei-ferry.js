import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';

// The area pack includes the original GLB bytes so that a downloaded copy
// also works from file://. Only the new ferry initiates a decode.
const models=new WeakMap();
export function mountFerry(body,chart){
  if(!chart?.model)return;
  if(!models.has(chart)){
    const raw=atob(chart.model);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    models.set(chart,new GLTFLoader().parseAsync(bytes.buffer,'').then(({scene})=>{
      scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
      return scene;
    }));
  }
  return models.get(chart).then(scene=>{
    const hull=scene.clone();
    body.children[0].visible=false;
    body.add(hull);
    body.userData.glb=true;
  }).catch(err=>console.warn('Ferry GLB unavailable. Using the unmarked proxy.',err));
}
