// Geometry-only audit. No browser, renderer, lighting or navigation state.
// Y is up, -Z is the bow. Horizontal projections start exactly at y = 0.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();

export async function readModels(file){
  const data=readFileSync(file);
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  scene.updateMatrixWorld(true);
  const models=new Map();
  scene.traverse(node=>{
    if(!node.isMesh)return;
    const g=node.geometry;
    if(!g.index||!g.attributes.color||g.attributes._rig||g.attributes._hinge)
      throw new Error('Unsupported animated or unpainted mesh in '+file);
    if(!node.matrixWorld.equals(new node.matrixWorld.constructor()))g.applyMatrix4(node.matrixWorld);
    if(!g.attributes.normal)g.computeVertexNormals();
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    models.set(node.name,{position:g.attributes.position.array,normal:g.attributes.normal.array,
      color:g.attributes.color,indices:g.index.array,min,max});
  });
  return models;
}

export function projection(g,angle,elevation,frame,faces){
  const {position:p,indices:t}=g;
  const {width,height,k,floor}=frame;
  const a=angle*Math.PI/180,b=elevation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),v=Math.sin(b),w=Math.cos(b);
  const pts=new Float64Array(p.length);
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2],depth=x*s-z*c;
    pts[j]=(x*c+z*s)*k+width/2-.5;
    pts[j+1]=(y*w-depth*v-floor)*k-.5;
    pts[j+2]=depth*w+y*v;
  }
  const raster=new Int32Array(width*height);
  const depth=faces?new Float32Array(raster.length).fill(-Infinity):null;
  for(let j=0;j<t.length;j+=3){
    const i0=t[j]*3,i1=t[j+1]*3,i2=t[j+2]*3;
    const x0=pts[i0],y0=pts[i0+1],x1=pts[i1],y1=pts[i1+1],x2=pts[i2],y2=pts[i2+1];
    const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)));
    const lo=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),hi=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)));
    if(lo>hi||left>right)continue;
    const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-ay*bx;
    if(Math.abs(det)<1e-10)continue;
    const du=by/det,dv=-ay/det;
    const z0=pts[i0+2],z1=pts[i1+2]-z0,z2=pts[i2+2]-z0;
    for(let y=lo;y<=hi;y++){
      let u=((left-x0)*by-(y-y0)*bx)/det;
      let q=((y-y0)*ax-(left-x0)*ay)/det;
      let idx=width*y+left;
      for(let x=left;x<=right;x++,idx++,u+=du,q+=dv){
        if(u< -1e-8||q< -1e-8||u+q>1+1e-8)continue;
        if(faces){
          const d=z0+u*z1+q*z2;
          if(d<depth[idx])continue;
          depth[idx]=d;
        }
        raster[idx]=1+j/3;
      }
    }
  }
  return raster;
}

// Training views also look down at the deck. These are independent of
// the level, azimuth and resolution used for the published overlap scores.
export function visibility(g){
  const d=g.max.z-g.min.z,k=360/d,width=440,height=Math.ceil((g.max.y+d)*k)+3;
  const hit=new Float32Array(g.indices.length/3),edge=new Float32Array(hit.length);
  for(const tilt of [2,24,67]){
    const steps=tilt===2?14:tilt===24?8:4;
    for(let r=0;r<steps;r++){
      const raster=projection(g,360*(r+.32)/steps,tilt,{width,height,k,floor:-d*.56},true);
      for(let i=width;i<raster.length-width;i++){
        const face=raster[i]-1;
        if(face<0)continue;
        hit[face]++;
        if(!raster[i-1]||!raster[i+1]||!raster[i-width]||!raster[i+width])edge[face]++;
      }
    }
  }
  return {hit,edge};
}

// All candidates use the same per-ship world scale. Include a taller or
// wider old proxy in the frame so its excess area remains in the union.
export function overlap(source,candidates,resolution=1024){
  const k=resolution/(source.max.z-source.min.z);
  let radius=0,h=0;
  for(const g of [source,...candidates]){
    const p=g.position;
    for(let i=0;i<p.length;i+=3){
      radius=Math.max(radius,p[i]*p[i]+p[i+2]*p[i+2]);
      h=Math.max(h,p[i+1]);
    }
  }
  const frame={k,width:Math.ceil(Math.sqrt(radius)*k)*2+2,height:Math.ceil(h*k)+2,floor:0};
  const scores=candidates.map(()=>[]);
  for(let a=0;a<360;a+=45){
    const ref=projection(source,a,0,frame,false);
    candidates.forEach((g,i)=>{
      const mask=projection(g,a,0,frame,false);
      let both=0,either=0;
      for(let j=0;j<mask.length;j++){
        if(ref[j]||mask[j])either++;
        if(ref[j]&&mask[j])both++;
      }
      if(!either)throw new Error('Empty projected silhouette');
      scores[i].push(both/either);
    });
  }
  return scores;
}
