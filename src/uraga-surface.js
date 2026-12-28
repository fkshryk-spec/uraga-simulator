import * as T from 'three';
import {areaPacks} from '#area-data';
import {readPack} from './area-loader.js';

// The atlas covers only Uraga's shore polygons. No image is requested
// for the start page or a different passage. A failed request leaves the
// original terrain in place. Keep the coordinates shared with roof shaders.
export function uragaSurface(scene){
  const uniforms=scene.userData.uragaPhoto={
    uragaImage:{value:null},uragaExtent:{value:new T.Vector4(0,0,1,1)},uragaReady:{value:0}
  };
  let state='idle',generation=0,atlas;
  function dispose(){
    if(state==='idle')return;
    ++generation;
    uniforms.uragaImage.value?.dispose();
    uniforms.uragaImage.value=null;
    uniforms.uragaReady.value=0;
    state='idle';
  }
  function update(active,small,north=false){
    const next=north?'bayphoto':'uragaphoto';
    if(atlas!==next){dispose();atlas=next;}
    if(!active){dispose();return false;}
    if(!areaPacks[atlas]||typeof document==='undefined')return false;
    if(state==='idle'){
      state='loading';
      const stamp=++generation;
      readPack(areaPacks[atlas]).then(async data=>{
        if(stamp!==generation)return;
        const image=new Image();
        image.src=data.photo;
        await image.decode();
        if(stamp!==generation)return;
        // A smaller mip pyramid keeps GPU memory bounded on small screens.
        let source=image;
        if(small&&image.width>2048){
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=2048;
          const ctx=canvas.getContext('2d');
          if(ctx){ctx.drawImage(image,0,0,2048,2048);source=canvas;}
        }
        const map=new T.Texture(source);
        map.flipY=false;
        // landFragment works in display RGB and linearises the reflection
        // pass explicitly. Keep the atlas in its original display values.
        map.colorSpace=T.NoColorSpace;
        map.anisotropy=4;map.needsUpdate=true;
        uniforms.uragaExtent.value.fromArray(data.extent);
        uniforms.uragaImage.value=map;
        uniforms.uragaReady.value=1;
        state='ready';
      }).catch(()=>{if(stamp===generation)state='failed';});
    }
    return state==='loading';
  }
  return {uniforms,update,dispose};
}
