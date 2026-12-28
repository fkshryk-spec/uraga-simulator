import * as T from 'three';
import {starCatalog} from './star-catalog.js';
import {celestial,horizontal} from './celestial.js';
import {skyGlow,nightVisibility} from './sky-visibility.js';

// Milky Way intensity is an illustration in Galactic coordinates, anchored
// to the J2000 pole and Galactic centre. Dust structure is not a sky survey.
export const skyBodies=`
  float moon=length(view-moonDir);
  float clearAir=(1.-veil)*(1.-opacity)*(1.-overcast*.84)*(1.-.93*deck);
  float night=(1.-daylight)*clearAir*smoothstep(0.,.095,rise);
  col+=glow*vec3(.122,.086,.058)*exp(-rise*3.4)*(1.-daylight)*(1.-.65*veil);
  float dusk=(1.-smoothstep(.018,.225,abs(sunVector.y)))*(1.-daylight)*(1.-veil)*clearAir;
  float azimuthGlow=pow(max(0.,dot(view.xz,sunVector.xz)),5.);
  col+=dusk*(vec3(.042,.068,.133)*exp(-rise*2.8)+vec3(.45,.20,.074)*azimuthGlow*exp(-rise*8.));
  float latitude=dot(view,galPole);
  if(galaxy>.002 && abs(latitude)<.53 && night>.001){
    vec3 gal=vec3(dot(view,galCentre),latitude,dot(view,cross(galPole,galCentre)));
    vec2 p=vec2(gal.x*.85+gal.z*.41+gal.y*.11,gal.y*.85+gal.z*.15);
    float mottling=texture2D(tex,p*.84).b*.54+texture2D(tex,p*3.9).b*.3+texture2D(tex,p*14.).b*.16;
    float ridge=latitude+.076*(mottling-.5);
    float dust=1.-.78*exp(-ridge*ridge*760.)*smoothstep(.26,.68,mottling);
    float band=.05*exp(-latitude*latitude*17.)+.087*exp(-ridge*ridge*81.);
    col+=vec3(.80,.86,1.)*galaxy*night*band*dust*pow(.2+1.67*mottling,2.)*(.83+.32*gal.x);
  }
  if(moonDir.y>-.01){
    float glowFalloff=exp(-moon*15.);
    col+=vec3(.13,.15,.2)*night*(.36+moonPhase*.64)*moonPhase*(glowFalloff+.17*exp(-moon*3.8));
    // Project a sphere onto the apparent lunar disk, then illuminate its
    // surface in the physical direction of the Sun, including the terminator.
    vec3 disc=(view-dot(view,moonDir)*moonDir)/moonRadius;
    float radius=moon/moonRadius,aa=clamp(fwidth(radius)*.6,.018,.45);
    float face=1.-smoothstep(1.-aa,1.+aa,radius);
    vec3 normal=disc-moonDir*sqrt(max(0.,1.-dot(disc,disc)));
    float litFraction=smoothstep(-aa,aa,dot(normal,sunVector));
    float lunar=face*clearAir*smoothstep(-.002,.012,rise);
    col=mix(col,vec3(.067,.085,.123),lunar*(1.-daylight));
    col+=lunar*litFraction*vec3(.98,.969,.918)*(1.-.78*daylight);
  }
`;
// One draw call. Positions remain in the celestial frame; only the basis
// changes with the observer. Point diameters are in drawing-buffer pixels.
const vertexShader=`
attribute float magnitude;
attribute vec3 tint;
uniform mat3 toLocal;
uniform vec3 moonDir;
uniform float moonRadius,magnitudeLimit,moonlight,density;
varying vec3 beam,dir;
void main(){
  dir=toLocal*position;
  float extinction=.14*(1./max(.055,dir.y)-1.);
  float sep=length(dir-moonDir);
  float gap=magnitudeLimit-magnitude-extinction-moonlight*3.4*exp(-7.*sep);
  float opacity=smoothstep(-.4,.36,gap)*smoothstep(.008,.105,dir.y)*smoothstep(moonRadius,moonRadius+.002,sep);
  float power=exp2(-.395*(magnitude-.5));
  beam=tint*min(1.22,power)*opacity;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*dir*27200.,1.);
  gl_PointSize=(1.92+3.2*sqrt(power))*density;
  if(opacity<=0.)gl_Position=vec4(2.,2.,2.,1.);
}`;
const fragmentShader=`
uniform sampler2D tex;
uniform float cloudCover,time,veil;
varying vec3 beam,dir;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float r=dot(uv,uv);
  if(r>1.)discard;
  vec2 q=dir.xz/(max(0.,dir.y)+.072)*vec2(.109,.154)+vec2(.27,-.48)+vec2(.00015,-.00008)*time;
  const mat2 turn=mat2(.8,-.6,.6,.8);
  vec4 bank=texture2D(tex,q);
  vec2 detail=turn*q*2.64+(bank.rg-.5)*.034;
  float cloud=bank.b*.55+texture2D(tex,detail).b*.29+texture2D(tex,turn*detail*2.45).b*.12+bank.a*.04;
  float mask=smoothstep(.493,.636,cloud+(cloudCover-.5)*.38)*smoothstep(.0,.095,cloudCover);
  float intensity=(1.-mask)*(1.-veil)*(1.-smoothstep(.53,1.,cloudCover));
  gl_FragColor=vec4(beam*(exp(-r*5.4)+.09*exp(-r*2.))*intensity,1.);
}`;
export function setupSky(skyBox,uniforms){
  const m=()=>({value:new T.Vector3()});
  Object.assign(uniforms,{sunVector:m(),galPole:m(),galCentre:m(),moonRadius:{value:.0046},moonPhase:{value:0},
    toLocal:{value:new T.Matrix3()},glow:{value:0},galaxy:{value:0},moonlight:{value:0},magnitudeLimit:{value:-5},density:{value:1}});
  const geom=new T.BufferGeometry(),positions=[],magnitudes=[],colors=[];
  for(const [ra,dec,mag,bv] of starCatalog){
    const a=ra*Math.PI/180,d=dec*Math.PI/180,c=Math.cos(d),warm=T.MathUtils.clamp(((bv??.5)+.15)/1.9,0,1);
    positions.push(c*Math.cos(a),c*Math.sin(a),Math.sin(d));
    colors.push(.76+.24*warm,.88-.1*warm,1.-.47*warm);
    magnitudes.push(mag);
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('magnitude',new T.Float32BufferAttribute(magnitudes,1));
  geom.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const stars=new T.Points(geom,material);
  stars.frustumCulled=false;stars.renderOrder=-9;stars.name='stellarCatalogue';
  skyBox.add(stars);
  return (epoch,pos)=>{
    const frame=celestial(epoch,pos),glow=skyGlow(pos);
    const vis=nightVisibility(frame,glow);
    uniforms.glow.value=glow;uniforms.galaxy.value=vis.galaxy;
    uniforms.moonDir.value.fromArray(frame.moon);uniforms.sunVector.value.fromArray(frame.sun);
    uniforms.moonRadius.value=frame.moonRadius;uniforms.moonPhase.value=frame.phase;
    uniforms.moonlight.value=vis.moonlight;uniforms.magnitudeLimit.value=vis.limit;
    uniforms.galPole.value.fromArray(horizontal(192.85948,27.12825,frame));
    uniforms.galCentre.value.fromArray(horizontal(266.405,-28.936,frame));
    uniforms.toLocal.value.fromArray([...horizontal(0,0,frame),...horizontal(90,0,frame),...horizontal(0,90,frame)]);
    uniforms.density.value=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1));
    stars.visible=vis.limit> -1.9&&uniforms.veil.value<.995;
  };
}

