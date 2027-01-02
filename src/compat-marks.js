import * as T from 'three';
import {trackInk} from './own-motion.js';

const tints=[[251,64,49],[255,175,74],[255,40,35],[80,255,242],[255,69,56],
  [255,214,52],[41,255,147],[248,254,242],[255,42,49]];
const a=new T.Vector3(),b=new T.Vector3();

// Project the same measured segments as the shader. Paint the water before
// the depth pass so route guidance never crosses the visible face of a ship.
export function drawSeaLines({data,width:w,height:h},camera,own,route,shoals,lines,style){
  const view=camera.matrixWorldInverse,projection=camera.projectionMatrix;
  const extent=style.plan?camera.far:5100*(1+camera.position.y*.0011);
  function stroke(x,y,z,u,v,q,color,width,alpha){
    a.set(x,y,z).applyMatrix4(view);b.set(u,v,q).applyMatrix4(view);
    if(a.z>=-camera.near&&b.z>=-camera.near||Math.max(a.z,b.z)<-extent)return;
    if(a.z>-camera.near)a.lerp(b,(a.z+camera.near)/(a.z-b.z));
    if(b.z>-camera.near)b.lerp(a,(b.z+camera.near)/(b.z-a.z));
    a.applyMatrix4(projection);b.applyMatrix4(projection);
    const ax=(a.x+1)*w*.5,ay=(1-a.y)*h*.5,dx=(b.x-a.x)*w*.5,dy=(a.y-b.y)*h*.5;
    const span=Math.max(Math.abs(dx),Math.abs(dy));
    if(!(span>.03)||!Number.isFinite(span))return;
    // Clip to screen before stepping, even for a line passing under the eye.
    const l=dx?(-2-ax)/dx:-Infinity,r=dx?(w+2-ax)/dx:Infinity;
    const top=dy?(-2-ay)/dy:-Infinity,end=dy?(h+2-ay)/dy:Infinity;
    const start=Math.max(0,Math.min(l,r),Math.min(top,end));
    const stop=Math.min(1,Math.max(l,r),Math.max(top,end));
    if(start>stop)return;
    const horizontal=Math.abs(dx)>=Math.abs(dy);
    for(let n=start*span;n<=stop*span;n++){
      const sx=ax+dx*n/span,sy=ay+dy*n/span;
      const cross=horizontal?sy:sx;
      for(let i=Math.floor(cross-width);i<=cross+width;i++){
        const px=horizontal?Math.floor(sx):i,py=horizontal?i:Math.floor(sy);
        if(px<0||px>=w||py<0||py>=h)continue;
        const f=alpha*Math.min(1,width+.5-Math.abs(i+.5-cross));
        if(f<=0)continue;
        const k=(px+py*w)*4;
        for(let c=0;c<3;c++)data[k+c]+=f*(color[c]-data[k+c]);
      }
    }
  }
  function edge(x,y,z,u,v,q,kind,rgb){
    const dx=u-x,dy=v-y,dz=q-z;
    const length=Math.hypot(dx,dy,dz);
    const step=Math.max(50,camera.position.y*.011),count=Math.ceil(length/step);
    const thick=kind>4?1.8:kind===0?1.2:.82;
    for(let j=0;j<count;j++){
      if((kind===1||kind===3||kind===-1)&&j%2)continue;
      const t=j/count,s=(j+1)/count;
      const X=x+dx*t,Y=y+dy*t,Z=z+dz*t;
      const range=Math.hypot(X-camera.position.x,Z-camera.position.z);
      if(range>extent)continue;
      const opacity=style.plan?1:Math.min(1,(1-range/extent)*1.75);
      const color=rgb??tints[(kind===2||kind===4)&&j%2?7:kind];
      stroke(X,Y,Z,x+dx*s,y+dy*s,z+dz*s,color,thick,opacity*.91);
    }
  }
  if(route.lines.visible){
    const {position,other,kind}=route.lines.geometry.attributes;
    const toPort=route.lines.material.uniforms.toPort.value;
    for(let i=0;i<position.count;i+=4){
      const type=kind.getX(i);
      if(type>4&&!toPort)continue;
      edge(position.getX(i),.23,position.getZ(i),other.getX(i),.23,other.getZ(i),type);
    }
  }
  const p=new T.Vector3(),q=new T.Vector3();
  for(const layer of lines){
    const track=layer.userData.isTrack;
    const color=(track?layer.material.uniforms.tint.value:layer.material.color)?.getHex()??0xffffff;
    const rgb=[color>>16,(color>>8)&255,color&255],pos=layer.geometry.attributes.position;
    const count=Math.min(pos.count,layer.geometry.drawRange.count);
    for(let i=1;i<count;i+=layer.isLineSegments?2:1){
      p.fromBufferAttribute(pos,i-1).applyMatrix4(layer.matrixWorld);
      q.fromBufferAttribute(pos,i).applyMatrix4(layer.matrixWorld);
      if(track)stroke(p.x,p.y,p.z,q.x,q.y,q.z,rgb,.55,.59);
      else edge(p.x,p.y,p.z,q.x,q.y,q.z,layer.material.isLineDashedMaterial?-1:0,rgb);
    }
  }
  if(style.motion){
    const {vertices:v,count}=style.motion;
    for(let i=0;i<count*5;i+=5){
      const k=v[i+4];
      stroke(v[i],0,v[i+1],v[i+2],0,v[i+3],trackInk[k],k===2?1.35:1,k===0?.73:.91);
    }
  }
  if(!shoals.root.visible)return;
  const segments=shoals.grid.segments;
  for(let i=0;i<segments.length;i+=4){
    const x=segments[i],z=segments[i+1],u=segments[i+2],v=segments[i+3];
    const d=Math.hypot(x-own.x,z-own.z);
    if(d>2840)continue;
    const fade=Math.min(1,(2840-d)/370);
    stroke(x,.6,z,u,.6,v,tints[8],1.6,.96*fade);
    if(style.plan)continue;
    const height=Math.min(105,Math.max(6,.083*Math.hypot(x-camera.position.x,z-camera.position.z)));
    for(let k=1;k<=8;k++){
      const y=height*k/9;
      stroke(x,y,z,u,y,v,tints[8],2,fade*(9-k)*.044);
    }
  }
}

