// A small software depth pass for the existing Three.js models. Perspective
// division is deferred until after near-plane and waterline clipping.
const gamma=Uint8Array.from({length:4097},(_,i)=>{
  const c=i/4096;
  return Math.round(255*(c<.0031308?12.92*c:1.055*c**(1/2.4)-.055));
});
const srgb=x=>gamma[Math.max(0,Math.min(4096,x*4096|0))];
// Rotated four-sample pattern. The four sample centres occupy
// distinct rows and columns, so antennas and horizontal rails survive oblique camera angles.
const sampleX=[.375,.875,.125,.625];
const byte=x=>Math.max(0,Math.min(255,x+.5|0));
const pack=(r,g,b)=>byte(r)|(byte(g)<<8)|(byte(b)<<16)|0xff000000;
const average=(a,b,c,d)=>Math.round(.5*Math.sqrt(a*a+b*b+c*c+d*d));

// Use the same linear coverage mask as the GPU. Build mip levels once per sign.
const signs=new WeakMap();
function readSign(source,colour){
  if(signs.has(source))return signs.get(source);
  let {width:w,height:h}=source;
  const rgba=source.getContext('2d').getImageData(0,0,w,h).data;
  let alpha=new Uint8Array(w*h);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+1];
  const sign={r:srgb(colour.r),g:srgb(colour.g),b:srgb(colour.b),levels:[{w,h,alpha}]};
  while(!(w&1)&&!(h&1)&&h>2){
    const next=new Uint8Array(w*h/4);
    for(let y=0,k=0;y<h;y+=2)for(let x=0;x<w;x+=2){
      const i=y*w+x;
      next[k++]=(alpha[i]+alpha[i+1]+alpha[i+w]+alpha[i+w+1]+2)>>2;
    }
    w/=2;h/=2;alpha=next;sign.levels.push({w,h,alpha});
  }
  signs.set(source,sign);
  return sign;
}

