// East +X, south +Z, bow -Z. Wind bearings are meteorological (from).
// Ground motion already includes current and leeway. A stopped ferry
// waiting at a terminal can still carry the previous voyage vector.
export function apparentAir(sim,boat,weather={}){
  const {eye,low}=weather;
  const from=(weather.from??sim.feed?.weather?.from??322)*Math.PI/180;
  const wind=Math.max(0,weather.wind??sim.feed?.weather?.wind??0);
  const h=boat.heading||0,c=Math.cos(h),s=Math.sin(h);
  const own=boat===sim.own;
  const f=own?1:boat.voyage?.arrived||boat.line&&boat.wait>0?0:(boat.giveWayFactor??1);
  const speed=boat.speed||0;
  const vx=own?sim.groundVx:boat.dx,vz=own?sim.groundVz:boat.dz;
  const velocity=Number.isFinite(vx)&&Number.isFinite(vz);
  const east=-wind*Math.sin(from)-f*(velocity?vx:speed*s);
  const south=wind*Math.cos(from)-f*(velocity?vz:-speed*c);
  const ms=Math.hypot(east,south);
  const range=eye?Math.hypot(eye.x-boat.x,eye.y||0,eye.z-boat.z):0;
  const strength=ms/(ms+3.5);
  return {
    x:ms<.001?0:(east*c+south*s)/ms,
    z:ms<.001?1:(-east*s+south*c)/ms,
    ms,strength,time:sim.time||0,range,
    detail:low?0:Math.max(0,Math.min(1,(660-range)/360))
  };
}

// Immutable positions are the flat cloth extending along local +X. The
// first edge remains exactly on the halyard. Use one program across ship
// textures. Per-panel uniforms avoid leaking one ship's wind into another.
export const clothMotion=`
  float q=fly.x;
  float len=q*fly.y;
  float lift=stream.z;
  float billow=0.;
  float fold=0.;
  if(stream.w>0.){
    float phase=clothPhase.x-fly.z-6.75*q;
    billow=stream.w*(.154*sin(phase)+.047*sin(2.17*phase+.8));
    fold=stream.w*.062*cos(phase+.57);
  }
  // A flag attached along a sloping dressing wire hangs deeper than
  // a masthead ensign. Both trail in the same apparent wind.
  float reach=mix(.125,.999,lift)*(1.-.36*fly.w);
  float fall=sqrt(max(0.,1.-reach*reach));
  transformed.x-=len;
  transformed.xz+=len*(stream.xy*reach+vec2(-stream.y,stream.x)*billow);
  transformed.y+=len*(fold-fall)*clothPhase.y;
`;
export function fabric(T,base){
  const mat=base.clone(),stream=new T.Vector4(),phase=new T.Vector2();
  mat.customProgramCacheKey=()=>'halyard-1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stream={value:stream};shader.uniforms.clothPhase={value:phase};
    shader.vertexShader='attribute vec4 fly; uniform vec4 stream; uniform vec2 clothPhase;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+clothMotion);
  };
  // Integrate the phase so a wind change cannot jump the cloth ahead.
  let last,angle=0;
  function update(air,mirror=1,aspect=1){
    const {time,detail,strength}=air;
    if(last==null||time<last)angle=0;
    else angle=(angle+(time-last)*(3.3+6.4*strength))%(Math.PI*200);
    last=time;
    stream.set(air.x*mirror,air.z*mirror,Math.sqrt(strength),detail*strength);
    phase.set(angle,aspect);
  }
  return {mat,update,stream,phase};
}
export function flatPanel(T,geometry){
  const pos=geometry.attributes.position;
  const meta=[];
  for(let i=0;i<pos.count;i++)meta.push(pos.getX(i)+.5,1,0,0);
  geometry.setAttribute('fly',new T.Float32BufferAttribute(meta,4));
  geometry.computeBoundingSphere();geometry.boundingSphere.radius+=2;
  return geometry;
}