// Lighthouse flash timing and ship light sectors are decided once, in
// marks.js and navigation-lights.js. Reuse their live attributes.
export function makeSignals(){
  const point=new T.Vector3(),eye=new T.Vector3();
  let layer,ctx;
  function draw(lamps,camera,style,w,h,depth){
    const wet=!style.plan&&style.rain>0&&camera.position.y<310;
    if(!lamps.length&&!wet){
      if(layer)layer.hidden=true;
      return;
    }
    if(!layer){
      layer=document.createElement('canvas');
      layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      layer.setAttribute('aria-hidden','true');
      ctx=layer.getContext('2d');
      // Navigation lights and rain belong to the scene even with the HUD off.
      layer.className='compatSignals';
      document.getElementById('scene').after(layer);
    }
    if(!ctx)return;
    layer.hidden=false;
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
    ctx.clearRect(0,0,w,h);
    for(const obj of lamps){
      const geo=obj.geometry,{position,lampColor,lampStrength,tint,activeLight,color,axis,reach}=geo.attributes;
      const rgb=lampColor??tint??color;
      if(!rgb&&!axis)continue;
      const strength=obj.material.uniforms?.intensity?.value??obj.material.uniforms?.alpha?.value??1;
      for(let i=0;i<Math.min(geo.drawRange.count,position.count);i++){
        if(activeLight&&!activeLight.getX(i))continue;
        const r=rgb?.getX(i)??1,g=rgb?.getY(i)??.83,b=rgb?.getZ(i)??.05;
        if(r+g+b<=0)continue;
        point.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld);
        if(axis){
          eye.subVectors(camera.position,point);
          if(eye.length()>reach.getX(i)||eye.x*axis.getX(i)+eye.z*axis.getY(i)<.82*eye.length())continue;
        }
        point.applyMatrix4(camera.matrixWorldInverse);
        const d=-point.z;
        if(d<camera.near||d>camera.far)continue;
        point.applyMatrix4(camera.projectionMatrix);
        const x=(point.x+1)*w*.5,y=(1-point.y)*h*.5;
        const sampleDepth=d*(geo.attributes.lampDepth?.getX(i)??1);
        // Ship lamps already include a small housing allowance. A second
        // three-metre bias here could show a lamp through a small boat.
        const allowance=geo.attributes.lampDepth?0:3;
        if(x<0||x>=w||y<0||y>=h||depth&&depth[Math.floor(y)*w+Math.floor(x)]*(sampleDepth-allowance)>1)continue;
        ctx.fillStyle='rgb('+Math.round(255*r)+','+Math.round(255*g)+','+Math.round(255*b)+')';
        const size=Math.min(3,.95+330/d);
        for(const k of [4,2,1]){
          ctx.globalAlpha=Math.min(1,strength*(lampStrength?.getX(i)??1)/(k*k));
          ctx.beginPath();ctx.arc(x,y,k*size,0,Math.PI*2);ctx.fill();
        }
      }
    }
    if(wet){
      ctx.strokeStyle='#d2ebff';ctx.globalAlpha=.21;
      const count=Math.min(1700,Math.sqrt(style.rain)*w*.28);
      ctx.beginPath();
      for(let i=0;i<count;i++){
        const f=.35+(i%31)/31;
        const x=((i*.618034+style.time*style.wind*f*.008)%1)*w;
        const y=((i*.43727+style.time*f*.88)%1)*h;
        ctx.moveTo(x,y);ctx.lineTo(x+style.wind*.32*f,y+8*f);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  return {draw,dispose:()=>layer?.remove()};
}
