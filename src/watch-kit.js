// Share the main renderer's constructors with the lazily fetched viewer.
import {areaPacks} from '#area-data';
import {readPack} from './area-loader.js';
import { WebGLRenderer,Scene,PerspectiveCamera,Vector3,Vector2,Color,FogExp2,HemisphereLight,DirectionalLight,BoxGeometry,CylinderGeometry,
  Mesh,PlaneGeometry,ShaderMaterial,MeshLambertMaterial,DoubleSide,CanvasTexture,SRGBColorSpace,
  BufferGeometry,Float32BufferAttribute,InstancedMesh,Object3D,DynamicDrawUsage,Matrix4,Group,MeshBasicMaterial } from 'three';
async function cubaShore(){
  if(!areaPacks.cubaLoop)return;
  return (await readPack(areaPacks.cubaLoop))['world.cubaLoop']?.polygons;
}
export const watchKit={cubaShore,WebGLRenderer,Scene,PerspectiveCamera,Vector3,Vector2,Color,FogExp2,HemisphereLight,DirectionalLight,BoxGeometry,CylinderGeometry,
  Mesh,PlaneGeometry,ShaderMaterial,MeshLambertMaterial,DoubleSide,CanvasTexture,SRGBColorSpace,
  BufferGeometry,Float32BufferAttribute,InstancedMesh,Object3D,DynamicDrawUsage,Matrix4,Group,MeshBasicMaterial};
