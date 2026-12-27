import * as T from 'three';
import yoko from '../data/yokosuka-photo.json' with {type:'json'};
import {addMarks} from './marks.js';
import {clamp} from './simulation.js';

// A seamless, seeded height field. RG stores slopes and BA carries two
// noise bands used for glints, shore colours, sky and propeller wash.
function makeSurfaceTexture() {
  const size=512, n=size*size;
  const h=new Float32Array(n), bytes=new Uint8Array(n*4);
  let seed=33101;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let f=4;f<=128;f*=2) {
    const g=Float32Array.from({length:f*f},rand);
    const a=(x,y)=>g[(x%f)+(y%f)*f];
    const smooth=t=>t*t*(3-2*t);
    for(let j=0;j<n;j++) {
      const x=j%size*f/size, y=Math.floor(j/size)*f/size, i=x|0,k=y|0;
      const u=smooth(x-i),v=smooth(y-k);
      const value=(a(i,k)*(1-u)+a(i+1,k)*u)*(1-v)+(a(i,k+1)*(1-u)+a(i+1,k+1)*u)*v;
      h[j]+=value*Math.pow(4/f,0.84);
      if(f===4) bytes[j*4+2]=value*106;
      if(f===8 || f===16) bytes[j*4+2]+=value*(f===8?85:63);
      if(f===32) bytes[j*4+3]=value*140;
      if(f===64 || f===128) bytes[j*4+3]+=value*(f===64?67:46);
    }
  }
  for(let j=0;j<n;j++) {
    const i=j%size;
    // Slopes are per unit of water surface, not per texel.
    const gain=1660*size/256;
    bytes[4*j]=clamp(127.5+(h[j-i+(i+1)%size]-h[j-i+(i+size-1)%size])*gain,0,255);
    bytes[4*j+1]=clamp(127.5+(h[(j+size)%n]-h[(j+n-size)%n])*gain,0,255);
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true; tex.anisotropy=8; tex.needsUpdate=true;
  return tex;
}

