// Cached, local daylight for the Uraga coast. The moving ship retains its
// own independent, high resolution shadow. No global renderer mode changes.
import * as T from 'three';
import {portFront} from './uraga-front.js';

const shaders=`
  uniform sampler2D uShoreDepth;
  uniform float uStrength;
  uniform mat4 worldToSun;
  uniform vec3 uLight;
  uniform float uLevel;
  float litAt(vec3 xyz,vec3 n){
    if(uStrength<.001)return 0.;
    vec3 q=(worldToSun*vec4(xyz,1.)).xyz;
    float edge=max(abs(q.x),abs(q.y));
    if(edge>=1.||abs(q.z)>=1.)return 0.;
    vec2 px=.5/vec2(textureSize(uShoreDepth,0));
    q=.5+.5*q;
    // Fractional phase bilinearly interpolates the comparison results.
    vec2 p=fract(q.xy/(2.*px)-.5);
    vec2 corner=q.xy-2.*p*px;
    float depth=q.z-.000073-.00018*(1.-clamp(dot(n,uLight),0.,1.));
    vec4 s=vec4(texture2D(uShoreDepth,corner).r,
                texture2D(uShoreDepth,corner+vec2(2.*px.x,0.)).r,
                texture2D(uShoreDepth,corner+vec2(0.,2.*px.y)).r,
                texture2D(uShoreDepth,corner+2.*px).r);
    s=smoothstep(vec4(.00001),vec4(.00017),vec4(depth)-s);
    return mix(mix(s.x,s.y,p.x),mix(s.z,s.w,p.x),p.y)*uStrength*(1.-smoothstep(.72,1.,edge));
  }
`;
const photo=`
  uniform sampler2D uragaImage;
  uniform vec4 uragaExtent;
  uniform float uragaReady;
  uniform sampler2D yokoImage;
  uniform float yokoReady;
  vec3 localPaint(vec3 old,vec2 pos,float mask) {
    vec2 uv=(pos-uragaExtent.xy)/max(vec2(1.),uragaExtent.zw);
    vec2 close=(pos-vec2(-15851.68457,-10462.32156))/vec2(10997.31445,8459.11194);
    vec3 tint=old;
    float w=0.;
    if(uragaReady>.5&&min(uv.x,uv.y)>0.&&max(uv.x,uv.y)<1.){
      tint=texture2D(uragaImage,uv).rgb;
      w=1.;
    }
    if(yokoReady>.5&&min(close.x,close.y)>0.&&max(close.x,close.y)<1.){
      tint=texture2D(yokoImage,close).rgb;
      w=1.;
    }
    // Keep vegetation and dark shadows on neighbouring pixels from
    // appearing as green roofs. Use the image as a tint, not a cutout.
    float gray=dot(tint,vec3(.25,.62,.13));
    float leaf=smoothstep(.022,.125,tint.g-max(tint.r,tint.b));
    tint=mix(tint,vec3(gray),leaf*.9);
    tint=clamp(tint,vec3(.18),vec3(.85));
    return mix(old,tint,mask*w*(1.-leaf*.62));
  }
`;
const finish=`
  if(N.y>.5){
    c=localPaint(c,wp.xz,id<0.?.22:.65);
    c*=.81+.2*sun;
    c+=pow(clamp(dot(reflect(-L,N),V),0.,1.),38.)*vec3(.17,.15,.13);
  }else{
    vec2 px=max(fwidth(st),vec2(.004));
    float staining=rand2(floor(st*vec2(.93,.18)+id*6.));
    float streak=rand2(floor(vec2(st.x*2.4+id,19.8)));
    c*=1.-.09*staining*(1.-smoothstep(.35,1.3,px.x));
    c*=1.-.13*streak*exp(-.35*abs(h-st.y))*(1.-smoothstep(.18,.81,px.x));
    c*=.73+.27*smoothstep(-.3,1.3,st.y);
    if(id>2.){
      float frame=band(st.x/10.,.037,px.x/10.);
      float vent=band(st.y/.22,.45,px.y/.22);
      float row=1.-smoothstep(3.8,4.2,st.y);
      float doors=band(st.x/10.,.46,px.x/10.)*row;
      c*=1.-.16*frame-.13*vent*doors;
      c*=1.-.29*exp(-abs(st.y-4.15)*3.4);
      c+=vec3(.16,.15,.135)*band(st.x/10.,.012,px.x/10.);
    }
    if(st.y<0.){
      vec2 seam=st/vec2(2.1,1.1);
      float joint=max(band(seam.x,.018,px.x/2.1),band(seam.y,.03,px.y/1.1));
      vec3 base=vec3(.42,.41,.39)*(.71+.42*sun-.13*joint+.08*rand2(floor(seam)));
      c=mix(c,base,smoothstep(0.,.08,-st.y));
      emission*=smoothstep(-.08,0.,st.y);
    }
  }
  float shade=litAt(wp,normalize(N));
  c*=1.-shade*vec3(.44,.385,.32);
`;

