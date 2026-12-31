import {shadeCrown} from './tree-crowns.js';
import {portForm} from './pier-parts.js';
import * as T from '../vendor/three.module.min.js';
// Projected OSM features. Distances for line weights and tree crowns are
// illustrative. The terrain triangles clip every painted surface to dry land.
import {CanvasTexture,InstancedMesh,MeshLambertMaterial,Color,Matrix4} from '../vendor/three.module.min.js';
import {canopyShape} from './ariake-trees.js';
import {drawYard} from './ariake-yard.js';
import {areaPacks} from '#area-data';
import {readPack} from './area-loader.js';

function paving({features},small,close){
  const canvas=document.createElement('canvas');
  const size=close?(small?1024:3072):(small?1024:2048);
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='#96958b';
  ctx.fillRect(0,0,size,size);
  const span=close?1536:4096;
  ctx.scale(size/span,size/span);
  ctx.translate(close?-3096:-1280,close?42900:43520);
  ctx.lineCap='round';ctx.lineJoin='round';
  const surface=['','#929492','#809957','#87a653','#4e7444','#6d7477','#c1b59d'];
  const widths=[0,3,6,10,15];
  // Keep a continuous neutral base under every building, even in gaps in
  // the land-use data. Paint the mapped area boundaries, not image tiles.
  const order=[1,2,3,4,5,6,-4,-3,-2,-1];
  for(const kind of order){
    if(kind===-4)drawYard(ctx);
    const roads=new Path2D();
    for(const row of features){
      if(row[0]!==kind)continue;
      if(close&&(row[2]<2700||row[2]>5200||row[3]>-40600||row[3]<-43500))continue;
      const path=kind<0?roads:new Path2D();
      path.moveTo(row[2],row[3]);
      for(let i=4;i<row.length;i+=2)path.lineTo(row[i],row[i+1]);
      if(kind<0)continue;
      path.closePath();ctx.fillStyle=surface[kind];ctx.fill(path);
      if(kind===5||kind===4){
        ctx.save();ctx.clip(path);
        let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity;
        for(let i=2;i<row.length;i+=2){
          x1=Math.min(x1,row[i]);x2=Math.max(x2,row[i]);
          z1=Math.min(z1,row[i+1]);z2=Math.max(z2,row[i+1]);
        }
        if(kind===5){
          const yaw=Math.atan2(row[5]-row[3],row[4]-row[2]);
          ctx.translate((x1+x2)/2,(z1+z2)/2);ctx.rotate(yaw);
          const diag=Math.hypot(x2-x1,z2-z1)/2;
          ctx.fillStyle='#b2b5b0';
          for(let z=-diag;z<diag;z+=15){
            ctx.fillRect(-diag,z,2*diag,.46);
            for(let x=-diag;x<diag;x+=3.2)ctx.fillRect(x,z-4.8,.4,9.6);
          }
        }else{
          ctx.fillStyle='#618646';
          for(let x=x1;x<x2;x+=8)for(let z=z1;z<z2;z+=9){
            ctx.beginPath();ctx.arc(x+3*Math.cos(z),z+3*Math.sin(x),3.6,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.restore();
      }
    }
    if(kind>0)continue;
    const w=widths[-kind];
    ctx.lineWidth=w+2.5;ctx.strokeStyle=kind===-1?'#979484':'#b2afa3';ctx.stroke(roads);
    ctx.lineWidth=w;ctx.strokeStyle=kind===-1?'#c4b89e':'#5d6367';ctx.stroke(roads);
    if(kind<=-3){
      ctx.strokeStyle='#cfcec1';ctx.lineWidth=.48;ctx.setLineDash([5,6]);
      ctx.stroke(roads);ctx.setLineDash([]);
    }
  }
  const map=new CanvasTexture(canvas);
  map.flipY=false;map.anisotropy=4;return map;
}

// Sample only mapped grass/woodland, and only above the mapped land.
function plant(scene,features,height){
  const canopy=[],trunks=[],c=new Color();
  const streets=[];
  for(const row of features){
    if(row[0]>=-1)continue;
    for(let i=4;i<row.length;i+=2){
      const a=row[i-2],b=row[i-1],dx=row[i]-a,dz=row[i+1]-b;
      if(Math.max(a,a+dx)<2830||Math.min(a,a+dx)>4550||Math.max(b,b+dz)<-43050||Math.min(b,b+dz)>-41550)continue;
      streets.push({a,b,dx,dz,w:[0,0,4,6,9][-row[0]]**2});
    }
  }
  const roadway=(x,z)=>streets.some(({a,b,dx,dz,w})=>{
    const r=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    return (x-a-r*dx)**2+(z-b-r*dz)**2<w;
  });
  let seed=4011;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const r of features){
    if(r[0]!==3&&r[0]!==4)continue;
    if(r[2]<2900||r[2]>4500||r[3]<-43000||r[3]>-41600)continue;
    let a=Infinity,b=-Infinity,h=Infinity,k=-Infinity;
    for(let j=2;j<r.length;j+=2){
      a=Math.min(a,r[j]);b=Math.max(b,r[j]);
      h=Math.min(h,r[j+1]);k=Math.max(k,r[j+1]);
    }
    const gap=r[0]===4?7:12;
    for(let x0=a+1;x0<b;x0+=gap)for(let z0=h+1;z0<k;z0+=gap){
      const x=x0+random()*4,z=z0+random()*4;
      let inside=false;
      for(let j=4;j<r.length;j+=2){
        if((r[j-1]>z)!==(r[j+1]>z)&&x<r[j-2]+(r[j]-r[j-2])*(z-r[j-1])/(r[j+1]-r[j-1]))inside=!inside;
      }
      if(!inside||roadway(x,z))continue;
      let y=height(x,z);
      if(!(y>=2.1))continue;
      if(x>3691&&z> -42600&&.553*(x-4011)+.833*(z+42156)>-210)y=Math.min(3,y);
      const size=4.4+random()*4.2;
      const tint=[0x4b722e,0x3e6337,0x5b803c,0x48602d,0x799042][Math.floor(random()*5)];
      trunks.push([new Matrix4().makeScale(.42,size*.85,.42).setPosition(x,y+size*.3,z),0x655640]);
      canopy.push([new Matrix4().makeScale(size*.85,size,size*.86).setPosition(x,y+.69*size,z),tint]);
      canopy.push([new Matrix4().makeScale(size*.67,size*.71,size*.79).setPosition(x+size*.21,y+.57*size,z+size*.15),tint]);
    }
  }
  for(const list of [canopy,trunks]){
    const g=list===canopy?canopyShape():portForm(T,'Plate');
    const mesh=new InstancedMesh(g,new MeshLambertMaterial({vertexColors:list===canopy}),list.length);
    list.forEach(([m,v],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(v));});
    mesh.layers.enable(12);
    scene.userData.shadeAriake?.(mesh.material);
    if(list===canopy)shadeCrown(mesh.material);
    mesh.name='有明・高架沿いの緑地';
    scene.userData.ariake.add(mesh);
  }
}

export function ariakeSurface(scene){
  const ariakeMap={value:null},ariakeInset={value:null},ariakeReady={value:0};
  let greens,planted=false;
  let state='idle',job=0;
  function dispose(){
    job++;state='idle';
    ariakeMap.value?.dispose();ariakeMap.value=null;ariakeReady.value=0;
    ariakeInset.value?.dispose();ariakeInset.value=null;greens=null;
  }
  function update(near,small){
    if(!near){
      if(state!=='idle')dispose();
      return false;
    }
    if(state==='idle'&&areaPacks.ariake&&typeof document!=='undefined'){
      const id=++job;state='loading';
      readPack(areaPacks.ariake).then(data=>{
        if(id!==job)return;
        ariakeMap.value=paving(data,small,false);
        ariakeInset.value=paving(data,small,true);
        if(!planted&&!small)greens=data.features;
        ariakeReady.value=1;state='ready';
      }).catch(()=>{if(id===job)state='failed';});
    }
    if(greens&&scene.userData.ariake){
      const height=scene.userData.uragaCity?.terrainAt?.();
      if(height){plant(scene,greens,height);greens=null;planted=true;}
    }
    return state==='loading';
  }
  return {uniforms:{ariakeMap,ariakeReady,ariakeInset},update,dispose};
}
