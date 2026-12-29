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
    // Keep white enamel near its source albedo. Glare is limited after
    // lighting, not by painting every accommodation block a dark grey.
    const scale=paintScale(Math.min(rgb[i],rgb[i+1],rgb[i+2]),.36,.32);
    rgb[i]*=scale;rgb[i+1]*=scale;rgb[i+2]*=scale;
  }
  return geometry;
}

// Quays use instanced colours. Keep weathered concrete and safety colours,
// softening only the pale steel and roofing before the instance upload.
export function portPaint(color){
  return color.multiplyScalar(paintScale(Math.min(color.r,color.g,color.b),.32,2.4));
}

// Lift diffuse skylight on shadowed hull sides, retaining the actual
// day/night cycle. Compress only the sunlit shoulder. One factor for all
// channels keeps coloured containers saturated, even without tone mapping.
const hullDiffuse=`
  reflectedLight.indirectDiffuse *= vec3(2.55,2.17,1.96);
  #if NUM_HEMI_LIGHTS > 0
    // A small low-light adaptation on diffuse paint only. No emission
    // and no boost to lamps, reflections, signs or the rest of the port.
    float dimSky=1.-smoothstep(.18,.94,hemisphereLights[0].skyColor.b);
    reflectedLight.indirectDiffuse *= 1.+.74*dimSky*dimSky;
  #endif
  vec3 finishLit=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
  float finishPeak=max(max(finishLit.r,finishLit.g),finishLit.b);
  float finishHigh=max(finishPeak-.60,0.);
  float finishGain=1.-finishHigh*finishHigh/((.36+finishHigh)*max(.60,finishPeak));
  reflectedLight.indirectDiffuse *= finishGain;
  reflectedLight.directDiffuse *= finishGain;
`;

export function hullEnamel(base){
  return matteEnamel(base,true);
}

export function matteEnamel(base,hull=false){
  const plate=base.onBeforeCompile;
  base.shininess=6;
  base.specular.setHex(0x090b0d);
  base.reflectivity=0;
  base.userData.matteEnamel=true;
  base.userData.hullEnamel=hull;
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
    // Bound grazing Fresnel highlights separately from paint colour. Navigation
    // lights and the emissive term of deck work lights are separate.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      ${hull?hullDiffuse:'reflectedLight.indirectDiffuse *= .82;'}
      reflectedLight.directSpecular *= .25/(1.+90.*reflectedLight.directSpecular);
    `);
  };
  const shaderKey=plate.toString()+(hull?'-hull-matte':'-matte');
  base.customProgramCacheKey=()=>shaderKey;
  return base;
}
