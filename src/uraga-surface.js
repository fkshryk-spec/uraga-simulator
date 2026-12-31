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
  const {uragaImage,uragaReady,uragaExtent}=uniforms;
  const wide=photoLoader(uragaImage,uragaReady,uragaExtent);
  const yokoImage={value:null},yokoReady={value:0};
  const port=photoLoader(yokoImage,yokoReady);
  // Match the local inset in landFragment, with a buffer for the skyline.
  // Keep it resident through small movements on either side of the boundary.
  let resident=false,localAtlas;
  return {
    uniforms:{...uniforms,yokoImage,yokoReady},
    update:(active,small,north)=>wide.update(active,small,north?'bayphoto':'uragaphoto'),
    updateYokosuka(active,boat,small){
      const dx=Math.max(0,-15852-boat.x,boat.x+4854);
      const dz=Math.max(0,-10463-boat.z,boat.z+2003);
      resident=active&&Math.hypot(dx,dz)<(resident?15000:12000);
      // Keep the high resolution atlas if it has already been requested.
      // An adaptive quality change must not repeatedly swap the two images.
      if(!resident)localAtlas=null;
      else if(!localAtlas||!small)localAtlas=small?'yokolite':'yokophoto';
      return port.update(resident,false,localAtlas);
    },
    dispose(){wide.dispose();port.dispose();resident=false;localAtlas=null;}
  };
}

function photoLoader(texture,ready,extent){
  let state='idle',generation=0,atlas;
  function dispose(){
    if(state==='idle')return;
    ++generation;
    texture.value?.dispose();
    texture.value=null;
    ready.value=0;
    state='idle';
  }
  function update(active,small,next){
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
        extent?.value.fromArray(data.extent);
        texture.value=map;
        ready.value=1;
        state='ready';
      }).catch(()=>{if(stamp===generation)state='failed';});
    }
    return state==='loading';
  }
  return {update,dispose};
}