// Integer wave vectors make a periodic narrow-band surface. The two slope
// channels, elevation and curvature refer to the SAME crests. A lookup table
// avoids trigonometry in the per-pixel loop. Built once, never per frame.
function waveTile(){
  const size=512,n=size*size, h=new Float32Array(n*4), bytes=new Uint8Array(n*4);
  let seed=70223;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sin=Float32Array.from({length:size},(_,i)=>Math.sin(i*2*Math.PI/size));
  for(let j=0;j<72;j++){
    const dir=(random()+random()-1)*1.72,f=5+random()*11;
    const x=Math.round(f*Math.sin(dir)),z=Math.round(f*Math.cos(dir));
    const phase=Math.floor(random()*size), amplitude=(.55+.45*random())/f;
    for(let v=0,i=0;v<size;v++){
      for(let u=0,t=phase+z*v;u<size;u++,i+=4,t+=x){
        const grad=-sin[(t+size/4)&(size-1)]*amplitude,rise=sin[t&(size-1)]*amplitude;
        h[i]+=grad*x;h[i+1]+=grad*z;h[i+2]+=rise;h[i+3]+=rise*(x*x+z*z);
      }
    }
  }
  for(let c=0;c<4;c++){
    let e=0;
    for(let i=c;i<h.length;i+=4)e+=h[i]*h[i];
    const k=43*Math.sqrt(n/e);
    for(let i=c;i<h.length;i+=4)bytes[i]=clamp(Math.round(127.5+h[i]*k),0,255);
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=8;tex.needsUpdate=true;
  return tex;
}

// A visual tint based on proximity to mapped coastlines, not bathymetry.
function shoreTint({bounds:[west,north,east,south],polygons}){
  const width=512,height=Math.round(width*(south-north)/(east-west));
  const data=new Uint8Array(width*height),scale=width/(east-west);
  for(const ring of polygons){
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring){
      const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*scale));
      for(let k=0;k<steps;k++){
        const px=Math.floor((x+(u-x)*k/steps-west)*scale),py=Math.floor((z+(v-z)*k/steps-north)*scale);
        if(px>=0&&px<width&&py>=0&&py<height)data[px+py*width]=255;
      }
      x=u;z=v;
    }
  }
  for(const sign of [1,-1]){
    const row=width*sign;
    for(let k=0;k<data.length;k++){
      const i=sign===1?k:data.length-1-k,x=i%width;
      if(i-row<0||i-row>=data.length||x===0||x===width-1)continue;
      data[i]=Math.max(data[i],data[i-sign]-16,data[i-row]-16,
        data[i-row-1]-23,data[i-row+1]-23);
    }
  }
  const tex=new T.DataTexture(data,width,height,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

const vertex=`
varying vec3 wp;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`;

// Each wave is [length, amplitude, bearing of travel, phase]. Use the
// same deep-water dispersion and phase for the hull, surface and wake.
const waves=[[24,.092,142,1.2],[13.8,.063,119,2.6],[8.1,.039,166,-1.1],[5.3,.021,87,0]].map(
  ([wavelength,a,deg,phase])=>{
    const k=2*Math.PI/wavelength, direction=deg*Math.PI/180;
    return {a,x:k*Math.sin(direction),z:-k*Math.cos(direction),omega:Math.sqrt(9.81*k),phase};
  });
const coefficients=key=>'vec4('+waves.map(w=>w[key].toFixed(9)).join(',')+')';
// Wind speed in m/s drives the whole sea state: swell height here, chop,
// whitecaps and reflection roughness in the fragment shader. Default 8 m/s
// preserves the original hull motion. Set via env.setWind(ms) or
// a ?wind= URL parameter in the fixed scenario.
// Four times the RMS elevation of the short-wave bands. Extra energy
// belongs to longer swell, not ever-steeper ripples beneath a small boat.
const bandHeight=Math.sqrt(8*waves.reduce((sum,w)=>sum+w.a*w.a,0));
export const swell=`
uniform float time;
uniform float swellGain;
uniform vec4 longWave;
uniform vec2 waveOrigin;
vec3 surface(vec2 p) {
  const vec4 kx=${coefficients('x')}, kz=${coefficients('z')};
  const vec4 amp=${coefficients('a')}, omega=${coefficients('omega')};
  vec4 angle=p.x*kx+p.y*kz-time*omega+${coefficients('phase')};
  vec4 gradient=-amp*cos(angle);
  vec3 wave=vec3(dot(gradient,kx),dot(amp,sin(angle)),dot(gradient,kz))
    *swellGain;
  if(longWave.z>0.){
    float a=dot(p,longWave.xy)-time*longWave.w;
    wave.y+=longWave.z*sin(a);
    wave.xz-=longWave.xy*longWave.z*cos(a);
  }
  // The outer mesh has coarser cells. Suppress the short waves before
  // their wavelengths fall below the sampling limit.
  return wave*(1.-smoothstep(46.,103.,length(p-waveOrigin)));
}`;
const seaVertex=`
${swell}
varying vec3 wp;
varying vec2 normalSlope;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  vec3 wave=surface(wp.xz);
  wp.y+=wave.y;
  normalSlope=wave.xz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`;

// The vessel samples the wave over its waterline. Filtering the spectrum
// by the hull dimensions prevents a short ripple pitching a large ship.
function hullMotion(x,z,time,length,heading,gain,long) {
  const sn=Math.sin(heading), cs=Math.cos(heading);
  const beam=Math.max(2.4,length*.145);
  let y=0,pitch=0,roll=0;
  for(let i=0;i<waves.length+Number(long.z>0);i++) {
    const w=waves[i],kx=w?w.x:long.x,kz=w?w.z:long.y;
    const phase=kx*x+kz*z-(w?w.omega:long.w)*time+(w?w.phase:0);
    const forward=kx*sn-kz*cs, right=kx*cs+kz*sn;
    const attenuation=1/(1+(forward*length*.20)**2+(right*beam*.24)**2);
    const rise=(w?w.a*gain:long.z)*attenuation;
    y+=Math.sin(phase)*rise;
    const gradient=Math.cos(phase)*rise;
    pitch+=gradient*forward;
    roll+=gradient*right;
  }
  const damp=Math.min(1,Math.sqrt(12/length));
  return {y:y*damp,pitch:pitch*damp*.72,roll:roll*damp*.63};
}

// Sky and water share a horizon colour even when the reflection texture
// contains no geometry. Existing sky/sea colours remain intact by day.
const atmosphere=`
uniform float daylight;
uniform float veil,shower;
uniform vec3 weatherFog,solarDir;
vec3 skyLight(vec3 base,float rise,float cloud,float overcast){
  float low=exp(-7.*rise);
  vec3 night=mix(vec3(.016,.034,.073),vec3(.147,.191,.251),low);
  night+=vec3(.046,.039,.042)*cloud*(.6+overcast*.4);
  float twilight=4.*daylight*(1.-daylight);
  vec3 twilightGlow=vec3(.29,.096,.024)*low*(1.-.78*overcast);
  vec3 light=mix(night,base,daylight*(.65+.35*daylight))+twilightGlow*twilight;
  return mix(light,weatherFog,veil*(.46+.54*low));
}`;
const sky=`
${atmosphere}
uniform float cloudCover;
varying vec3 wp;
uniform sampler2D tex;
uniform float time;
void main() {
  vec3 view=normalize(wp-cameraPosition);
  float rise=max(0.,view.y);
  vec3 col=mix(vec3(.882,.937,.962),vec3(.114,.473,.793),1.-exp(-5.4*rise));
  vec2 q=view.xz/(rise+.072)*vec2(.109,.154)+vec2(.27,-.48)+vec2(.00015,-.00008)*time;
  const mat2 turn=mat2(.8,-.6,.6,.8);
  vec4 bank=texture2D(tex,q);
  vec2 detail=turn*q*2.64+(bank.rg-.5)*.034;
  vec4 puffs=texture2D(tex,detail);
  vec4 fine=texture2D(tex,turn*detail*2.45);
  float cloud=bank.b*.55+puffs.b*.29+fine.b*.12+bank.a*.04;
  float shade=texture2D(tex,q+vec2(-.007,-.013)).b*.67+
              texture2D(tex,detail+vec2(-.017,-.012)).b*.33;
  float cover=cloudCover-.5;
  float opacity=smoothstep(.493,.636,cloud+cover*.38)*smoothstep(.0,.095,cloudCover)*smoothstep(.012,.099,rise);
  float lit=clamp(.56+(cloud-shade)*2.6+(fine.a-.5)*.27,.0,1.);
  vec3 vapour=mix(vec3(.708,.79,.87),vec3(1.05,1.037,1.),lit);
  float overcast=smoothstep(.5,1.,cloudCover);
  col=mix(col,vapour,opacity*.91);
  col=mix(col,vec3(.62,.702,.75)*(.93+.135*lit),overcast*.76);
  float sun=max(dot(view,solarDir),0.);
  col=skyLight(col,rise,opacity,overcast);
  col+=smoothstep(.5,1.,daylight)*(1.-veil)*(1.-.96*overcast)*vec3(1.,.895,.71)*(.145*pow(sun,11.)+.58*pow(sun,280.)+.72*smoothstep(.99969,.99991,sun));
  gl_FragColor=vec4(col,1.);
}`;

const sea=`
${atmosphere}
uniform sampler2D tex, spectral, shore;
uniform sampler2D mirror;
uniform float mirrorOn;
uniform vec2 viewport;
uniform float time;
uniform vec4 hull;
uniform vec4 extent;
uniform vec2 hullSize;
uniform float wind;
uniform float waveHeight,extraHaze;
uniform float cloudCover;
varying vec3 wp;
varying vec2 normalSlope;
void main() {
  vec3 eye=cameraPosition-wp;
  float d=length(eye);
  vec3 v=eye/d;
  vec2 p=wp.xz;
  float rough=clamp(max(wind/16.,waveHeight*.58),0.,1.);
  float overcast=smoothstep(.5,1.,cloudCover);
  vec3 sun=solarDir;

  // Four dispersive bands of travelling crests, from roughly 19 m
  // wavelength down to capillary-scale ripples. A second spreading
  // direction and a slow gust field remove the repeating grid.
  mat2 w=mat2(.819,-.574,.574,.819);
  mat2 c=mat2(.98,.199,-.199,.98);
  vec2 q=p*w, q2=p*c;
  vec4 gust=texture2D(tex,q*.00087-time*vec2(.00015,.0019));
  vec2 shift=vec2(.022,1.)*time*(.68+.50*rough);
  vec4 swell=texture2D(spectral,(q-shift*5.39)/191.+gust.rg*.047);
  vec4 band=texture2D(spectral,(q2-shift*2.69)/46.+swell.rg*.029);
  vec4 chop=texture2D(spectral,(q-shift*1.19)/9.4+band.rg*.025);
  vec4 ripple=texture2D(tex,(q2-shift*.42)*vec2(.145,.217)+chop.rg*.023);
  float energy=(.095+1.48*rough)*(.68+.64*gust.b);
  vec2 slope=normalSlope+
      (w*((swell.rg-.5)*vec2(.22,.40)+(chop.rg-.5)*vec2(.27,.42))+
       c*((band.rg-.5)*vec2(.24,.38)+(ripple.rg-.5)*vec2(.166,.195)))*energy;
  // Close-range rain strikes interrupt the mirror even on windless water.
  float flecks=0.;
  if(shower>.001&&d<88.){
    vec4 impact=texture2D(tex,p*.075+time*vec2(.33,.19));
    float wet=shower*(1.-smoothstep(14.,88.,d));
    slope+=(impact.rg-.5)*wet*.23;
    flecks=wet*smoothstep(.70,.86,impact.a*.7+ripple.a*.3);
  }
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 r=reflect(-v,n);
  float facing=clamp(dot(n,v),.0,1.);
  float fres=.021+.979*pow(1.-facing,5.);
  // Slopes beneath a pixel mix the reflected sky with the body colour.
  float unresolved=smoothstep(260.,3400.,d);
  fres=mix(fres,.54,unresolved*rough*.73);
  float elevation=.45*swell.b+.34*band.b+.21*chop.b;
  float crestLight=clamp(.48+(elevation-.5)*1.67+wp.y*.74,0.,1.);
  vec2 geo=(p-extent.xy)/(extent.zw-extent.xy);
  float littoral=extent.x>50000.?0.:texture2D(shore,geo).r;
  vec3 deep=mix(vec3(.025,.158,.241),vec3(.073,.328,.374),crestLight);
  deep=mix(deep,vec3(.145,.39,.377),littoral*littoral*(.54+.25*gust.a));
  deep*=.9+.2*gust.b;
  deep=mix(deep,vec3(.118,.239,.261),.43*rough*rough+.24*overcast);
  deep*=mix(vec3(.11,.149,.224),vec3(1.),daylight);
  // Clouded skylight reflected by facets, using the sky's own UV basis.
  float rise=clamp(abs(r.y),0.,1.);
  vec2 skyUV=r.xz/(rise+.072)*vec2(.109,.154)+vec2(.27,-.48)+vec2(.00015,-.00008)*time;
  float cloud=texture2D(tex,skyUV).b;
  vec3 reflectedSky=mix(vec3(.811,.884,.946),vec3(.148,.435,.708),1.-exp(-4.75*rise));
  reflectedSky=mix(reflectedSky,vec3(.855,.901,.943),
    .47*smoothstep(.46,.68,cloud+(cloudCover-.5)*.4)*smoothstep(.04,.38,cloudCover));
  vec3 reflection=mix(reflectedSky,vec3(.56,.649,.697),overcast*.85);
  reflection=skyLight(reflection,rise,cloud,overcast);
  if(mirrorOn>.5) {
    vec2 screen=gl_FragCoord.xy/viewport;
    vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
    vec2 distortion=vec2(tilt.x,tilt.z)*vec2(.047,.153)*(.52+.48*fres);
    vec2 uv=vec2(screen.x,1.-screen.y)+distortion;
    vec4 reflected=texture2D(mirror,clamp(uv,.002,.998));
    vec2 edge=min(uv,1.-uv);
    float mask=smoothstep(0.,.016,min(edge.x,edge.y))*reflected.a;
    vec3 ship=sqrt(max(vec3(0.),reflected.rgb))*vec3(.845,.928,.98);
    reflection=mix(reflection,ship,mask*.96);
  }
  // Blend approximate linear intensities to keep shadowed facets deep
  // and the skylight glancing highlights bright without cyan saturation.
  float reflectedFraction=clamp(.048+.87*fres,0.,.95);
  vec3 col=sqrt(mix(deep*deep,reflection*reflection,reflectedFraction));
  float transmitted=pow(max(dot(v,-sun),0.),2.)*smoothstep(.46,.92,crestLight);
  col+=vec3(.007,.095,.078)*transmitted*(.30+.76*rough)*daylight;
  float shine=clamp(dot(r,sun),0.,1.);
  float glitter=.058*pow(shine,mix(50.,22.,rough))+.33*pow(shine,mix(560.,158.,rough))
              +1.07*pow(shine,mix(3100.,820.,rough));
  col+=smoothstep(.5,1.,daylight)*(1.-veil)*(1.-.91*overcast)*vec3(1.,.939,.811)*glitter;
  // White water forms on compressed crests and breaks into short patches,
  // becoming visible around 6 m/s. Coarse mip levels suppress far sparkle.
  float breaking=max(smoothstep(5.6,11.2,wind),smoothstep(.48,1.55,waveHeight));
  float ridge=.51*band.a+.26*chop.a+.23*swell.b+(ripple.b-.5)*.17;
  float caps=smoothstep(.844-.186*rough,.94-.182*rough,ridge)
     +.61*smoothstep(.92-.16*rough,1.02-.14*rough,.54*swell.a+.46*band.b+wp.y*.12);
  float foam=clamp(caps*breaking*(.66+.46*ripple.a)+flecks*.47,0.,.91);
  col=mix(col,mix(vec3(.19,.26,.336),vec3(.847,.925,.945),daylight),foam*(1.-.42*overcast));
  vec2 local=mat2(hull.z,-hull.w,hull.w,hull.z)*(p-hull.xy);
  vec2 footprint=local/hullSize+vec2(-.055,.024)+slope*.126;
  float shade=length(footprint/vec2(.772,.651));
  col*=.51+.49*smoothstep(.45,1.24,shade);
  float air=d/(1.+cameraPosition.y*.00135);
  vec3 horizon=mix(vec3(.765,.86,.919),vec3(.632,.707,.754),overcast);
  col=mix(col,skyLight(horizon,.025,0.,overcast),1.-exp(-air*.00021));
  if(extraHaze>0.)col=mix(col,weatherFog,1.-exp(-air*extraHaze));
  vec2 coverage=min(wp.xz-extent.xy,extent.zw-wp.xz);
  float outside=(1.-smoothstep(-40.,40.,min(coverage.x,coverage.y)))*smoothstep(5000.,12000.,cameraPosition.y);
  col=mix(col,vec3(.041,.117,.172),outside);
  gl_FragColor=vec4(col,1.);
}`;

const landVertex=`
varying vec3 wp, norm;
void main(){
  norm=normal;
  wp=position;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position+modelMatrix[3].xyz-cameraPosition),1.);
}`;
const landFragment=`
varying vec3 wp,norm;
uniform float daylight;
uniform sampler2D tex;
uniform sampler2D quayShade;
  uniform sampler2D yokoImage;
  uniform float yokoReady;
uniform float cloudCover;
uniform float fogDensity;
uniform float veil;
uniform vec3 weatherFog,solarDir;
void main(){
  float d=length(wp-cameraPosition);
  vec3 n=normalize(norm);
  float sun=dot(n,solarDir);
  mat2 twist=mat2(.842,.539,-.539,.842);
  vec2 uv=wp.xz+75.*(texture2D(tex,twist*wp.xz*.000087).xy-.5);
  vec4 a=.55*texture2D(tex,uv*.002)+.45*texture2D(tex,twist*uv*.0033);
  vec4 b=.5*texture2D(tex,uv*.00038)+.5*texture2D(tex,twist*uv*.00062);
  // Keep steep faces textured even when a horizontal view compresses
  // the planar UVs of the hills behind them.
  vec2 q=vec2(wp.x+.71*wp.z,wp.y);
  vec4 nearRock=texture2D(tex,q*.032);
  vec4 crowns=texture2D(tex,(wp.xz+vec2(.51,-.87)*wp.y)*.0055);
  float foliage=clamp(.46+(b.b-.5)*.96+(a.b-.5)*.64+(crowns.a-.5)*.47,0.,1.);
  vec3 forest=mix(vec3(.053,.133,.112),vec3(.425,.513,.246),foliage*foliage);
  forest*=.89+.18*dot(crowns.rg,vec2(.5,.72))+.58*(crowns.a-.5);
  vec3 rock=mix(vec3(.285,.284,.267),vec3(.813,.77,.641),a.b);
  rock*=.68+.38*nearRock.a+.26*nearRock.b;
  float veg=smoothstep(3.,8.+a.b*6.,wp.y)*smoothstep(.38,.85,n.y);
  vec3 col=mix(rock,forest,veg);
  float overcast=smoothstep(.55,1.,cloudCover);
  col*=.674+mix(sun,.4,overcast)*.53+(a.a-.5)*.66+(b.a-.5)*.32;
  // Water staining and a pale coping on the existing OSM vertical edge.
  if(wp.y<2.11 && abs(n.y)<.08){
    float wet=1.-smoothstep(.23,.48,wp.y-(nearRock.b-.5)*.34);
    col=mix(col,vec3(.132,.182,.166),wet*.83);
    col+=.164*smoothstep(1.86,2.09,wp.y);
  }
  vec2 portUV=(wp.xz-vec2(-15851.6845703125,-10462.32155943433))/vec2(10997.314453125,8459.111939209144);
  if(yokoReady>.5 && n.y>.22 && min(portUV.x,portUV.y)>0. && max(portUV.x,portUV.y)<1.){
    vec3 photo=texture2D(yokoImage,portUV).rgb;
    float fade=smoothstep(0.,.025,min(min(portUV.x,portUV.y),min(1.-portUV.x,1.-portUV.y)));
    col=mix(col,photo*(.78+.32*max(n.y,0.)),.82*fade*smoothstep(.22,.64,n.y));
  }
  float air=d*fogDensity;
  float aerial=1.-exp(-air*(.47+.27*air));
  vec2 quayUV=(wp.xz+vec2(3100.,51500.))/12288.;
  if(all(greaterThan(quayUV,vec2(0.)))&&all(lessThan(quayUV,vec2(1.)))){
    float shadow=texture2D(quayShade,quayUV).r;
    col*=1.-vec3(.46,.39,.31)*shadow*(1.-.7*overcast);
  }
  col*=mix(vec3(.108,.156,.244),vec3(1.),daylight);
  vec3 fogTint=mix(mix(vec3(.089,.136,.192),vec3(.69,.818,.91),daylight),weatherFog,veil);
  col=mix(col,fogTint,mix(aerial,1.-exp(-air*air),veil));
  // The reflection pass stores linear colour in its render target.
  if(cameraPosition.y<0.) col*=col;
  gl_FragColor=vec4(col,1.);
}`;

export function environment(scene,terrain,coast) {
  const raw=typeof location==='undefined'?null:new URLSearchParams(location.search).get('wind');
  const param=raw?.trim()?Number(raw):NaN;
  let windSpeed=Number.isFinite(param)&&param>=0?clamp(param,0,30):8;
  const uniforms={
    tex:{value:makeSurfaceTexture()},spectral:{value:waveTile()},shore:{value:shoreTint(coast)},
    time:{value:0},hull:{value:new T.Vector4()},
    hullSize:{value:new T.Vector2(3.1,10)},mirror:{value:null},mirrorOn:{value:0},
    viewport:{value:new T.Vector2(1,1)},cloudCover:{value:.5},wind:{value:windSpeed},waveOrigin:{value:new T.Vector2()},
    swellGain:{value:1},longWave:{value:new T.Vector4(0,0,0,0)},waveHeight:{value:0},
    veil:{value:0},shower:{value:0},weatherFog:{value:new T.Vector3()},extraHaze:{value:0}
  };
  uniforms.extent={value:new T.Vector4(...coast.bounds)};
  uniforms.solarDir={value:new T.Vector3(0,.5,.866)};
  uniforms.daylight=scene.userData.daylight={value:1};
  const skyBox=new T.Mesh(new T.SphereGeometry(28100,32,20),
    new T.ShaderMaterial({vertexShader:vertex,fragmentShader:sky,uniforms,side:T.BackSide,depthWrite:false}));
  skyBox.renderOrder=-10;
  // Keep dense geometry in the first few wave periods, then increase cell
  // size smoothly all the way to the horizon. Distances are in metres.
  const sheet=new T.PlaneGeometry(2,2,206,206);
  const grid=sheet.getAttribute('position');
  function stretch(x) {
    const k=Math.abs(x)*103, t=Math.max(0,k-45),u=Math.max(0,k-84);
    return Math.sign(x)*(.70*k+.017*t*t+29407*(u/19)**5);
  }
  for(let i=0;i<grid.count;i++) grid.setXY(i,stretch(grid.getX(i)),stretch(grid.getY(i)));
  const water=new T.Mesh(sheet,
    new T.ShaderMaterial({vertexShader:seaVertex,fragmentShader:sea,uniforms}));
  water.rotation.x=-Math.PI/2;
  scene.add(skyBox,water);

  const geo=new T.BufferGeometry();
  const xyz=terrain.positions.slice(), indices=terrain.indices.slice();
  for(let i=1;i<xyz.length;i+=3) xyz[i]=2.1+xyz[i]*1.48;
  for(const ring of coast.polygons) {
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring) {
      const j=xyz.length/3;
      xyz.push(x,2.1,z, u,2.1,v, u,-2,v, x,-2,z);
      indices.push(j,j+1,j+2,j+2,j+3,j);
      x=u;z=v;
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const yokoReady={value:0},yokoImage={value:typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(yoko.photo,()=>{yokoReady.value=1;})};
  yokoImage.value.flipY=false;yokoImage.value.colorSpace=T.SRGBColorSpace;
  const quayShade=scene.userData.quayShade={value:null};
  const land=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:landVertex,fragmentShader:landFragment,
    uniforms:{...uniforms,quayShade,yokoReady,yokoImage,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide}));
  scene.add(land);
  const lightY=addMarks(scene,land);
  // Single entry point for weather/UI wiring: m/s, clamped to 0..30.
  function setWind(ms,wave=null,from=null) {
    windSpeed=clamp(Number(ms)||0,0,30);
    uniforms.wind.value=windSpeed;
    const measured=Number.isFinite(wave)&&wave>=0;
    const height=measured?clamp(wave,0,4):0;
    uniforms.waveHeight.value=height;
    const gain=measured?clamp(height/bandHeight,.12,2.1):clamp(.25+windSpeed*.094,.25,2.2);
    uniforms.swellGain.value=gain;
    const amplitude=Math.sqrt(Math.max(0,height*height-(bandHeight*gain)**2)/8);
    const toward=((from??322)+180)*Math.PI/180,k=2*Math.PI/(35+height*12);
    uniforms.longWave.value.set(k*Math.sin(toward),-k*Math.cos(toward),amplitude,Math.sqrt(9.81*k));
    return windSpeed;
  }
  setWind(windSpeed);
  function motion(x,z,time,length,heading){
    return hullMotion(x,z,time,length,heading,uniforms.swellGain.value,uniforms.longWave.value);
  }
  function setDaylight(day){
    return uniforms.daylight.value=Number.isFinite(day)?clamp(day,0,1):1;
  }
  return {uniforms,lightY,skyBox,water,land,motion,setWind,setDaylight,windOverride:Number.isFinite(param)&&param>=0?windSpeed:null,get wind(){return windSpeed;},
    update(camera,b,time) {
    skyBox.position.copy(camera.position);
    // Keep the fine grid at the hull in chase view, even for the 150 m escort.
    // A close bridge view and a high chart view follow the camera instead.
    const range=Math.hypot(camera.position.x-b.x,camera.position.z-b.z);
    const atHull=range>74&&range<1200;
    water.position.set(atHull?b.x:camera.position.x,0,atHull?b.z:camera.position.z);
    uniforms.waveOrigin.value.set(water.position.x,water.position.z);
    uniforms.time.value=time;
    uniforms.hull.value.set(b.x,b.z,Math.cos(b.heading),Math.sin(b.heading));
    uniforms.hullSize.value.set(b.spec.beam,b.spec.length);
  }};
}

