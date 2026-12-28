import {sceneryFeatures} from './watch-vector.js';
import {portFittings} from './port-fittings.js';
import {plateau,combineRoofs} from './port-plateau.js';
import {dx,wrap,clamp,metres,latitude} from './watch-geo.js';
import {inCuba,cubaTerrainOnly} from './watch-cuba.js';

// Stream only local scenery. The two grids (relief + imagery and buildings)
// have independent visibility and eviction distances. No ships or URLs persist.
const imagery='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/';
const terrain='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
function surface(size){
  const c=document.createElement('canvas');c.width=c.height=size;return c.getContext('2d');
}
function closeMesh(m){
  if(!m)return;
  m.removeFromParent();m.geometry.dispose();m.material.map?.dispose();m.material.dispose();
}
function relief(rgba){
  const get=(x,y)=>{const p=4*(clamp(x,0,255)+256*clamp(y,0,255));return Math.max(0,rgba[p]*256+rgba[p+1]+rgba[p+2]/256-32768);};
  return (s,t)=>{
    const u=s*256-.5,v=t*256-.5,x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y;
    return (1-b)*((1-a)*get(x,y)+a*get(x+1,y))+b*((1-a)*get(x,y+1)+a*get(x+1,y+1));
  };
}

export function watchLand(T,scene,map,signal){
  const tiles=new Map(),dem=new Map(),pool=[];
  let active=0,busy=0,lastKey='',endpoint,stamp=0;
  async function read(url,ctrl,image=false){
    const r=await fetch(url,{signal:AbortSignal.any([signal,ctrl.signal,AbortSignal.timeout(12000)]),
      credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error('Tile '+r.status);
    return image?createImageBitmap(await r.blob()):r.arrayBuffer();
  }
  function heights(t){
    const m=2**(t.z-10),i=Math.floor(t.i/m),j=Math.floor(t.j/m),key=i+'/'+j;
    if(!dem.has(key)){
      const ctrl=new AbortController();
      const data=read(terrain+'10/'+key+'.png',ctrl,true).then(img=>{
        const ctx=surface(256);ctx.drawImage(img,0,0);img.close();return relief(ctx.getImageData(0,0,256,256).data);
      }).catch(()=>null);
      dem.set(key,{data,ctrl});
    }
    const ref=dem.get(key);ref.used=stamp;
    return ref.data.then(fn=>{
      if(!fn)t.noHeight=true;
      return fn?(u,v)=>fn((t.i%m+u)/m,(t.j%m+v)/m):()=>0;
    });
  }
  function plane(t,shore,image,alt){
    const ctx=t.surface=surface(512);
    if(image){ctx.drawImage(image,0,0,512,512);image.close();}
    else{ctx.fillStyle='#718069';ctx.fillRect(0,0,512,512);t.noImage=true;}
    ctx.save();
    if(shore){
      ctx.globalCompositeOperation='destination-out';ctx.fill(shore);
    }else{
      ctx.globalCompositeOperation='destination-in';
      ctx.setTransform(t.n*512/1e6,0,0,t.n*512/1e6,-t.i*512,-t.j*512);
      ctx.fill(map.cuba().path(),'evenodd');
    }
    ctx.restore();
    const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const geo=new T.PlaneGeometry(1,1,64,64);geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    for(let k=0;k<pos.count;k++){
      const u=pos.getX(k)+.5,v=pos.getZ(k)+.5;
      const h=alt(u,v);
      pos.setY(k,(.75+Math.max(0,h-1.6))/t.span);
    }
    geo.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.49});
    return new T.Mesh(geo,mat);
  }
  function buildings(t,outlines,alt){
    const pts=[],shades=[],s=t.span/512,color=new T.Color();
    function vert(x,y,z,k){
      pts.push(x/512-.5,y/t.span,z/512-.5);
      shades.push(color.r*k,color.g*k,color.b*k);
    }
    for(const r of outlines){
      if(r.length<6)continue;
      let x=0,y=0,area=0;
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        x+=r[i];y+=r[i+1];area+=r[j]*r[i+1]-r[i]*r[j+1];
      }
      x*=2/r.length;y*=2/r.length;
      if(area*s*s<75||x<0||x>=512||y<0||y>=512)continue;
      const top=alt(x/512,y/512)+r.height;
      const v=(Math.abs(Math.round(x+y*7))%19)/19;
      color.setHex(r.height>40?0x91a9b5:v<.32?0xbdb8b2:v<.69?0xd8d0c2:0xb5c4c8);
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        const a=r[j],b=r[j+1],c=r[i],d=r[i+1];
        vert(a,0,b,.44);vert(a,top,b,.94);vert(c,top,d,.94);
        vert(c,top,d,.94);vert(c,0,d,.44);vert(a,0,b,.44);
        vert(x,top,y,1);vert(c,top,d,1);vert(a,top,b,1);
      }
    }
    if(!pts.length)return null;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    geo.computeVertexNormals();
    return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  // Merge detail into the existing relief surface. Never draw two coincident
  // land meshes. The relief grid owns the water mask at all zoom levels.
  function blend(t){
    const parent=tiles.get('12/'+Math.floor(t.i/4)+'/'+Math.floor(t.j/4));
    if(!parent?.surface||!t.patch)return;
    const ctx=parent.surface,texture=parent.mesh.material.map;
    if(ctx.canvas.width===512){
      const bigger=surface(1024);bigger.drawImage(ctx.canvas,0,0,1024,1024);
      parent.surface=bigger;
      const replacement=new T.CanvasTexture(bigger.canvas);
      replacement.colorSpace=T.SRGBColorSpace;replacement.anisotropy=4;
      parent.mesh.material.map=replacement;texture.dispose();
    }
    const x=t.i%4*256,y=t.j%4*256;
    parent.surface.globalCompositeOperation='source-atop';
    parent.surface.drawImage(t.patch,x,y);
    parent.surface.globalCompositeOperation='source-over';
    parent.mesh.material.map.needsUpdate=true;
    t.patch=null;
  }
  function closeWaterfront(t,shore,edges,zone,outlines,alt,img){
    const s=t.span/512,ctx=surface(256),built=new Path2D();
    if(img){ctx.drawImage(img,0,0,256,256);img.close();}
    ctx.scale(.5,.5);
    ctx.fillStyle='rgba(19,30,42,.31)';
    const shadow=new Path2D();
    for(const p of outlines){
      if(p.length<6)continue;
      const r=Math.min(95,p.height/s);
      built.moveTo(p[0],p[1]);
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[j],b=p[j+1],x=p[i],y=p[i+1];
        built.lineTo(x,y);
        if((x-a)*.85+(y-b)*.53<=0)continue;
        shadow.moveTo(a,b);shadow.lineTo(x,y);
        shadow.lineTo(x-.78*r,y+1.25*r);shadow.lineTo(a-.78*r,b+1.25*r);shadow.closePath();
      }
      built.closePath();
    }
    ctx.fill(shadow);
    ctx.globalCompositeOperation='destination-out';ctx.fill(shore);
    if(img)t.patch=ctx.canvas;
    if(!edges.length)return;
    const probe=surface(1),inside=(path,x,z)=>probe.isPointInPath(path,x/s,z/s);
    const dock=portFittings({T,edges:edges.map(e=>e.map(v=>v*s)),detail:false,
      ground:(x,z)=>.75+Math.max(0,alt(x/t.span,z/t.span)-1.6),
      contains:(x,z)=>x>=0&&z>=0&&x<t.span&&z<t.span,
      land:(x,z)=>!inside(shore,x,z),industrial:(x,z)=>inside(zone,x,z),occupied:(x,z)=>inside(built,x,z)});
    if(!dock.children.length){dock.userData.dispose();return;}
    t.dock=dock;t.offset=dock.position.clone();dock.visible=false;scene.add(dock);
  }
  async function build(t){
    const block=t.z===14;
    const lat=latitude(t.y),lon=t.x*360-180;
    const terrainOnly=cubaTerrainOnly(lon,lat);
    if(block&&terrainOnly)return;
    const local=inCuba(lon,lat)&&map.cuba();
    const url=endpoint?.replace('{z}',t.z).replace('{x}',t.i).replace('{y}',t.j);
    const buf=url?await read(url,t.ctrl).catch(err=>{if(!local)throw err;return null;}):null;
    if(t.ctrl.signal.aborted||signal.aborted)return;
    if(!buf&&(!local||block))return;
    const zone=new Path2D(),edges=[];
    const {shore,outlines}=buf?sceneryFeatures(buf,block,zone,edges):{shore:null,outlines:[]};
    // Water-only tiles do not need imagery or height samples.
    if(shore&&(!block||!outlines.length)){
      const c=surface(24);c.scale(24/512,24/512);c.fill(shore);
      const mask=c.getImageData(0,0,24,24).data;
      if(mask.every((b,i)=>i%4!==3||b===255))return;
    }
    const japan=block&&((lat>=30&&lat<=45.7&&lon>=129.2&&lon<=146.1)||(lat>24&&lat<28&&lon>122.6&&lon<130));
    const photo=imagery+t.z+'/'+t.j+'/'+t.i+'.jpg';
    const gsi='https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/'+t.z+'/'+t.i+'/'+t.j+'.jpg';
    const near=!block||t.rank<3;
    const [alt,img]=await Promise.all([heights(t),near&&!terrainOnly?read(japan?gsi:photo,t.ctrl,true)
      .catch(()=>japan?read(photo,t.ctrl,true).catch(()=>null):null):null]);
    if(t.ctrl.signal.aborted||signal.aborted){img?.close();return;}
    const roofs=japan&&near?combineRoofs(outlines,await plateau(t.i,t.j,t.ctrl.signal).catch(()=>null)):outlines;
    if(t.ctrl.signal.aborted||signal.aborted){img?.close();return;}
    if(block&&near)closeWaterfront(t,shore,edges,zone,roofs,alt,img);
    t.mesh=block?buildings(t,roofs,alt):plane(t,shore,img,alt);
    if(t.mesh){t.mesh.visible=false;scene.add(t.mesh);}
    if(block)blend(t);
    else for(const other of tiles.values())if(other.patch)blend(other);
  }
  function pump(){
    while(active<5&&pool.length&&!signal.aborted){
      const t=pool.shift();if(t.ctrl.signal.aborted)continue;
      active++;
      build(t).catch(()=>{t.error=true;}).finally(()=>{active--;t.done=true;pump();});
    }
  }
  function trim(){
    for(const [key,t] of tiles)if(!t.want){
      t.ctrl.abort();closeMesh(t.mesh);
      if(t.dock){t.dock.removeFromParent();t.dock.userData.dispose();}
      tiles.delete(key);
    }
    for(const [key,e] of dem)if(e.used<stamp-8){e.ctrl.abort();dem.delete(key);}
  }
  function sync(cam){
    endpoint=map.source();
    if(!endpoint&&!(map.cuba()&&map.failure()&&inCuba(cam.x*360-180,latitude(cam.y))))return;
    const cap=cam.width<700?1:2;
    const levels=cam.zoom>12.6?[[12,1],[14,cap]]:[[12,cam.zoom<11.8?2:1]];
    const key=[Math.floor(wrap(cam.x)*16384),Math.floor(cam.y*16384),JSON.stringify(levels)].join(':');
    if(lastKey===key)return;
    lastKey=key;stamp++;
    for(const t of tiles.values())t.want=false;
    for(const [z,r] of levels){
      const n=2**z,cx=Math.floor(wrap(cam.x)*n),cy=Math.floor(cam.y*n);
      for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
        const i=(cx+a+n)%n,j=cy+b;
        if(j<0||j>=n)continue;
        const id=z+'/'+i+'/'+j;
        // Promote a distant row of buildings when the camera reaches it.
        const existing=tiles.get(id);
        if(existing&&z===14&&existing.rank>=3&&Math.hypot(a,b)<1.5){
          existing.ctrl.abort();closeMesh(existing.mesh);tiles.delete(id);
        }
        if(!tiles.has(id)){
          const t={i,j,z,n,x:(i+.5)/n,y:(j+.5)/n,span:metres(latitude((j+.5)/n))/n,
            ctrl:new AbortController(),rank:Math.hypot(a,b)+(z===14?1.5:0)};
          tiles.set(id,t);pool.push(t);
        }
        tiles.get(id).want=true;
      }
    }
    trim();pool.sort((a,b)=>a.rank-b.rank);pump();
  }
  function draw(cam,metric){
    sync(cam);busy=0;let failed=map.failure(),degraded=false;
    for(const t of tiles.values()){
      if(!t.done)busy++;
      if(t.error)failed=true;
      if(t.noHeight||t.noImage)degraded=true;
      const scale=metric/t.n;
      if(t.dock){
        t.dock.visible=true;t.dock.scale.setScalar(scale/t.span);
        t.dock.position.set(dx(t.x-cam.x)*metric+(t.offset.x/t.span-.5)*scale,0,
          (t.y-cam.y)*metric+(t.offset.z/t.span-.5)*scale);
      }
      if(!t.mesh)continue;
      t.mesh.scale.setScalar(scale);t.mesh.visible=true;
      t.mesh.position.set(dx(t.x-cam.x)*metric,0,(t.y-cam.y)*metric);
    }
    return failed?'missing':busy||!endpoint?'loading':degraded?'limited':'';
  }
  function clear(){
    lastKey='';stamp+=10;pool.length=0;
    for(const t of tiles.values())t.want=false;
    trim();
  }
  signal.addEventListener('abort',clear,{once:true});
  return {draw,clear};
}
