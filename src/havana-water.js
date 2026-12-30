// The coastline mask represents distance to an edge, not charted depth.
// Planar reflection and the shadow map come from the running scene.
function edgeMap(T,project,origin,shore){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1536;
  const g=canvas.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,1536,1536);
  g.scale(.375,.375);g.translate(1950,950);
  g.lineJoin='round';g.lineCap='round';g.beginPath();
  for(const line of shore){
    line.forEach(([lon,lat],i)=>{
      const p=project(lon,lat);
      g[i?'lineTo':'moveTo'](p.x-origin.x,p.z-origin.z);
    });
  }
  for(const r of [154,125,102,84,70,59,50,42,35,29,24,19,15,12,9,7,5,3,1.5]){
    const c=Math.round(255*Math.exp(-r/46));
    g.strokeStyle='rgb('+c+','+Math.round(255*Math.exp(-r/7))+',0)';
    g.lineWidth=2*r;g.stroke();
  }
  const t=new T.CanvasTexture(canvas);t.flipY=false;return t;
}

const coast=`
  vec2 hs=wp.xz-havanaRect.xy;
  float proximity=1.-smoothstep(1950.,4660.,length(hs));
  float slopeCover=smoothstep(.42,.88,n.y);
  if(proximity>.001){
    float eastBank=smoothstep(-78.,38.,hs.x)*smoothstep(-8.,97.,.63*hs.x+193.-hs.y);
    vec3 scrub=mix(vec3(.235,.309,.142),vec3(.55,.566,.276),clamp(.6*a.b+.4*crowns.a,0.,1.));
    scrub*=.86+.35*(b.a-.5)+.52*(crowns.a-.5)+.18*nearRock.r;
    vec3 surface=mix(vec3(.51,.44,.355),vec3(.82,.75,.602),nearRock.a);
    surface*=.71+.31*a.b+.18*nearRock.b;
    vec3 cliff=mix(surface,scrub,slopeCover*smoothstep(3.,13.,wp.y));
    vec3 road=vec3(.558,.508,.424)*(.88+.25*a.a+.1*(nearRock.b-.5));
    vec3 hvLand=mix(road,cliff,eastBank)*(.77+.37*max(0.,sun));
    col=mix(col,hvLand,proximity*(.45+.32*eastBank)*smoothstep(.2,2.3,wp.y));
  }
  float air=d*fogDensity+proximity*d*.00009;
`;
const water=`
  vec2 hv=p-havanaRect.xy;
  vec2 hvUV=(hv+havanaRect.zw)/4096.;
  float hvMask=1.-smoothstep(.43,.50,max(abs(hvUV.x-.5),abs(hvUV.y-.5)));
  vec2 reach=texture2D(havanaEdge,hvUV).rg*hvMask;
  float lee=smoothstep(-70.,920.,hv.y+hv.x*.19);
  float hvNear=1.-smoothstep(2400.,5850.,length(hv));
  vec3 tropic=mix(vec3(.017,.246,.344),vec3(.054,.284,.26),lee);
  tropic=mix(tropic,vec3(.11,.505,.441),reach.r*(.86-.39*lee));
  tropic*=.77+.45*crestLight+.16*(gust.g-.5);
  deep=mix(deep,tropic,.84*hvNear);
  deep*=.9+.2*gust.b;
`;
const contact=`
  if(reach.r>.007){
    vec3 q=(worldToSun*vec4(wp,1.)).xyz;
    float border=max(max(abs(q.x),abs(q.y)),abs(q.z));
    if(uStrength>.001&&border<1.){
      float block=smoothstep(.00007,.0003,q.z*.5+.5-texture2D(uShoreDepth,q.xy*.5+.5).r);
      col*=1.-vec3(.43,.347,.275)*block*uStrength*(1.-smoothstep(.75,1.,border));
    }
    float wash=smoothstep(.41,.79,.34*band.g+.45*chop.a+.24*ripple.b+.32*reach.g);
    float lace=smoothstep(.09,.74,reach.g+.13*(gust.b-.5)+wp.y*.21)*wash;
    col=mix(col,vec3(.83,.92,.892),lace*(.74-.43*lee)*daylight);
  }
  vec2 local=mat2`;

export function havanaWater({T,shore,project,terrain,material,env,scene}){
  const sea=env.water.material,refs=material.uniforms,saved=new Map();
  const map=edgeMap(T,project,terrain.origin,shore);
  // uragaSun owns the sea's depth sampler, strength and light matrix.
  // Re-declaring them breaks WebGL, deleting them also breaks the next port.
  const params={havanaEdge:{value:map},havanaRect:{value:new T.Vector4(terrain.origin.x,terrain.origin.z,1950,950)}};
  Object.assign(sea.uniforms,params);
  refs.havanaRect=params.havanaRect;
  // Keep this port's shaders and textures local to the active voyage.
  function install(m,s){saved.set(m,m.fragmentShader);m.fragmentShader=s;m.needsUpdate=true;}
  install(material,'uniform vec4 havanaRect;\n'+material.fragmentShader.replace('float air=d*fogDensity;',coast));
  install(sea,'uniform sampler2D havanaEdge;uniform vec4 havanaRect;\n'+
    sea.fragmentShader.replace('deep*=.9+.2*gust.b;',water)
    .replace('vec2 local=mat2',contact)
    .replace('obscured*intact','obscured*mix(intact,.89,hvNear)')
    .replace('float reflectedFraction=clamp(.048+.87*fres','float reflectedFraction=clamp(.048+(.87-.06*hvNear)*fres+.18*hvNear*obscured'));
  for(const obj of scene.children){
    if(!obj.userData.isWake||saved.has(obj.material))continue;
    const m=obj.material;
    install(m,m.fragmentShader.replace('smoothstep(.01,.69,trail)','smoothstep(.0,.47,trail)')
      .replace('run*churn+bow*wing*.78+shoulder*.82','run*churn*(.6+.6*t.b)+bow*wing*.85+shoulder*.65')
      .replace('.49*bubbles','.32*bubbles').replace('.24,1.,trail','.13,.79,trail'));
  }
  return {dispose(){
    for(const [m,frag] of saved){m.fragmentShader=frag;m.needsUpdate=true;}
    for(const k of Object.keys(params))delete sea.uniforms[k];
    delete refs.havanaRect;
    map.dispose();
  }};
}
