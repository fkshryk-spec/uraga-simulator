// Share the main renderer's constructors with the lazily fetched viewer.
import {areaPacks,world,westCoast} from '#area-data';
import {tilesFor} from '#roof-data';
import terrain from '../data/terrain.json' with {type:'json'};
import {readPack} from './area-loader.js';
import * as THREE from 'three';
async function tileSurface(signal){
  if(typeof MODEL_RUNTIME==='undefined')return null;
  const factory=await readPack(MODEL_RUNTIME);
  if(signal.aborted)return null;
  const tools=factory(THREE,{readPack});
  signal.addEventListener('abort',tools.dispose,{once:true});
  return tools.surfaceForms?.('land');
}
import { ACESFilmicToneMapping,RepeatWrapping,WebGLRenderer,Scene,PerspectiveCamera,Vector3,Vector2,Color,FogExp2,HemisphereLight,DirectionalLight,BoxGeometry,CylinderGeometry,
  Mesh,PlaneGeometry,ShaderMaterial,MeshLambertMaterial,DoubleSide,CanvasTexture,SRGBColorSpace,
  BufferGeometry,Float32BufferAttribute,InstancedMesh,Object3D,DynamicDrawUsage,Matrix4,Group,MeshBasicMaterial,ShapeUtils } from 'three';
async function cubaShore(){
  if(!areaPacks.cubaLoop)return;
  return (await readPack(areaPacks.cubaLoop))['world.cubaLoop']?.polygons;
}
const earth=key=>readPack(areaPacks['earth'+key]);
const charts=Object.entries({...world,west:westCoast}).filter(([key,p])=>p.bounds&&areaPacks[key])
  .map(([key,{bounds:[w,s,e,n]}])=>({key,w,s,e,n,size:(n-s)*(e-w)})).sort((a,b)=>a.size-b.size);
async function portChart(key){
  const pack=await readPack(areaPacks[key]);
  return key==='west'?{...pack.westCoast,marks:pack.westMarks}:pack['world.'+key];
}
export const watchKit={earth,charts,portChart,ACESFilmicToneMapping,RepeatWrapping,cubaShore,WebGLRenderer,Scene,PerspectiveCamera,Vector3,Vector2,Color,FogExp2,HemisphereLight,DirectionalLight,BoxGeometry,CylinderGeometry,
  tilesFor,readPack,terrain,ShapeUtils,tileSurface,baySurface:()=>readPack(areaPacks.baysurface),
  Mesh,PlaneGeometry,ShaderMaterial,MeshLambertMaterial,DoubleSide,CanvasTexture,SRGBColorSpace,
  BufferGeometry,Float32BufferAttribute,InstancedMesh,Object3D,DynamicDrawUsage,Matrix4,Group,MeshBasicMaterial};