export function makeRasterizer(){
  let buffer,width,height,camera,depth,modelView,instance,world;
  let halfX,halfY,focalX,focalY,near,far,water,day,fog,sun,haze;
  let vertices=new Float32Array(0),flags=new Uint8Array(0),cells=new Int32Array(0);
  let opacity,side,solid,hull;
  let image,rows,pending;
  const lettering=[];
  const a=new Float64Array(32),b=new Float64Array(32);
  function begin(pixels,w,h,cam,style){
    // Reuse the four depth and colour samples only on scanlines containing
    // models. An interrupted frame or resize invalidates the row layout.
    if(!rows||w!==width||h!==height||pending)rows=[];
    lettering.length=0;
    pending=true;
    if(buffer!==pixels||image.length!==w*h)image=new Uint32Array(pixels.buffer,pixels.byteOffset,w*h);
    buffer=pixels;width=w;height=h;camera=cam;
    if(depth?.length!==w*h)depth=new Float32Array(w*h);
    else depth.fill(0);
    modelView??=cam.matrixWorld.clone();
    instance??=cam.matrixWorld.clone();world??=cam.matrixWorld.clone();
    const p=cam.projectionMatrix.elements;
    halfX=w*.5*(1-p[8]);halfY=h*.5*(1+p[9]);
    focalX=w*.5*p[0];focalY=h*.5*p[5];
    near=cam.near;far=cam.far;water=style.seaY??0;
    day=style.day??1;fog=style.fog??[177,205,220];sun=style.sun??[.7,.7,0];
    haze=style.plan?0:Math.max(.000115,1.8/Math.max(120,style.visibility??12000))/
      (1+Math.max(0,cam.position.y)*.00135);
  }
  function clear(){
    depth=buffer=camera=image=null;
    rows=null;pending=false;
    lettering.length=0;
    vertices=new Float32Array(0);flags=new Uint8Array(0);cells=new Int32Array(0);
  }

  // A span covers sample points in [left,right). Interpolating 1/z in
  // screen space gives correct occlusion even at the bow and along the deck.
  function spans(top,bottom,x,y,slope,X,Y,S,dx,dy,base,color){
    const end=Math.min(height*4,Math.ceil(bottom*4-.5));
    for(let j=Math.max(0,Math.ceil(top*4-.5));j<end;j++){
      const row=(j+.5)*.25,lo=x+(row-y)*slope,hi=X+(row-Y)*S;
      const sample=j&3,ox=sampleX[sample],line=(j>>2)*width;
      const start=Math.max(0,Math.ceil(Math.min(lo,hi)-ox));
      const stop=Math.min(width,Math.ceil(Math.max(lo,hi)-ox));
      if(start>=stop)continue;
      const pixelRow=j>>2;
      const rowData=rows[pixelRow]??={left:width,right:0,Z:new Float32Array(width*4),C:new Uint32Array(width*4)};
      if(start<rowData.left)rowData.left=start;
      if(stop>rowData.right)rowData.right=stop;
      const {Z,C}=rowData;
      let z=base+dx*(start+ox)+dy*row;
      const offset=sample*width;
      if(opacity===1){
        for(let i=offset+start,e=offset+stop;i<e;i++,z+=dx){
          if(z>Z[i]){Z[i]=z;C[i]=color;}
        }
      }else{
        for(let i=offset+start,e=offset+stop;i<e;i++,z+=dx){
          if(z<=Z[i])continue;
          const old=Z[i]?C[i]:image[line+i-offset],inv=1-opacity;
          C[i]=pack((old&255)*inv+(color&255)*opacity,
            (old>>8&255)*inv+(color>>8&255)*opacity,
            (old>>16&255)*inv+(color>>16&255)*opacity);
          Z[i]=z;
        }
      }
    }
  }
  // Intersect each covered subpixel ray with the actual inclined stern
  // plane. Only paint samples immediately in front of opaque hull geometry.
  function paintSign(part){
    const source=part.material.alphaMap?.image;
    if(!source?.getContext||!source.width||!source.height||!part.material.visible)return;
    const {width:W,height:H}=part.geometry.parameters;
    const m=modelView.multiplyMatrices(camera.matrixWorldInverse,part.matrixWorld).elements;
    const nx=m[1]*m[6]-m[2]*m[5],ny=m[2]*m[4]-m[0]*m[6],nz=m[0]*m[5]-m[1]*m[4];
    const det=m[12]*nx+m[13]*ny+m[14]*nz;
    if(det>=0||m[14]>=-near||m[14]<=-far)return;
    let left=width,right=0,top=height,bottom=0;
    for(let i=0;i<4;i++){
      const u=W*(i&1 ? .5 : -.5),v=H*(i&2 ? .5 : -.5);
      const d=-m[14]-m[2]*u-m[6]*v;
      if(d<=near)return;
      const x=halfX+focalX*(m[12]+m[0]*u+m[4]*v)/d;
      const y=halfY-focalY*(m[13]+m[1]*u+m[5]*v)/d;
      left=Math.min(left,Math.floor(x));right=Math.max(right,Math.ceil(x));
      top=Math.min(top,Math.floor(y));bottom=Math.max(bottom,Math.ceil(y));
    }
    if(right-left<2||bottom<=top)return;
    const sign=readSign(source,part.material.color);
    const ux=m[5]*m[14]-m[6]*m[13],uy=m[6]*m[12]-m[4]*m[14],uz=m[4]*m[13]-m[5]*m[12];
    const vx=m[13]*m[2]-m[14]*m[1],vy=m[14]*m[0]-m[12]*m[2],vz=m[12]*m[1]-m[13]*m[0];
    const footprint=-m[14]*Math.max(source.width/(W*focalX),source.height/(H*focalY));
    const level=Math.max(0,Math.min(sign.levels.length-1,Math.floor(Math.log2(footprint))));
    const {alpha,w,h}=sign.levels[level];
    const air=m[14]*haze,transmission=Math.exp(-air*air),mist=1-transmission;
    const wm=part.matrixWorld.elements;
    const lit=.46+.14*wm[9]+.72*Math.max(0,wm[8]*sun[0]+wm[9]*sun[1]+wm[10]*sun[2]);
    const r=sign.r*lit*transmission*(.12+.88*day)+fog[0]*mist;
    const g=sign.g*lit*transmission*(.17+.83*day)+fog[1]*mist;
    const blue=sign.b*lit*transmission*(.26+.74*day)+fog[2]*mist;
    for(let y=Math.max(0,top);y<Math.min(height,bottom);y++){
      const row=rows[y];if(!row||!row.right)continue;
      const {Z,C}=row;
      for(let s=0;s<4;s++){
        const Y=(halfY-y-(s+.5)*.25)/focalY;
        for(let x=Math.max(row.left,left);x<Math.min(row.right,right);x++){
          const i=x+s*width,z=Z[i];
          if(!z)continue;
          const X=(x+sampleX[s]-halfX)/focalX,q=nx*X+ny*Y-nz;
          const inv=q/det;
          if(inv<=z||1/z-1/inv>1.5)continue;
          const u=.5+(ux*X+uy*Y-uz)/(W*q),v=.5-(vx*X+vy*Y-vz)/(H*q);
          if(u<0||u>=1||v<0||v>=1)continue;
          const f=alpha[Math.floor(v*h)*w+Math.floor(u*w)]/255;
          if(!f)continue;
          const old=C[i];
          C[i]=pack((old&255)*(1-f)+r*f,(old>>8&255)*(1-f)+g*f,(old>>16&255)*(1-f)+blue*f);
        }
      }
    }
  }
  // Average only covered spans, in approximately linear light, so that
  // bright masts and railings remain visible against the darker hull.
  function resolve(){
    for(const part of lettering)paintSign(part);
    for(let y=0;y<height;y++){
      const rowData=rows[y];if(!rowData||!rowData.right)continue;
      const {left,right,C,Z}=rowData;
      rowData.right=0;rowData.left=width;
      for(let x=left;x<right;x++){
        const i=y*width+x,o=x,P=o+width,Q=P+width,R=Q+width;
        const za=Z[o],zb=Z[P],zc=Z[Q],zd=Z[R];
        const max=Math.max(za,zb,zc,zd);
        if(!max)continue;
        depth[i]=max;
        Z[o]=Z[P]=Z[Q]=Z[R]=0;
        const bg=image[i],a=za?C[o]:bg,b=zb?C[P]:bg,c=zc?C[Q]:bg,d=zd?C[R]:bg;
        if(a===b&&a===c&&a===d){image[i]=a;continue;}
        const r=average(a&255,b&255,c&255,d&255);
        const g=average(a>>8&255,b>>8&255,c>>8&255,d>>8&255);
        const blue=average(a>>16&255,b>>16&255,c>>16&255,d>>16&255);
        image[i]=r|(g<<8)|(blue<<16)|0xff000000;
      }
    }
    pending=false;
  }

  let baseR,baseG,baseB,diffuse,up;
  function triangle(v,i,j,k){
    const da=v[i+2],db=v[j+2],dc=v[k+2],za=1/da,zb=1/db,zc=1/dc;
    let x=halfX+v[i]*za,y=halfY+v[i+1]*za;
    let u=halfX+v[j]*zb,t=halfY+v[j+1]*zb;
    let X=halfX+v[k]*zc,Y=halfY+v[k+1]*zc;
    const area=(u-x)*(Y-y)-(X-x)*(t-y);
    if(Math.abs(area)<.004||side===0&&area>0||side===1&&area<0)return;
    const dx=((zb-za)*(Y-y)-(zc-za)*(t-y))/area;
    const dy=((zc-za)*(u-x)-(zb-za)*(X-x))/area;
    const base=za-x*dx-y*dy;
    const sign=area<0?1:-1;
    const ambient=.46+.14*up*sign;
    const direct=Math.max(0,diffuse*sign);
    // The software renderer shades sRGB bytes, so use a restrained
    // daylight range here instead of the linear RGB shader multipliers.
    const lit=solid?1:hull?.90+.035*up*sign+.085*direct:ambient+direct*.72;
    const air=(da+db+dc)*haze/3,transmission=Math.exp(-air*air);
    const weight=lit*transmission,mist=1-transmission;
    const r=baseR*weight*(solid?1:hull?.31+.69*day:.12+.88*day)+fog[0]*mist;
    const g=baseG*weight*(solid?1:hull?.34+.66*day:.17+.83*day)+fog[1]*mist;
    const blue=baseB*weight*(solid?1:hull?.40+.60*day:.26+.74*day)+fog[2]*mist;
    let temp;
    if(y>t){temp=y;y=t;t=temp;temp=x;x=u;u=temp;}
    if(t>Y){temp=t;t=Y;Y=temp;temp=u;u=X;X=temp;}
    if(y>t){temp=y;y=t;t=temp;temp=x;x=u;u=temp;}
    const slope=(X-x)/(Y-y),color=pack(r,g,blue);
    if(y<t)spans(y,t,x,y,slope,x,y,(u-x)/(t-y),dx,dy,base,color);
    if(t<Y)spans(t,Y,x,y,slope,u,t,(X-u)/(Y-t),dx,dy,base,color);
  }

  // Only triangles crossing a clip plane use the two tiny polygon buffers.
  function clip(src,dst,n,axis,limit,sign){
    let out=0,last=n-4,d=(src[last+axis]-limit)*sign;
    for(let i=0;i<n;i+=4){
      const e=(src[i+axis]-limit)*sign;
      if((d<0)!==(e<0)){
        const f=d/(d-e);
        for(let k=0;k<4;k++)dst[out++]=src[last+k]+(src[i+k]-src[last+k])*f;
      }
      if(e>=0)for(let k=0;k<4;k++)dst[out++]=src[i+k];
      d=e;last=i;
    }
    return out;
  }
  function clipped(i,j,k,mask){
    for(let q=0;q<4;q++){
      a[q]=vertices[i+q];a[q+4]=vertices[j+q];a[q+8]=vertices[k+q];
    }
    let src=a,n=12;
    for(let bit=1;bit<=4;bit*=2){
      if(!(mask&bit))continue;
      const dst=src===a?b:a;
      n=clip(src,dst,n,bit===4?3:2,bit===4?0:bit===1?near:far,bit===2?-1:1);
      if(n<12)return;
      src=dst;
    }
    for(let q=8;q<n;q+=4)triangle(src,0,q-4,q);
  }

  function mesh(g,matrix,material,instances,id,land){
    const attrs=g.attributes,pos=attrs.position;
    if(!pos||!pos.count)return;
    const mv=modelView.multiplyMatrices(camera.matrixWorldInverse,matrix).elements;
    const w=matrix.elements;
    if(!g.boundingSphere)g.computeBoundingSphere();
    const c=g.boundingSphere.center,radius=g.boundingSphere.radius*matrix.getMaxScaleOnAxis();
    const d=-(mv[2]*c.x+mv[6]*c.y+mv[10]*c.z+mv[14]);
    if(d+radius<near||d-radius>far)return;
    const sx=focalX*(mv[0]*c.x+mv[4]*c.y+mv[8]*c.z+mv[12])+halfX*d;
    const sy=-focalY*(mv[1]*c.x+mv[5]*c.y+mv[9]*c.z+mv[13])+halfY*d;
    if(sx < -radius*(focalX+Math.abs(halfX))||sx-width*d>radius*(focalX+Math.abs(width-halfX))||
       sy < -radius*(focalY+Math.abs(halfY))||sy-height*d>radius*(focalY+Math.abs(height-halfY)))return;
    if(flags.length<pos.count){
      flags=new Uint8Array(pos.count);vertices=new Float32Array(pos.count*4);
      cells=new Int32Array(pos.count);
    }
    const v=vertices,p=pos.array;
    let shared=127;
    for(let i=0;i<pos.count;i++){
      const x=p[i*3],y=p[i*3+1],z=p[i*3+2],o=i*4;
      const Z=v[o+2]=-(mv[2]*x+mv[6]*y+mv[10]*z+mv[14]);
      const X=v[o]=focalX*(mv[0]*x+mv[4]*y+mv[8]*z+mv[12]);
      const Y=v[o+1]=-focalY*(mv[1]*x+mv[5]*y+mv[9]*z+mv[13]);
      const h=v[o+3]=w[1]*x+w[5]*y+w[9]*z+w[13]-water+(land ? .6 : 0);
      const mask=(Z<near?1:Z>far?2:0)|(h<0?4:0)|(X< -halfX*Z?8:0)|
        (X>(width-halfX)*Z?16:0)|(Y< -halfY*Z?32:0)|(Y>(height-halfY)*Z?64:0);
      shared&=flags[i]=mask;
      // Pack the row and column of the next sample. Fine railings
      // and faraway terrain often span no sample in one of the two axes.
      if(!mask)cells[i]=Math.ceil(4*(halfX+X/Z)-.5)|(Math.ceil(4*(halfY+Y/Z)-.5)<<16);
    }
    if(shared)return;
    const ir=instances?instances[id*3]:1,ig=instances?instances[id*3+1]:1,ib=instances?instances[id*3+2]:1;
    const index=g.index?.array,count=index?.length??pos.count,range=g.drawRange;
    // Object-to-world cofactor matrix transforms face normals correctly,
    // including the nonuniform length and beam scales of AIS vessels.
    const xx=w[5]*w[10]-w[6]*w[9],yx=w[6]*w[8]-w[4]*w[10],zx=w[4]*w[9]-w[5]*w[8];
    const xy=w[9]*w[2]-w[10]*w[1],yy=w[10]*w[0]-w[8]*w[2],zy=w[8]*w[1]-w[9]*w[0];
    const xz=w[1]*w[6]-w[2]*w[5],yz=w[2]*w[4]-w[0]*w[6],zz=w[0]*w[5]-w[1]*w[4];
    const multi=Array.isArray(material);
    for(let part=0;part<(multi?g.groups.length:1);part++){
      const group=multi?g.groups[part]:null,mat=multi?material[group.materialIndex]:material;
      if(!mat||mat.visible===false||mat.opacity<=0||mat.map&&mat.transparent)continue;
      side=land?2:mat.side;solid=mat.isMeshBasicMaterial;
      hull=mat.userData?.hullEnamel;
      opacity=mat.transparent?mat.opacity:1;
      const col=mat.color,cr=(col?.r??1)*ir,cg=(col?.g??1)*ig,cb=(col?.b??1)*ib;
      const rgb=mat.vertexColors&&attrs.color,colors=rgb?.array,stride=rgb?.itemSize;
      const factor=rgb?.normalized?1/(3*255):1/3;
      const bareLand=land&&(!col||col.r===1&&col.g===1&&col.b===1)&&!instances;
      const profile=attrs.profile?.array;
      const red=srgb(cr),green=srgb(cg),blue=srgb(cb);
      const start=Math.max(range.start,group?.start??0);
      const end=Math.min(count,range.start+range.count,group?group.start+group.count:count);
      for(let q=start;q+2<end;q+=3){
        const i=index?index[q]:q,j=index?index[q+1]:q+1,k=index?index[q+2]:q+2;
        if(flags[i]&flags[j]&flags[k])continue;
        const edges=flags[i]|flags[j]|flags[k],mask=edges&7;
        const span=(cells[i]^cells[j])|(cells[i]^cells[k]);
        if(!edges&&((span&65535)===0||(span>>16)===0))continue;
        const ax=p[j*3]-p[i*3],ay=p[j*3+1]-p[i*3+1],az=p[j*3+2]-p[i*3+2];
        const bx=p[k*3]-p[i*3],by=p[k*3+1]-p[i*3+1],bz=p[k*3+2]-p[i*3+2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const dx=xx*nx+xy*ny+xz*nz,dy=yx*nx+yy*ny+yz*nz,dz=zx*nx+zy*ny+zz*nz;
        const norm=1/Math.sqrt(dx*dx+dy*dy+dz*dz);
        up=dy*norm;diffuse=(dx*sun[0]+dy*sun[1]+dz*sun[2])*norm;
        if(colors){
          const u=i*stride,t=j*stride,s=k*stride;
          baseR=srgb(cr*(colors[u]+colors[t]+colors[s])*factor);
          baseG=srgb(cg*(colors[u+1]+colors[t+1]+colors[s+1])*factor);
          baseB=srgb(cb*(colors[u+2]+colors[t+2]+colors[s+2])*factor);
        }else if(profile){
          const wall=147+Math.abs(profile[i*2]%1)*46;
          baseR=wall+6;baseG=wall;baseB=wall-7;
        }else if(bareLand){
          const forest=Math.min(1,Math.max(0,(v[4*i+3]+v[4*j+3]+v[4*k+3])/90));
          baseR=115-forest*53;baseG=126-forest*26;baseB=117-forest*46;
        }else{
          baseR=red;baseG=green;baseB=blue;
        }
        if(mask)clipped(i*4,j*4,k*4,mask);
        else triangle(v,i*4,j*4,k*4);
      }
    }
  }
  function draw(object,options={}){
    function visit(part){
      if(!part.isMesh)return;
      if(part.userData.lettering){lettering.push(part);return;}
      if(part.isInstancedMesh){
        for(let i=0;i<part.count;i++){
          part.getMatrixAt(i,instance);
          world.multiplyMatrices(part.matrixWorld,instance);
          const g=part.geometry,far=g.userData.silhouette;
          const small=far&&
            (world.elements[12]-camera.position.x)**2+(world.elements[14]-camera.position.z)**2>(1.7*focalY)**2;
          mesh(small?far:g,world,part.material,part.instanceColor?.array,i,options.land);
        }
      }else mesh(part.geometry,part.matrixWorld,part.material,null,0,options.land);
    }
    if(object.isMesh){if(object.visible)visit(object);return;}
    object.updateMatrixWorld(true);
    object.traverseVisible(visit);
  }
  return {begin,draw,resolve,clear,get depth(){return depth;}};
}
