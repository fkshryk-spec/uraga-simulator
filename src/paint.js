// Linear RGB. Scale the channels together, preserving the livery's hue.
// The knee depends on the neutral part, so saturated markings and dark
// windows keep their colour. Bake once per template, including distant LODs.
function paintScale(white,knee,rolloff){
  if(white<=knee)return 1;
  const excess=white-knee;
  return (knee+excess/(1+excess*rolloff))/white;
}

export function finishHull(geometry){
  const rgb=geometry.attributes.color.array;
  for(let i=0;i<rgb.length;i+=3){
    const scale=paintScale(Math.min(rgb[i],rgb[i+1],rgb[i+2]),.09,3.3);
    rgb[i]*=scale;rgb[i+1]*=scale;rgb[i+2]*=scale;
  }
  return geometry;
}

// Quays use instanced colours. Keep weathered concrete and safety colours,
// softening only the pale steel and roofing before the instance upload.
export function portPaint(color){
  return color.multiplyScalar(paintScale(Math.min(color.r,color.g,color.b),.32,2.4));
}

export function matteEnamel(base){
  const plate=base.onBeforeCompile;
  base.shininess=6;
  base.specular.setHex(0x090b0d);
  base.reflectivity=0;
  base.userData.matteEnamel=true;
  base.onBeforeCompile=(shader,renderer)=>{
    plate.call(base,shader,renderer);
    // Back-facing plates on double-sided hulls need the normal offset on
    // the visible side too. Only change the shadow lookup, not the lighting.
    shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',`
      #ifdef DOUBLE_SIDED
        if(dot(transformedNormal,vViewPosition)<0.) transformedNormal=-transformedNormal;
      #endif
      #include <shadowmap_vertex>
    `);
    // Reduce sky fill and bound even grazing Fresnel highlights. Navigation
    // lights and the emissive term of deck work lights are separate.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse *= .82;
      reflectedLight.directSpecular *= .25/(1.+90.*reflectedLight.directSpecular);
    `);
  };
  const shaderKey=plate.toString()+'-matte';
  base.customProgramCacheKey=()=>shaderKey;
  return base;
}