// Only the main island group has a photographic sampler. Western and
// overseas building materials are separate instances of facade().
export function uragaSun(scene,env){
  const {group,material}=scene.userData.uragaCity;
  const land=env.land.material,sky=env.uniforms;
  const light=new T.OrthographicCamera(-880,880,880,-880,2,4300);
  light.layers.set(12);
  const uniforms={uShoreDepth:{value:null},uStrength:{value:0},worldToSun:{value:new T.Matrix4()},
    uLight:sky.solarDir,uLevel:{value:0}};
  Object.assign(material.uniforms,uniforms,scene.userData.uragaPhoto??{
    uragaImage:{value:null},uragaReady:{value:0},uragaExtent:{value:new T.Vector4()}},
    {yokoImage:land.uniforms.yokoImage,yokoReady:land.uniforms.yokoReady});
  Object.assign(land.uniforms,uniforms);
  land.fragmentShader=shaders+land.fragmentShader.replace('float aerial=1.-exp(-air*(.47+.27*air));',
    'col*=1.-vec3(.455,.385,.31)*litAt(wp-vec3(0.,uLevel,0.),n);\n  float aerial=1.-exp(-air*(.47+.27*air));');
  material.fragmentShader=shaders+photo+material.fragmentShader
    .replace('normalize(vec3(-.78,.89,-1.))','uLight')
    .replace('float d=dist*fogDensity;',finish+'\nfloat d=dist*fogDensity;');
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
  // Share the static, sun-space coast pass with the warehouse, coping,
  // crane, and the water. The hull keeps its own higher resolution map.
  const pierBlend=scene.userData.chibaQuayLight;
  scene.userData.shadeChiba=s=>{
    Object.assign(s.uniforms,uniforms,{pierBlend});
    const varying='varying vec3 vChibaWS;\n';
    s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 cworld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        cworld=instanceMatrix*cworld;
      #endif
      vChibaWS=(modelMatrix*cworld).xyz;`);
    s.fragmentShader=shaders+varying+'uniform float pierBlend;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(pierBlend>.001){
        vec3 faceN=inverseTransformDirection(normal,viewMatrix);
        float shade=litAt(vChibaWS+faceN*.48,faceN)*smoothstep(.01,.35,dot(faceN,uLight));
        outgoingLight*=1.-pierBlend*shade*vec3(.65,.58,.48);
      }
      #include <opaque_fragment>`);
  };
  Object.assign(env.water.material.uniforms,uniforms);
  env.water.material.fragmentShader=shaders+env.water.material.fragmentShader
    .replace('float air=d/(1.+cameraPosition.y*.00135);',`
      if(port>0. && d<1300.){
        float pierShadow=litAt(wp,vec3(0.,1.,0.));
        col*=1.-port*pierShadow*vec3(.27,.235,.185);
      }
      float air=d/(1.+cameraPosition.y*.00135);`);
  // The close-up Ariake structures reuse the coast depth pass. Render
  // instanced architecture and the paved concourse in the same sun frame.
  scene.userData.shadeAriake=mat=>{
    mat.customProgramCacheKey=()=> 'ariake-coast';
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms);
      s.vertexShader='varying vec3 vPierWorld;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 pierP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pierP=instanceMatrix*pierP;
        #endif
        vPierWorld=(modelMatrix*pierP).xyz;
      `);
      s.fragmentShader=shaders+'varying vec3 vPierWorld;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 normalWS=inverseTransformDirection(normal,viewMatrix);
        // A texel spans almost a metre. Shift receivers along the normal
        // to avoid the shadow of a sloped wall striping its own surface.
        float incidence=dot(normalWS,uLight);
        float occ=litAt(vPierWorld+normalWS*1.18,normalWS)*smoothstep(.02,.34,incidence);
        outgoingLight*=1.-occ*vec3(.54,.49,.42);
        #include <opaque_fragment>
      `);
    };
  };
  const direction=new T.Vector3(),center=new T.Vector3();
  const equipment=portFront(scene,scene.userData.uragaCity.terrainAt,uniforms,shaders);
  let rt,stamp=null;
  function reset(){
    if(rt)rt.dispose();
    rt=null;stamp=null;uniforms.uShoreDepth.value=null;
    uniforms.uStrength.value=0;
  }
  function update(renderer,camera,on,offset,plan,reduced){
    const pending=equipment.update(camera.position,offset,on&&!plan,reduced);
    uniforms.uStrength.value=0;
    const coast=scene.userData.coastalShadow;
    if((!on&&!coast)||reduced){if(rt)reset();return pending;}
    const sun=sky.solarDir.value;
    if(plan||sun.y<.025||camera.position.y>1600)return pending;
    const eye=camera.position;
    camera.getWorldDirection(direction);
    let near=6000,front=Infinity,visible=0;
    for(const part of (coast||group).children){
      if(!part.isMesh||part.material!==material)continue;
      const r=part.geometry.boundingSphere,p=r.center;
      const dx=p.x+part.position.x-eye.x,dz=p.z+part.position.z-eye.z,d=Math.hypot(dx,dz);
      near=Math.min(near,d-r.radius);
      if((dx*direction.x+dz*direction.z)>.61*d)front=Math.min(front,d);
      visible=(Math.imul(visible,31)+part.id)|0;
    }
    if(coast){
      near=0;
      visible+=scene.userData.coastalStats.version;
      front=Math.min(850,Math.max(540,front));
    }
    const ariake=scene.userData.ariake?.visible&&!coast;
    const halls=ariake&&Math.hypot(eye.x-4011,eye.z+42156)<1650;
    const terminal=ariake&&Math.hypot(eye.x-1924,eye.z+40744)<1050;
    const yard=on&&scene.userData.chibaLight&&!coast;
    if(!yard&&!halls&&!terminal&&near>4400)return pending;
    const range=Math.min(4100,Math.max(220,front===Infinity?390:front,Math.min(900,eye.y*1.9)));
    const step=128;
    center.set(Math.round((eye.x+range*direction.x)/step)*step,26,
               Math.round((eye.z+range*direction.z)/step)*step);
    if(halls)center.set(4011,22,-42156);
    else if(terminal)center.set(1924,22,-40744);
    // Fix the sampling grid to the quay as the camera pans along it.
    const half=yard?415:880;
    if(yard)center.set(31423,16,-38255);
    if(light.right!==half){
      Object.assign(light,{left:-half,right:half,bottom:-half,top:half});
      light.updateProjectionMatrix();
    }
    const key=[coast?.id,visible,half,center.x,center.z,Math.round(offset*2),Math.round(sun.x*640),
      Math.round(sun.y*640),Math.round(sun.z*640),equipment.version].join('/');
    if(!rt){
      const size=renderer.domElement.clientWidth<770?1024:2048;
      rt=new T.WebGLRenderTarget(size,size,{stencilBuffer:false,depthBuffer:true,
        depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)});
      uniforms.uShoreDepth.value=rt.depthTexture;
    }
    if(key!==stamp){
      const prior=scene.overrideMaterial,back=renderer.getRenderTarget(),refresh=renderer.shadowMap.needsUpdate;
      light.position.copy(center).addScaledVector(sun,2110);
      light.lookAt(center);light.updateMatrixWorld();
      uniforms.worldToSun.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
      try{
        renderer.shadowMap.needsUpdate=false;
        scene.overrideMaterial=depth;
        renderer.setRenderTarget(rt);
        renderer.render(scene,light);
        stamp=key;
      }finally{
        renderer.setRenderTarget(back);scene.overrideMaterial=prior;
        renderer.shadowMap.needsUpdate=refresh;
      }
    }
    uniforms.uLevel.value=offset;
    uniforms.uStrength.value=sky.daylight.value*T.MathUtils.smoothstep(sun.y,.025,.2)*
      (1.-.7*sky.cloudCover.value)*(1.-.9*sky.veil.value);
    return pending;
  }
  return {update,reset,dispose(){reset();equipment.dispose();depth.dispose();}};
}
