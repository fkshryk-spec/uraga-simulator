import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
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
  return {decode,loadSurface,dispose(){
    closed=true;
    const atlas=uniforms.marineAtlas.value;
    uniforms.marineReady.value=0;uniforms.marineAtlas.value=null;
    atlas?.dispose();atlas?.image.close();
  }};
}
