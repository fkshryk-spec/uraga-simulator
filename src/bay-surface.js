import * as T from 'three';
import {areaPacks} from '#area-data';
import {readPack} from './area-loader.js';

// Draw shore vectors directly into the land shader. No coplanar road meshes.
// Coordinates are metres in the same x / z frame as the original shore.
const fills=['','#819960','#42614a','#a69f94','#7f8589','#cebca0'];
const widths=[0,0,0,0,0,0,4,6,9,14,3.5];
const span=5120;
function paint(canvas,cells,x,z){
  const c=canvas.getContext('2d'),k=canvas.width/span;
  c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,span,span);
  c.lineJoin=c.lineCap='round';
  const paths=Array.from({length:11},()=>new Path2D());
  for(const [a,b,u,v,rows] of cells){
    if(u<x||v<z||a>x+span||b>z+span)continue;
    const dx=a-x,dz=b-z;
    for(const row of rows){
      const type=row[0],path=paths[type];
      path.moveTo(dx+row[1],dz+row[2]);
      for(let i=3;i<row.length;i+=2)path.lineTo(dx+row[i],dz+row[i+1]);
      if(type<6)path.closePath();
    }
  }
  for(const i of [3,1,2,4,5]){
    c.fillStyle=fills[i];c.globalAlpha=i===3?.33:.88;c.fill(paths[i]);
  }
  c.globalAlpha=.9;
  for(let i=6;i<=10;i++){
    c.lineWidth=widths[i]+2;c.strokeStyle=i===10?'#544c42':'#c5c4b7';c.stroke(paths[i]);
    c.lineWidth=widths[i];c.strokeStyle=i===10?'#958374':i>7?'#62686b':'#7a8081';c.stroke(paths[i]);
    if(i===9){c.setLineDash([10,7]);c.lineWidth=1;c.strokeStyle='#ded5af';c.stroke(paths[i]);c.setLineDash([]);}
  }
}
export function baySurface(){
  const extent=new T.Vector4(0,0,span,span);
  const uniforms={shoreVectors:{value:null},shoreBounds:{value:extent},shoreReady:{value:0}};
  let status='idle',cells,stamp=0;
  function dispose(){
    stamp++;status='idle';cells=null;
    uniforms.shoreVectors.value?.dispose();
    uniforms.shoreVectors.value=null;uniforms.shoreReady.value=0;
  }
  function update(active,position,small){
    if(!active){if(status!=='idle')dispose();return false;}
    if(!areaPacks.baysurface||typeof document==='undefined'||typeof Path2D==='undefined')return false;
    if(status==='idle'){
      status='loading';const id=++stamp;
      readPack(areaPacks.baysurface).then(data=>{
        if(id!==stamp)return;
        cells=data.cells;status='paint';
      }).catch(()=>{if(stamp===id)status='failed';});
    }
    if(!cells)return status==='loading';
    const x=position.x,z=position.z;
    let map=uniforms.shoreVectors.value;
    if(map&&Math.abs(x-extent.x-span/2)<780&&Math.abs(z-extent.y-span/2)<780)return false;
    if(!map){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=small?1024:2048;
      map=new T.CanvasTexture(canvas);
      map.flipY=false;map.anisotropy=4;map.colorSpace=T.NoColorSpace;
      uniforms.shoreVectors.value=map;
    }
    extent.set(Math.round(x/512)*512-span/2,Math.round(z/512)*512-span/2,span,span);
    paint(map.image,cells,extent.x,extent.y);
    map.needsUpdate=true;uniforms.shoreReady.value=1;status='ready';
    return false;
  }
  return {uniforms,update,dispose};
}
