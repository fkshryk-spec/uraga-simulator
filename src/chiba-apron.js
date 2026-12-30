import {bayQuays} from './bay-landmarks-data.js';
import {project} from './coordinates.js';

// Use the same metre frame as terminal() in bay-landmarks.js. All paint,
// expansion joints, traffic wear and concrete colours are illustrative.
const [,,lon,lat,len,bearing]=bayQuays.find(row=>row[0]==='千葉中央');
const {x,z}=project(lon,lat),a=bearing*Math.PI/180;
const pitch=len/Math.floor(len/145);
const inland=`vec2(${(-Math.sin(a)).toFixed(8)},${Math.cos(a).toFixed(8)})`;
const common=`
vec2 yardFrame(vec2 world){
  vec2 v=world-vec2(${x.toFixed(3)},${z.toFixed(3)}),n=${inland};
  return vec2(dot(v,vec2(n.y,-n.x)),dot(v,n));
}
// Integrate the stripe across the pixel footprint. A distant marking
// fades instead of blinking as the camera looks along the berth.
float yardBand(float s,float halfWidth,float aa){
  return (1.-smoothstep(max(0.,halfWidth-aa),halfWidth+aa,abs(s)))*min(1.,halfWidth/aa);
}
float yardRepeat(float s,float spacing){
  return abs(fract(s/spacing+.5)-.5)*spacing;
}
`;

export const apronShader=`
uniform float chibaLight;
${common}
vec3 chibaApron(vec3 col,vec3 wp,vec3 n,float d,float sun){
  vec2 q=yardFrame(wp.xz);
  float mask=chibaLight*(1.-smoothstep(${len/2-12} ,${len/2},abs(q.x)))*
       (1.-smoothstep(166.,199.,q.y))*(1.-smoothstep(490.,1300.,d));
  if(mask<.001||q.y< -3.||wp.y>13.)return col;
  bool wall=abs(n.y)<.2;
  vec2 st=wall?vec2(q.x,wp.y):q;
  vec2 aa=max(vec2(.006),.68*fwidth(st));
  vec4 pores=texture2D(tex,st*.31);
  vec4 old=texture2D(tex,st*vec2(.033,.079));
  float grit=.20*(pores.a-.5)+.11*(pores.r-.5)+.14*(old.b-.5);
  if(wall){
    float dry=smoothstep(.34,.96,wp.y+.46*(pores.b-.5)+.21*(pores.a-.5));
    float pour=yardBand(yardRepeat(st.x,5.),.046,aa.x);
    vec3 tone=mix(vec3(.093,.156,.127),vec3(.46,.453,.415),dry);
    tone*=.78+.24*max(sun,0.)+grit-.36*pour;
    return mix(col,tone,.85*mask);
  }
  mask*=smoothstep(.72,.97,n.y)*smoothstep(-2.,1.,q.y);
  vec2 grid=vec2(7.5,5.);
  vec2 joint=abs(fract(st/grid+.5)-.5)*grid;
  float seam=max(yardBand(joint.x,.027,aa.x),yardBand(joint.y,.027,aa.y));
  vec2 tile=floor(st/grid);
  float value=fract(dot(tile,vec2(.491,.213))+tile.x*tile.y*.237);
  vec3 base=mix(col,col*vec3(.85,.905,.95),.86);
  base*=.955+.083*value+grit-.34*seam;
  // Rubber on the travel lanes and crayon-yellow edge lines. The crane
  // span, bogie centres and container aisles follow the existing geometry.
  float rail=min(abs(q.y-8.),abs(q.y-35.));
  float lane=abs(st.y-21.5);
  float wear=1.-smoothstep(.05,.9,abs(abs(lane-3.2)-.98)+.23*(old.g-.5));
  base*=1.-.22*wear*(.7+pores.b);
  base*=1.-.27*(1.-smoothstep(.06,.85,rail));
  float strip=yardBand(rail,.079,aa.y);
  base=mix(base,vec3(.24,.255,.255),strip*.84);
  float tick=1.-smoothstep(1.6,1.6+aa.x,yardRepeat(st.x,8.));
  float road=max(yardBand(lane-6.4,.11,aa.y),yardBand(lane,.10,aa.y)*tick);
  float track=max(yardBand(rail-.97,.09,aa.y),yardBand(st.y-4.,.12,aa.y));
  float bay=yardRepeat(st.y-70.,40.);
  float apron=yardRepeat(st.x,${pitch.toFixed(1)});
  float aisle=max(yardBand(apron-56.,.11,aa.x),yardBand(bay-12.,.1,aa.y)*step(apron,56.));
  track=max(track,aisle*smoothstep(52.,58.,st.y)*(1.-smoothstep(162.,165.,st.y)));
  float faded=clamp(.63+.55*(pores.a-.5)+.35*(old.a-.5),.1,.94);
  float light=.79+.17*max(sun,0.);
  base=mix(base,vec3(.91,.878,.77)*light,faded*road);
  base=mix(base,vec3(.98,.735,.235)*light,faded*track);
  vec2 leg=vec2(abs(yardRepeat(st.x-7.,${pitch.toFixed(1)})-11.),rail);
  float foot=length(max(leg-vec2(3.,2.),vec2(0.)));
  base*=1.-.46*(1.-smoothstep(0.,2.5,foot));
  return mix(col,base,mask);
}
`;

