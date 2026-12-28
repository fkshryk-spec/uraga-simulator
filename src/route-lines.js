import {bayPassages} from './bay-rules.js';
import * as T from 'three';
import {routes,centre,eLine,entrance,yokosukaLine,westExit} from './zones.js';

// Draw strips on the sea in screen-sized strokes. Each segment is shortened
// against the near plane before expanding. Depth testing preserves silhouettes.
export function makeBoundaries(scene){
  const positions=[],next=[],corners=[],kinds=[],indices=[];
  function edge(a,b,kind){
    const k=kinds.length;
    for(let i=0;i<4;i++){
      positions.push(a.x,.23,a.z);next.push(b.x,.23,b.z);
      corners.push(i>>1,i%2?1:-1);kinds.push(kind);
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  for(const r of [...routes,...bayPassages]){
    r.ring.forEach((p,i)=>{
      if(i===r.shared&&r.id==='nakanose')return;
      edge(p,r.ring[(i+1)%r.ring.length],r.gates.includes(i)||i===r.shared?1:0);
    });
  }
  for(let i=1;i<centre.length;i++)edge(centre[i-1],centre[i],2);
  edge(...eLine,3);
  edge(...entrance,4);
  edge(...yokosukaLine,5);
  edge(...westExit,6);
  const geo=new T.BufferGeometry();
  for(const [key,array,n] of [['position',positions,3],['other',next,3],['corner',corners,2],['kind',kinds,1]])
    geo.setAttribute(key,new T.Float32BufferAttribute(array,n));
  geo.setIndex(indices);
  const uniforms={toPort:{value:0},screenSize:{value:new T.Vector2()},clipNear:{value:.1}};
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
    vertexShader:`
    uniform vec2 screenSize;
    uniform float clipNear;
    attribute vec3 other;
    attribute vec2 corner;
    attribute float kind;
    varying float code,across,along;
    varying vec3 world;
    void main(){
      vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(other,1.);
      if(a.z>=-clipNear && b.z>=-clipNear){gl_Position=vec4(2.,2.,2.,1.);return;}
      float f=a.z>-clipNear ? (a.z+clipNear)/(a.z-b.z):0.;
      float g=b.z>-clipNear ? (b.z+clipNear)/(b.z-a.z):0.;
      vec4 c=projectionMatrix*mix(a,b,f),d=projectionMatrix*mix(b,a,g);
      vec2 delta=(d.xy/d.w-c.xy/c.w)*screenSize;
      vec2 norm=vec2(-delta.y,delta.x)/max(length(delta),.00001);
      vec4 result=mix(c,d,corner.x);
      result.xy+=norm*corner.y*result.w*(kind>4.5?6.5:kind>1.5?2.8:4.6)/screenSize;
      result.z-=min(.002*result.w,.015*clipNear);
      gl_Position=result;
      world=mix(position,other,mix(f,1.-g,corner.x));
      code=kind;across=corner.y;along=distance(position,world);
    }`,
    fragmentShader:`
    uniform float toPort;
    varying float code,across,along;
    varying vec3 world;
    void main(){
      float d=length(world-cameraPosition);
      float fade=1.-smoothstep(1600.,5100.,d/(1.+cameraPosition.y*.0011));
      float cycle=max(100.,cameraPosition.y*.00021*100.);
      if(code>.5 && code<1.5 && fract(along/max(cycle*.65,65.))>.59)discard;
      bool red=fract(along/cycle)<.5;
      vec3 tint=code>1.5?(red?vec3(1.,.15,.1):vec3(.97,1.,.93)):code>.5?vec3(1.,.68,.27):vec3(1.,.215,.16);
      if(code>2.5 && code<3.5){
        if(fract(along/cycle)>.72)discard;
        tint=vec3(.26,1.,.97);
      }
      if(code>4.5){
        if(toPort<.5)discard;
        tint=code>5.5?vec3(.08,1.,.54):vec3(1.,.84,.16);
      }
      float a=abs(across);
      vec3 col=mix(tint,vec3(.25,.07,.04),smoothstep(.52,.85,a)*.56);
      gl_FragColor=vec4(col,fade*(1.-smoothstep(.65,1.,a))*(code>1.5?.83:.96));
    }`});
  const lines=new T.Mesh(geo,mat);lines.renderOrder=9;lines.frustumCulled=false;scene.add(lines);
  return {lines,update(camera,w,h,yoko){uniforms.toPort.value=yoko?1:0;uniforms.screenSize.value.set(w,h);uniforms.clipNear.value=camera.near*1.01;}};
}
