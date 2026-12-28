// Shared by full-size ships, distant traffic and harbour tugs. Compress only
// the neutral component of light paints, preserving the hue of each livery.
// Bake once, before caching, so the CPU and WebGL paths use the same colours.
export function finishCivilGeometry(geometry){
  const rgb=geometry.attributes.color.array;
  for(let i=0;i<rgb.length;i+=3){
    const white=Math.min(rgb[i],rgb[i+1],rgb[i+2]);
    if(white<=.32)continue;
    const excess=white-.32;
    const scale=(.32+.26*excess/(.26+excess))/white;
    rgb[i]*=scale;rgb[i+1]*=scale;rgb[i+2]*=scale;
  }
  return geometry;
}

export function civilEnamel(base,plate=base.onBeforeCompile){
  base.shininess=8;
  base.specular.setHex(0x101417);
  base.userData.matteEnamel=true;
  base.onBeforeCompile=(shader,renderer)=>{
    plate.call(base,shader,renderer);
    // Even a dark specular colour catches a bright Fresnel glint at grazing
    // angles. Compress that component alone, leaving shadows and lights intact.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.directSpecular/=1.+30.*reflectedLight.directSpecular;
    `);
  };
  const shaderKey=plate.toString()+'-matte';
  base.customProgramCacheKey=()=>shaderKey;
  return base;
}
