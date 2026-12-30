import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {surfaceLibrary} from './surface-forms.js';
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js';

// One decoder for the ship, station, port, equipment and mooring packs.
// No external asset resolver: all model buffers are embedded.
async function decode(pack,readPack){
  const raw=Uint8Array.from(atob(await readPack(pack)),c=>c.charCodeAt(0));
  const buffer=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene}=await loader.parseAsync(buffer,'');
  scene.updateMatrixWorld(true);
  return scene;
}
export function modelRuntime(T,{readPack}){
  let surface,closed=false;
  const uniforms={marineAtlas:{value:null},marineReady:{value:0}};
  function loadSurface(){
    // Neutral fallback while a texture is loading. Geometry is independent.
    if(!surface&&!closed){
      surface=readPack(MARINE_ATLAS).then(data=>createImageBitmap(new Blob([
        Uint8Array.from(atob(data),c=>c.charCodeAt(0))
      ],{type:'image/webp'}))).then(bitmap=>{
        if(closed){bitmap.close();return;}
        const atlas=new T.Texture(bitmap);
        atlas.flipY=false;atlas.anisotropy=4;atlas.needsUpdate=true;
        uniforms.marineAtlas.value=atlas;
        uniforms.marineReady.value=1;
      }).catch(e=>console.warn('Marine surface',e));
    }
    return uniforms;
  }
  const libraries=new Map();
  function surfaceForms(kind){
    const pack=kind.startsWith('navigation')?(typeof NAV_FORM_GLB==='undefined'?null:NAV_FORM_GLB[kind]):
      kind==='ice'?(typeof ICE_FORM_GLB==='undefined'?null:ICE_FORM_GLB):
      (typeof LAND_FORM_GLB==='undefined'?null:LAND_FORM_GLB);
    if(!pack||closed)return Promise.resolve(null);
    if(!libraries.has(kind))libraries.set(kind,decode(pack,readPack).then(scene=>{
      const kit=surfaceLibrary(T,scene,kind);
      if(closed){kit.dispose();return null;}
      return kit;
    }).catch(error=>{console.warn('Surface model unavailable',kind,error);return null;}));
    return libraries.get(kind);
  }
  return {decode,loadSurface,surfaceForms,dispose(){
    closed=true;
    for(const pending of libraries.values())pending.then(kit=>kit?.dispose());
    libraries.clear();
    const atlas=uniforms.marineAtlas.value;
    uniforms.marineReady.value=0;uniforms.marineAtlas.value=null;
    atlas?.dispose();atlas?.image.close();
  }};
}
