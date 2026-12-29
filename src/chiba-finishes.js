// Chiba Chuo (140.095316 E, 35.594231 N), in the Tokyo Bay metre grid.
// Appearance only. Keep the chart mesh, instance matrices and occupancy intact.
const centre=[31424,-38210],radius=970;
export const atChiba=({x,z})=>Math.hypot(x-centre[0],z-centre[1])<radius;

// The regular roof tiles use display RGB rather than linear Lambert shading.
export const chibaFacade=`
  if(distance(wp.xz,vec2(${centre[0]}.,${centre[1]}.))<${radius}. && id>=0.){
    float weight=1.-smoothstep(550.,1330.,dist);
    float base=smoothstep(.0,2.6,st.y);
    float variation=fract(id*53.);
    if(N.y>.5){
      vec3 coat=mix(vec3(.79,.92,1.),vec3(1.08,.97,.87),variation);
      c*=mix(vec3(1.),coat*(.92+.13*sun),weight);
    }else{
      float eave=1.-smoothstep(.15,1.4,h-st.y);
      c*=1.-weight*(.16*(1.-base)+.15*eave);
      if(id>2.)c*=mix(vec3(1.),mix(vec3(.95,1.,1.03),vec3(1.1,1.04,.96),variation),weight);
    }
  }
`;

// Fade the folds to their average *before* they approach a pixel in width.
// Lighting stays multiplicative in shadow or night views.
const metal=`
  float cbFold(float cycles){
    float span=max(fwidth(cycles),.001);
    return cos(cycles*6.2831853)*(1.-smoothstep(.10,.44,span));
  }
  float cbGlint(vec3 n,vec3 eye){
    #if NUM_DIR_LIGHTS > 0
      vec3 halfDir=normalize(eye+directionalLights[0].direction);
      return pow(clamp(dot(n,halfDir),.0,1.),18.);
    #else
      return .0;
    #endif
  }
`;

// Vary the enamel and soften salt streaks across successive panels. Work in
// the GLB's original metres, so seams remain locked to the model at every zoom.
export function chibaBuildings(scene,base){
  const mat=base.clone();
  mat.name='千葉中央・建物';
  mat.onBeforeCompile=s=>{
    base.onBeforeCompile(s);
    s.vertexShader='varying float cbSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      cbSeed=fract(dot(mod(floor(instanceMatrix[3].xz),251.),vec2(.317,.151)));
    `);
    s.fragmentShader='varying float cbSeed;\n'+s.fragmentShader.replace('void main()',metal+'void main()').replace('#include <opaque_fragment>',`
      vec3 cbEye=normalize(vViewPosition);
      float cbUp=inverseTransformDirection(normal,viewMatrix).y;
      float cbSheen=cbGlint(normal,cbEye);
      float cbSky=1.-abs(dot(cbEye,normal));
      float cbH=lotCoord.y;
      if(cbUp>.66){
        // Broad zinc sheets, repeated raised ribs and lighter sunlit ridges.
        float ridge=cbFold(lotCoord.x*1.25);
        float span=cbFold(lotCoord.x*.25+.2);
        vec3 pigment=mix(vec3(.79,.93,1.08),vec3(1.12,1.03,.92),cbSeed);
        outgoingLight*=pigment*(.94+.13*ridge+.064*span+.36*cbSheen+.13*cbSky);
      }else if(abs(cbUp)<.4){
        float u=lotCoord.x+lotCoord.z;
        float rib=cbFold(u*2.);
        float streak=.5+.5*cbFold(u*.63+.12*cos(u*1.38));
        float foot=1.-smoothstep(.12,2.45,cbH);
        float glass=(1.-smoothstep(.042,.097,vColor.r))*smoothstep(.01,.034,vColor.b);
        float lintel=exp(-2.65*abs(cbH-9.10));
        vec3 paint=mix(vec3(.95,1.01,1.05),vec3(1.15,1.08,.98),cbSeed);
        outgoingLight*=paint*(1.12+.14*rib-.26*lintel-.28*foot-.12*streak*(foot+.3));
        // Sky reflected in recessed glass. Scale with ambient light so that
        // dark panes remain dark at night. Leave door panels and mullions dry.
        #if NUM_HEMI_LIGHTS > 0
          outgoingLight+=glass*vec3(.028,.049,.062)*(.72+cbSky+.61*cbSheen)*hemisphereLights[0].skyColor;
        #endif
      }
      #include <opaque_fragment>
    `);
    scene.userData.shadeChiba?.(s);
  };
  return mat;
}

// The waterside stack and its door hardware share the terminal batch. Select
// existing ISO box skins and heavy gantry members only, excluding quay fittings.
export function chibaYard(scene,base){
  const mat=base.clone();
  mat.name='千葉中央・荷役設備';
  const varying='varying vec3 cbPoint,cbFace; varying vec2 cbPart;\n';
  mat.onBeforeCompile=s=>{
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 pivot=instanceMatrix[3].xyz;
      bool boxSkin=abs(sizeM.x-12.16)<.01 && abs(sizeM.y-2.54)<.01;
      bool gantry=pivot.z<60. && pivot.y>5. && min(sizeM.x,sizeM.z)>1.;
      cbPoint=position*sizeM;
      cbFace=abs(normal);
      cbPart=vec2(boxSkin?1.:gantry?2.:0.,fract(dot(floor(pivot),vec3(.037,.293,.171))));
    `);
    s.fragmentShader=varying+s.fragmentShader.replace('void main()',metal+'void main()').replace('#include <opaque_fragment>',`
      if(cbPart.x>.5){
        float highlight=cbGlint(normal,normalize(vViewPosition));
        float weather=.5+.5*cbFold(cbPoint.x*.38+cbPart.y);
        if(cbPart.x<1.5){
          float u=cbFace.x>.5?cbPoint.z:cbPoint.x;
          float ribs=cbFold(u/.425);
          float py=cbFace.y>.5?cbPoint.z:cbPoint.y;
          float edge=min(1.24-abs(py),(cbFace.x>.5?1.22:6.08)-abs(u));
          float soft=max(fwidth(edge),.025);
          float frame=1.-smoothstep(.06-soft,.12+soft,edge);
          frame*=1.-smoothstep(.09,.54,soft);
          float foot=(1.-smoothstep(-1.27,-.32,cbPoint.y))*(1.-cbFace.y);
          outgoingLight*=1.16+.19*ribs+.22*frame-.20*foot+.22*highlight;
          outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.27,.61,.12))),.07+.14*cbPart.y);
          outgoingLight*=1.06-.09*weather;
        }else{
          float foot=1.-smoothstep(-24.,-9.,cbPoint.y);
          outgoingLight*=vec3(1.09,1.15,1.17)*(1.05+.25*highlight-.09*weather-.18*foot);
        }
      }
      #include <opaque_fragment>
    `);
    scene.userData.shadeChiba?.(s);
  };
  return mat;
}
