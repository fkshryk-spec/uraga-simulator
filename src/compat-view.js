// The two reduced backends consume the same animated Three.js scene, camera,
// traffic and simulated clock as the main renderer. They own no voyage state.
import * as T from 'three';
import {makeWater} from './cpu-sea.js';
import {makeRasterizer} from './cpu-mesh.js';
import {makeGL1} from './gl1-mesh.js';
import {drawSeaLines,makeSignals} from './compat-marks.js';

// Keep the Tokyo Bay DEM in small, frustum-cullable tiles. Retain the
// original triangles and elevations, with shared vertices within each tile.
function splitTerrain(source){
  const pos=source.geometry.attributes.position.array;
  const index=source.geometry.index.array;
  const tiles=new Map();
  for(let i=0;i<index.length;i+=3){
    const offset=index[i]*3;
    const key=Math.floor(pos[offset]/2000)+1024*Math.floor(pos[offset+2]/2000);
    let tile=tiles.get(key);
    if(!tile)tiles.set(key,tile={vertices:[],faces:[],used:new Map()});
    for(let j=i;j<i+3;j++){
      const id=index[j];
      let n=tile.used.get(id);
      if(n===undefined){
        n=tile.vertices.length/3;
        tile.used.set(id,n);
        tile.vertices.push(pos[id*3],pos[id*3+1],pos[id*3+2]);
      }
      tile.faces.push(n);
    }
  }
  return Array.from(tiles.values(),tile=>{
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(tile.vertices,3));
    geometry.setIndex(tile.faces);
    geometry.computeBoundingSphere();
    return new T.Mesh(geometry,source.material);
  });
}

export function makeCompatRenderer(canvas,backend){
  const gpu=backend==='webgl1';
  const ctx=gpu?null:canvas.getContext('2d',{alpha:false});
  if(!gpu&&!ctx)throw Error('Canvas 2D unavailable');
  let pass=gpu?makeGL1(canvas):makeRasterizer();
  if(!pass)throw Error('WebGL 1 unavailable');
  const water=makeWater(),signals=makeSignals();
  const matrix=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere();
  let frame,ratio,tiles;
  function setDrawingBufferSize(width,height,scale){
    // Only resample the sea view. HUD, helm and pointer coordinates remain
    // at the original CSS resolution, also after a device rotation.
    ratio=Math.min(scale,Math.sqrt((gpu?810000:560000)/(width*height)));
    const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio));
    if(frame?.width===w&&frame.height===h)return;
    canvas.width=w;canvas.height=h;
    frame=new ImageData(w,h);
  }
  function render(scene,camera,own,traffic,route,shoals,style,mainland){
    if(!frame)return;
    const {data,width:w,height:h}=frame;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const reach=style.plan?camera.far:
      Math.min(camera.far,Math.min(17000,style.visibility*1.6)*(1+camera.position.y*.00135));
    const eye=camera.position;
    const meshes=[],lines=[],lamps=[];
    function collect(item){
      if(item.isPoints){lamps.push(item);return;}
      if(item.isLine){lines.push(item);return;}
      if(!item.isMesh||item.userData.lettering)return;
      const mat=item.material,geo=item.geometry;
      // The original shaders for water, sky, foam and the depth overlays
      // are replaced by the pixel passes below, not unshaded triangles.
      const land=!!mat.uniforms?.quayShade;
      if(mat.isShaderMaterial&&!land&&!geo.attributes.profile)return;
      if(item===mainland&&geo.attributes.position.count>65535&&geo.index){
        tiles??=splitTerrain(item);
        for(const tile of tiles){
          tile.matrixWorld.copy(item.matrixWorld);
          collect(tile);
        }
        return;
      }
      const bounds=item.isInstancedMesh?item:geo;
      if(!bounds.boundingSphere)bounds.computeBoundingSphere();
      sphere.copy(bounds.boundingSphere).applyMatrix4(item.matrixWorld);
      if(!frustum.intersectsSphere(sphere)||sphere.distanceToPoint(eye)>reach)return;
      meshes.push({item,land});
    }
    scene.traverseVisible(collect);
    water.paint(data,w,h,camera,style,own,traffic);
    drawSeaLines(frame,camera,own,route,shoals,lines,style);
    pass.begin(data,w,h,camera,style);
    for(const mesh of meshes)pass.draw(mesh.item,mesh);
    if(gpu)pass.end();
    else ctx.putImageData(frame,0,0);
    signals.draw(lamps,camera,style,w,h,pass.depth);
  }
  return {compat:true,render,setDrawingBufferSize,getPixelRatio:()=>ratio,
    isLost:()=>gpu?pass.isLost():!!ctx.isContextLost?.(),
    recover(){
      if(!gpu)return;
      // WebGL 1 loses its programs and buffers on a native restore.
      const fresh=makeGL1(canvas);
      if(!fresh)throw Error('WebGL 1 unavailable');
      pass=fresh;
    },
    dispose(){
      signals.dispose();
      for(const tile of tiles??[])tile.geometry.dispose();
      pass.clear();
      tiles=frame=null;
    }
  };
}