// Only the long coping and lip in the existing instanced batch. The tile
// coordinate originates at the end of each edge, independent of the moving
// instance origin. Post pitch matches the actual anchors in quay-fittings.
export function finishChibaQuay(material,scene,boat,edgeCap=false){
  const ud=scene?.userData;
  if(!ud?.chibaQuayLight||!ud.chibaQuayTex||!edgeCap&&Math.hypot(boat.x-x,boat.z-z)>2200)return;
  material.customProgramCacheKey=()=>edgeCap?'coping-blender-1':'chiba-coping';
  material.onBeforeCompile=shader=>{
    // The GLB coping has its own paint strip, expansion joints and post
    // pitch. Keep the noise continuous across modular GLB joints and use
    // the existing harbour shadow map where it is available.
    shader.uniforms.chibaLight=edgeCap?{value:1}:ud.chibaQuayLight;
    shader.uniforms.yardNoise=ud.chibaQuayTex;
    const v='varying vec4 coping;\n';
    shader.vertexShader=edgeCap?'attribute vec3 edgeMeasure;\n'+v+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float alongEdge=edgeMeasure.x+position.x*edgeMeasure.y;
      float surface=normal.y>.5?-position.z:position.y;
      coping=vec4(alongEdge,surface,edgeMeasure.z,normal.y);
    `):v+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float span=length(instanceMatrix[0].xyz);
      vec2 depth=instanceMatrix[2].xz;
      float lip=step(length(depth),.3);
      float ledge=mix(1.56,.06,lip)+position.z*dot(depth,${inland});
      float stepB=span/max(2.,floor(span/17.+.5));
      float surface=normal.y>.5?ledge:position.y*length(instanceMatrix[1].xyz);
      coping=vec4((position.x+.5)*span,surface,stepB,normal.y);
    `);
    shader.fragmentShader=v+'uniform sampler2D yardNoise;uniform float chibaLight;\n'+common+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(chibaLight>.001 && coping.z>=${edgeCap?'1.':'10.'}){
        vec2 st=coping.xy;
        vec2 aa=max(vec2(.003),.62*fwidth(st));
        float post=yardRepeat(st.x-.5*coping.z,coping.z);
        float foot=length(max(vec2(post,abs(st.y-1.))-vec2(.455,.435),vec2(0.)));
        vec4 fine=texture2D(yardNoise,st*.91);
        vec4 dirt=texture2D(yardNoise,st*.18);
        vec4 salt=texture2D(yardNoise,st*.028);
        float cap=step(.5,coping.w);
        float joint=yardBand(yardRepeat(st.x,5.),.018,aa.x);
        float seam=yardBand(st.y-2.84,.018,aa.y);
        float exposure=.97+.49*(fine.a-.5)+.26*(fine.r-.5)+.31*(dirt.a-.5)+.35*(salt.b-.5);
        float scale=1.-${edgeCap?'.13':'.54'}*joint-.34*seam;
        float rust=(1.-smoothstep(.015,.42,foot+.13*(dirt.b-.5)))*cap;
        float wear=clamp(.70+.6*(fine.a-.5)+.52*(dirt.b-.5),.08,.96);
        vec3 cement=diffuseColor.rgb*vec3(.90,.94,1.);
        ${edgeCap?'cement*=.96+.04*wear;':'cement=mix(cement,vec3(.85,.42,.047),cap*wear*yardBand(st.y-.31,.096,aa.y));'}
        cement*=mix(vec3(1.),vec3(.52,.32,.21),rust);
        cement*=1.-.52*(1.-smoothstep(.0,.12,foot))*cap;
        cement*=.78+.22*cap;
        diffuseColor.rgb=mix(diffuseColor.rgb,cement*scale*exposure,chibaLight);
      }
    `);
    ud.shadeChiba?.(shader);
  };
}