// A strip in world coordinates follows the path already travelled. UVs
// expand with distance astern, retaining a curved wake through a turn.
const foamFragment=`
uniform sampler2D tex;
uniform float daylight;
uniform float extraHaze;
uniform float time,drive;
uniform vec3 dimensions;
varying vec2 st;
varying vec3 wp;
float bell(float x){return exp(-x*x);}
void main() {
  float beam=dimensions.x, len=dimensions.y, aft=st.y*dimensions.z;
  float section=aft/len;
  vec2 uv=wp.xz*(.23/sqrt(beam));
  vec4 t=texture2D(tex,uv*.36+time*vec2(.016,.006));
  vec4 n=texture2D(tex,uv*1.44+t.rg*.039-time*.029);
  vec4 detail=texture2D(tex,uv*3.2+n.rg*.019+time*.033);
  float f=t.a*.21+n.a*.23+n.b*.27+detail.a*.15+detail.b*.14;
  float width=.61*beam+.26*aft;
  float stern=max(0.,aft-.955*len);
  // Metre-scale wakes so a long vessel does not produce two straight
  // uniformly white rails. The bow front fans out and loses energy aft.
  float x=abs(st.x*width+beam*(.13*(t.b-.5)+.066*(n.r-.5))+
      (.014*aft)*(t.r-.5));
  float age=clamp(st.y,0.,1.);
  float crest=.53*beam*smoothstep(.01,.245,section)+.204*max(0.,aft-.171*len);
  float fringe=.071*beam+.010*aft;
  float wing=bell((x-crest)/fringe)+.52*bell((x-crest+.21*beam+.031*aft)/fringe)
      +.23*bell((x-crest+.37*beam+.052*aft)/fringe);
  float bow=smoothstep(.015,.14,section)*(1.-smoothstep(.065,.69,age));
  float rail=.53*beam*smoothstep(.0,.26,section);
  float shoulder=bell((x-rail)/(.113*beam))*smoothstep(.0,.16,section)
    *(1.-smoothstep(.32,1.23,section));
  // Two dense propeller plumes, with a ribbon of aerated water that
  // persists and widens after the surface bubbles have dispersed.
  float onset=smoothstep(.81,.97,section);
  float spread=.174*beam+.049*stern;
  float screw=beam*(.204+.053*sin(stern*.39+time*1.5))*smoothstep(4.,9.,beam);
  float churn=bell((x-screw)/spread)*.69+.30*bell(x/(spread*1.6));
  float wash=bell(x/(.522*beam+.071*stern));
  float froth=onset*churn*(1.-smoothstep(.04,.72,age))+bow*wing*.68+shoulder*.78;
  float bubbles=onset*wash*(1.-smoothstep(.35,.96,age));
  float airy=clamp(.42*bubbles+.26*bow*wing+.22*shoulder,0.,1.);
  float lather=smoothstep(.08,1.24,froth*(.68+.55*t.b)+(f-.49)*3.36)*min(1.,froth*3.1);
  float alpha=clamp(airy+lather,.0,.98)*(1.-smoothstep(.9,1.,abs(st.x)))*
    smoothstep(.0,.046,section)*(1.-smoothstep(.78,1.,age))*drive;
  vec3 foam=mix(vec3(.165,.589,.61),vec3(.97,.994,1.),clamp(lather*1.15+detail.b*.23,0.,1.));
  foam*=mix(vec3(.21,.283,.36),vec3(1.),daylight);
  gl_FragColor=vec4(foam,alpha*exp(-length(wp-cameraPosition)*extraHaze));
}`;
export function wake(scene,uniforms,segments=70) {
  const across=segments>36?8:4, stride=across+1;
  const g=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array((segments+1)*stride*3),3);
  const uv=[],indices=[];
  for(let i=0;i<=segments;i++){
    for(let j=0;j<stride;j++){
      uv.push(2*j/across-1,i/segments);
      const k=i*stride+j;
      if(i>0&&j<across) indices.push(k-stride,k-stride+1,k,k,k-stride+1,k+1);
    }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',pos);g.setIndex(indices);
  const drive={value:1},dimensions={value:new T.Vector3()};
  const mat=new T.ShaderMaterial({uniforms:{...uniforms,drive,dimensions},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`${swell}
      varying vec2 st; varying vec3 wp;
      uniform vec3 dimensions;
      void main(){
        st=uv;wp=position;
        wp.y+=surface(wp.xz).y+min(.092,dimensions.y*.00085);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
      }`,
    fragmentShader:foamFragment});
  const ribbon=new T.Mesh(g,mat); ribbon.frustumCulled=false;
  ribbon.userData.isWake=true;
  mat.forceSinglePass=true;
  scene.add(ribbon);
  let track=[],last=0,previous;
  return function update(b,time,show=true){
    ribbon.visible=show && Math.abs(b.speed)*(b.giveWayFactor??1)>.18;
    if(!ribbon.visible) {track=[];return;}
    drive.value=Math.min(1,Math.abs(b.speed)*(b.giveWayFactor??1)/Math.max(4,Math.sqrt(b.spec.length)*.55));
    const {length:l,beam:w}=b.spec, step=Math.min(8.6*l,440+1.1*l)/segments;
    dimensions.value.set(w,l,step*segments);
    const h=b.heading+(b.speed<0?Math.PI:0), c=Math.cos(h),s=Math.sin(h);
    const tip={x:b.x+l*.481*s,z:b.z-l*.481*c,c,s};
    if(!track.length||time<last||b!==previous||Math.hypot(track[0].x-tip.x,track[0].z-tip.z)>step*segments){
      track=Array.from({length:segments+2},(_,i)=>({...tip,x:tip.x-i*s*step,z:tip.z+i*c*step}));
    }
    last=time;previous=b;
    let d=Math.hypot(track[0].x-tip.x,track[0].z-tip.z);
    while(d>=step) {
      const a=track[0];
      track.unshift({x:a.x+(tip.x-a.x)*step/d,z:a.z+(tip.z-a.z)*step/d,c,s});
      track.pop();d-=step;
    }
    const f=d/step;
    for(let i=0;i<=segments;i++) {
      const m=track[i],n=track[Math.max(0,i-1)];
      const x=i?m.x+(n.x-m.x)*f:tip.x,z=i?m.z+(n.z-m.z)*f:tip.z;
      const width=.61*w+step*i*.26;
      for(let j=0;j<stride;j++){
        const offset=width*(2*j/across-1);
        pos.setXYZ(i*stride+j,x+offset*m.c,.057,z+offset*m.s);
      }
    }
    pos.needsUpdate=true;
  };
}
