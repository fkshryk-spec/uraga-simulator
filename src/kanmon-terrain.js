// Geospatial Information Authority of Japan (GSI) seamless imagery and DEM.
// https://maps.gsi.go.jp/development/ichiran.html
// https://maps.gsi.go.jp/development/demtile.html
// The georeferenced image is only sampled by existing land faces. It never
// adds an opaque image plane above the water, channels or neighbouring ports.
import * as T from 'three';
import {project,unproject} from './coordinates.js';
import {kanmonTerrain as relief} from '#area-data';

const {bounds:[w,s,e,n],size,span,north,zoom}=relief;
const nw=project(w,n),se=project(e,s);
const width=se.x-nw.x;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const vFor=z=>{
  const lat=unproject({x:nw.x,z}).lat*Math.PI/180;
  return ((1-Math.asinh(Math.tan(lat))/Math.PI)*2**(zoom-1)-north)/span;
};
const uFor=x=>(x-nw.x)/width;
export function kanmonUV(x,z){return [uFor(x),vFor(z)];}
export function nearKanmon(x,z,side){
  return x+side>nw.x&&x<se.x&&z+side>nw.z&&z<se.z;
}

// A grid in Web Mercator with samples at pixel centres. Quarter-metre storage
// expresses quantisation, not the vertical accuracy of the DEM.
let samples;
export function releaseKanmonSamples(){samples=null;}
function values(){
  const bytes=Uint8Array.from(atob(relief.samples),c=>c.charCodeAt(0));
  const view=new DataView(bytes.buffer);
  const data=new Float32Array(size*size);
  for(let i=0;i<data.length;i++)data[i]=view.getUint16(2*i,true)*.25;
  return data;
}
export function kanmonHeight(x,z,coarse){
  const margin=Math.min(x-nw.x,se.x-x,z-nw.z,se.z-z);
  if(margin<=0||!relief.samples)return coarse;
  samples??=values();
  const u=uFor(x)*size-.5,v=vFor(z)*size-.5;
  const i=Math.max(0,Math.min(size-2,Math.floor(u))),j=Math.max(0,Math.min(size-2,Math.floor(v)));
  const a=clamp(u-i),b=clamp(v-j),k=i+size*j;
  const h=(1-b)*((1-a)*samples[k]+a*samples[k+1])+b*((1-a)*samples[k+size]+a*samples[k+size+1]);
  return coarse+(h-coarse)*smooth(margin/1150);
}

// Snap the extent to the western mesh subdivision grid. At its outer edge
// interpolate the existing 256 m edge, including real shoreline endpoints.
// This also works when neighbouring terrain tiles are loaded independently.
export function kanmonGrid(dx,dz){
  const lower=(v,offset)=>Math.floor((v-offset)/256)*256+offset;
  const west=lower(nw.x,dx),east=lower(se.x,dx)+256;
  const north=lower(nw.z,dz),south=lower(se.z,dz)+256;
  return {
    cell:(x,z)=>!!relief.samples&&x>west-1&&x<east-1&&z>north-1&&z<south-1,
    boundary:(x,z)=>Math.min(Math.abs(x-west),Math.abs(x-east),Math.abs(z-north),Math.abs(z-south))<.001
  };
}
export function mapKanmon(geometry){
  const p=geometry.attributes.position;
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    uv[2*i]=uFor(p.getX(i));uv[2*i+1]=vFor(p.getZ(i));
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}

// Keep the same atmosphere, reflection pass, quay faces and directional
// relief as the rest of the coast. Two adjoining acquisition strips have
// different colour temperatures. Balance their mid-tones before shading.
const aerial=`
  vec2 kmEdge=min(kmUV,vec2(1.)-kmUV);
  float kmWeight=smoothstep(.001,.071,min(kmEdge.x,kmEdge.y))*kmReady;
  kmWeight*=smoothstep(.14,.68,n.y);
  vec3 kmColor=texture2D(kmImage,kmUV).rgb;
  float strip=smoothstep(.2826,.2836,kmUV.y);
  kmColor*=mix(vec3(.92,.95,1.03),vec3(1.17,1.135,1.015),strip);
  kmColor+=strip*vec3(.012,.013,.003);
  // Preserve small falls in light on slopes and some near-ground texture.
  float kmLight=.848+mix(sun,.42,overcast)*.29;
  kmColor*=kmLight+.12*(a.a-.5)+.08*(crowns.a-.5);
  kmWeight*=smoothstep(.012,.125,max(kmColor.r,kmColor.g));
  col=mix(col,kmColor,.94*kmWeight);
`;
export function kanmonShader(base){
  if(!base?.isShaderMaterial||!base.fragmentShader.includes('float air=d*fogDensity;'))return base;
  const kmReady={value:0},kmImage={value:null};
  if(typeof document!=='undefined'){
    const image=new T.TextureLoader().load(relief.photo,()=>{kmReady.value=1;});
    image.flipY=false;
    image.anisotropy=4;
    image.name='GSI seamless aerial · Kanmon';
    kmImage.value=image;
  }
  return new T.ShaderMaterial({
    name:'Kanmon · GSI orthophoto drape',
    vertexShader:'varying vec2 kmUV;\n'+base.vertexShader.replace('wp=position;','wp=position; kmUV=uv;'),
    fragmentShader:'varying vec2 kmUV; uniform sampler2D kmImage; uniform float kmReady;\n'+
      base.fragmentShader.replace('float air=d*fogDensity;',aerial+'\n  float air=d*fogDensity;'),
    uniforms:{...base.uniforms,kmImage,kmReady},
    fog:base.fog,side:base.side
  });
}
