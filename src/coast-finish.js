// Render-only finish for measured surfaces. These details do not add,
// remove or identify any real feature. All lengths are in model metres.
export const patinaGLSL=`
float bankSeed(vec2 cell) {
  vec3 p=fract(cell.xyx*vec3(.1191,.1017,.1139));
  p+=dot(p,p.yzx+31.8);
  return fract((p.x+p.z)*p.y);
}
float bankField(vec2 p) {
  vec2 base=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(bankSeed(base),bankSeed(base+vec2(1,0)),u.x),
             mix(bankSeed(base+vec2(0,1)),bankSeed(base+1.),u.x),u.y)-.5;
}
// Anti-aliased joints, with capillary darkening under the coping and
// short vertical runoff marks. Fades before the joint pitch aliases.
vec3 concreteFace(vec3 rgb, vec2 p, float level, float scale) {
  float near=1.-smoothstep(.18,1.9,scale);
  float x=p.x/5.8;
  float dx=abs(fract(x+.5)-.5)*5.8;
  float joint=(1.-smoothstep(.025,.06+scale*.72,dx))*near;
  float panel=bankSeed(vec2(floor(x),2.));
  float stain=bankField(p*vec2(.58,.094));
  float wet=1.-smoothstep(.05,.86,level+.24*stain+.09*panel);
  vec3 wall=rgb*(.92+.12*panel+.16*stain-.31*joint);
  wall*=1.-.19*near*smoothstep(.14,.48,bankField(p*vec2(3.1,.21)))*smoothstep(.1,1.2,p.y);
  return mix(wall,wall*vec3(.53,.69,.64),wet);
}
vec3 bankFinish(vec3 rgb,vec3 p,float pixel) {
  // Irregular rock beds and broad vegetation pockets; avoid drawing
  // cliffs across flat paved land, dry sand, ice or an urban rooftop.
  float green=smoothstep(.008,.06,rgb.g-rgb.r);
  float soft=1.-smoothstep(.2,.49,min(rgb.r,min(rgb.g,rgb.b)));
  float scale=1.-smoothstep(4.,18.,pixel);
  float terrain=smoothstep(3.,11.,p.y)*soft*scale;
  if(terrain<.001)return rgb;
  vec2 u=p.xz*mat2(.8,-.6,.6,.8);
  float mass=bankField(u/28.);
  float patchy=bankField(u/7.+mass);
  float strata=p.y*.85+mass*3.9+patchy*.65+dot(u,vec2(.12,.03));
  float seam=(1.-smoothstep(.015,.15,abs(fract(strata)-.5)))*(1.-smoothstep(.1,1.,pixel));
  vec3 soil=vec3(1.04,.958,.887)*(.98+.19*mass+.16*patchy-.17*seam);
  vec3 crown=mix(vec3(.86,.90,.78),vec3(1.18,1.025,.92),smoothstep(-.34,.36,mass+.74*patchy));
  crown*=.92+.31*patchy+.18*mass;
  return rgb*mix(vec3(1.),mix(soil,crown,green),terrain);
}
`;
// Reuse the original vertex colour, UVs, placement and light response.
// Coordinates are evaluated before projection, including instanced props.
export function agedQuay(material){
  const old=material.onBeforeCompile;
  material.onBeforeCompile=function(s,...args){
    old?.call(this,s,...args);
    s.vertexShader='varying vec3 jettyP;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 quayObject=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      quayObject=instanceMatrix*quayObject;
      #endif
      jettyP=(modelMatrix*quayObject).xyz;
      #include <project_vertex>
    `);
    s.fragmentShader='varying vec3 jettyP;\n'+patinaGLSL+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dP=dFdx(jettyP),dQ=dFdy(jettyP);
      float scaleP=max(length(dP),length(dQ));
      vec3 faceP=abs(normalize(cross(dP,dQ)+vec3(1.e-10)));
      float legibleP=(1.-smoothstep(1.5,5.,scaleP))*(1.-smoothstep(4.,9.,jettyP.y));
      if(legibleP>.005){
        vec2 qP=vec2(dot(jettyP.xz,faceP.x>faceP.z?vec2(.32,.96):vec2(.96,.32)),jettyP.y);
        vec3 bodyP=diffuseColor.rgb;
        vec3 agedP=concreteFace(bodyP,qP,jettyP.y,scaleP);
        float topP=bankField(jettyP.xz*.33);
        agedP=mix(agedP,bodyP*(1.+topP*.16),smoothstep(.26,.88,faceP.y));
        diffuseColor.rgb=mix(bodyP,agedP,legibleP);
      }
    `);
  };
  return material;
}
