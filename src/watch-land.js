import {omitTerrain} from './globe-geo.js';
import {sceneryFeatures} from './watch-vector.js';
import {portFittings} from './port-fittings.js';
import {plateau,combineRoofs} from './port-plateau.js';
import {dx,wrap,clamp,metres,latitude,mercator} from './watch-geo.js';
import {inCuba,cubaTerrainOnly} from './watch-cuba.js';
import {shoreStroke} from './watch-regional.js';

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

// Regional roof packs and Tokyo Bay's relief use the metre frame of the
// original voyage. Only the tile edges are projected here. Building vertices
// stay in local coordinates until the containing tile is visible.
function metreFrame(t){
  const x=(t.i/t.n*360-180-139.75)*91000,z=(35.25-latitude(t.j/t.n))*111000;
  return {x,z,w:360*91000/t.n,d:(35.25-latitude((t.j+1)/t.n))*111000-z};
}
function sample(grid,width,cols,rows){
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,p=i+j*width;
    if(i<0||j<0||i>=cols-1||j>=rows-1)return 0;
    return Math.max(0,(grid[p]*(1-a)+grid[p+1]*a)*(1-b)+(grid[p+width]*(1-a)+grid[p+width+1]*a)*b);
  };
}
function bayRelief(pts){
  // Resample the already-loaded coast triangles on a 200 m grid. Coastal
  // vertices have a low elevation and keep the breakwaters near sea level.
  const w=264,h=394,grid=new Float32Array(w*h),count=new Uint16Array(w*h);
  for(let k=0;k<pts.length;k+=3){
    const i=Math.round((pts[k]+13800)/200),j=Math.round((pts[k+2]+50200)/200);
    if(i<0||j<0||i>=w||j>=h)continue;
    grid[i+j*w]+=pts[k+1];count[i+j*w]++;
  }
  for(let k=0;k<grid.length;k++)if(count[k])grid[k]/=count[k];
  const get=sample(grid,w,w,h);
  return (x,z)=>get((x+13800)/200,(z+50200)/200);
}
function chartRelief(elevation){
  const grids=(elevation?.grids||[elevation]).filter(g=>g?.h&&g.lon?.length>1&&g.lat?.length>1)
    .map(({lon,lat,h})=>({x:lon[0],z:lat[0],w:lon.at(-1),s:lat.at(-1),
      kx:(lon.length-1)/(lon.at(-1)-lon[0]),kz:(lat.length-1)/(lat.at(-1)-lat[0]),
      get:sample(h,lon.length,lon.length,lat.length)}));
  return (lon,lat)=>{
    const g=grids.find(g=>lon>=g.x&&lon<=g.w&&lat<=g.z&&lat>=g.s);
    return g?g.get((lon-g.x)*g.kx,(lat-g.z)*g.kz):0;
  };
}
function landColour(ctx,t,alt,local){
  const size=ctx.canvas.width,relief=surface(128),rgba=relief.createImageData(128,128);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const u=(i+.5)/128,v=(j+.5)/128,k=4*(i+j*128),h=alt(u,v);
    const x=t.i*128+i,z=t.j*128+j;
    const green=clamp((h-5)/42,0,1);
    const tone=4*Math.sin(x*.29+z*.45)+4*Math.cos(x*.13-z*.07)+3*Math.sin(x*7+z*41);
    rgba.data[k]=155-77*green+tone;
    rgba.data[k+1]=160-53*green+tone;
    rgba.data[k+2]=144-69*green+tone;
    rgba.data[k+3]=255;
  }
  relief.putImageData(rgba,0,0);ctx.drawImage(relief.canvas,0,0,size,size);
  ctx.save();
  if(t.cells){
    const {x,z,w,d}=t.frame,paths=Array.from({length:11},()=>new Path2D());
    ctx.setTransform(size/w,0,0,size/d,0,0);
    for(const [a,b,c,e,rows] of t.cells){
      if(a>x+w||b>z+d||c<x||e<z)continue;
      for(const [code,...p] of rows){
        const path=paths[code];
        path.moveTo(a-x+p[0],b-z+p[1]);
        for(let k=2;k<p.length;k+=2)path.lineTo(a-x+p[k],b-z+p[k+1]);
        if(code<6)path.closePath();
      }
    }
    for(const [code,color] of [[3,'#b9afa7ac'],[1,'#8caa64'],[2,'#476e4b'],[4,'#848d93'],[5,'#cbb998']]){
      ctx.fillStyle=color;ctx.fill(paths[code]);
    }
    ctx.lineCap=ctx.lineJoin='round';
    for(let code=6;code<=10;code++){
      const w=[5,7,10,14,4][code-6];
      ctx.lineWidth=w+5;ctx.strokeStyle='#dedac9';ctx.stroke(paths[code]);
      ctx.lineWidth=w;ctx.strokeStyle=code===10?'#716357':'#686f71';ctx.stroke(paths[code]);
    }
  }
  if(local){
    ctx.setTransform(t.n*size/1e6,0,0,t.n*size/1e6,-t.i*size,-t.j*size);
    ctx.lineWidth=2.8e6/(t.n*size);ctx.strokeStyle='#e4d9b9';ctx.stroke(shoreStroke(local));
  }
  ctx.restore();
}

export function watchLand(T,scene,map,signal){
  const tiles=new Map(),dem=new Map(),pool=[],packed=new Map();
  let active=0,busy=0,lastKey='',endpoint,stamp=0;
  let bayHeight,cover,landForms;
  function packedTile(entry){
    if(!packed.has(entry))packed.set(entry,{data:T.readPack(entry).catch(()=>null)});
    const ref=packed.get(entry);ref.used=stamp;
    return ref.data;
  }
  function localHeight(t){
    const {x,z,w,d}=t.frame;
    if(t.bay){
      bayHeight??=bayRelief(T.terrain.positions);
      return (u,v)=>bayHeight(x+u*w,z+v*d);
    }
    const height=map.chart()?.relief??chartRelief(map.chart()?.elevation);
    return (u,v)=>height(139.75+(x+u*w)/91000,35.25-(z+v*d)/111000);
  }
  async function localRoofs(t,local){
    const {x,z,w,d}=t.frame,chart=map.chart();
    const result=[],probe=surface(1);
    const groups=t.bay?['shore','tokyo']:chart?.key==='west'?['west']:[];
    const entries=groups.flatMap(key=>T.tilesFor(key)).filter(m=>
      m.x+m.side/2>=x&&m.x-m.side/2<x+w&&m.z+m.side/2>=z&&m.z-m.side/2<z+d);
    const packs=await Promise.all(entries.map(packedTile));
    if(signal.aborted||t.ctrl.signal.aborted)return result;
    for(const pack of packs){
      if(!pack)continue;
      const tanks=new Set(pack.tanks);
      for(const [index,row] of pack.rows.entries()){
        const a=row[1]-x,b=row[2]-z;
        if(a<0||a>=w||b<0||b>=d)continue;
        const ring=[];
        for(let i=3;i<row.length;i+=2)ring.push((a+row[i]/2)*512/w,(b+row[i+1]/2)*512/d);
        ring.height=row[0];ring.tank=tanks.has(index);ring.local=true;
        result.push(ring);
      }
    }
    if(groups.length)return result;
    for(const [lon,lat,width,depth,height,bearing] of chart?.buildings||[]){
      const x0=(lon-139.75)*91000-x,y0=(35.25-lat)*111000-z;
      if(x0<0||x0>=w||y0<0||y0>=d)continue;
      const p=mercator(lon,lat);
      if(!probe.isPointInPath(local,p.x*1e6,p.y*1e6,'evenodd'))continue;
      const theta=(bearing-90)*Math.PI/180,c=Math.cos(theta)*256/t.span,s=Math.sin(theta)*256/t.span;
      const ring=[];
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])
        ring.push(x0*512/w+c*width*i-s*depth*j,y0*512/d+s*width*i+c*depth*j);
      ring.height=height;ring.local=true;
      result.push(ring);
    }
    return result;
  }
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
      return fn?(u,v)=>fn((t.i%m+u)/m,(t.j%m+v)/m):localHeight(t);
    });
  }
  function plane(t,shore,image,alt,forms){
    const size=t.cells?1024:512,ctx=t.surface=surface(size);
    if(image){ctx.drawImage(image,0,0,size,size);image.close();}
    else{landColour(ctx,t,alt,shore?null:t.local);t.noImage=true;}
    ctx.save();
    if(shore){
      ctx.scale(size/512,size/512);
      ctx.globalCompositeOperation='destination-out';ctx.fill(shore);
    }else{
      ctx.globalCompositeOperation='destination-in';
      ctx.setTransform(t.n*size/1e6,0,0,t.n*size/1e6,-t.i*size,-t.j*size);
      ctx.fill(t.local,'evenodd');
    }
    ctx.restore();
    const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    // Drape the 64×64 Blender sheet on this tile. Preserve local chart UVs.
    const geo=forms?.meshes.AtlasTile.clone()??new T.PlaneGeometry(1,1,64,64).rotateX(-Math.PI/2);
    if(forms){
      geo.scale(1/64,1,1/64).translate(-.5,0,-.5);
      const p=geo.attributes.position,uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)+.5;uv[i*2+1]=.5-p.getZ(i);}
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const pos=geo.attributes.position;
    for(let k=0;k<pos.count;k++){
      const u=pos.getX(k)+.5,v=pos.getZ(k)+.5;
      const h=alt(u,v);
      pos.setY(k,(.75+Math.max(0,h-1.6))/t.span);
    }
    geo.computeVertexNormals();geo.boundingBox=null;geo.boundingSphere=null;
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
      if((r.local?Math.abs(area):area)*s*s<75||(!r.local&&(x<0||x>=512||y<0||y>=512)))continue;
      const top=alt(x/512,y/512)+r.height;
      const v=(Math.abs(Math.round(x+y*7))%19)/19;
      color.setHex(r.height>40?0x91a9b5:v<.32?0xbdb8b2:v<.69?0xd8d0c2:0xb5c4c8);
      const footprint=r.local?[]:null;
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        const a=r[j],b=r[j+1],c=r[i],d=r[i+1];
        vert(a,0,b,.44);vert(a,top,b,.94);vert(c,top,d,.94);
        vert(c,top,d,.94);vert(c,0,d,.44);vert(a,0,b,.44);
        if(footprint)footprint.push(new T.Vector2(c,d));
        else{vert(x,top,y,1);vert(c,top,d,1);vert(a,top,b,1);}
      }
      if(footprint){
        // Concave warehouse roofs and courtyards need proper triangulation.
        color.setHex(r.tank?0xe6e2d8:r.height>35?0xa5b3b4:v<.17?0x708a99:v<.28?0x9f6a59:v<.58?0x9e9e96:0xcacbc2);
        for(const tri of T.ShapeUtils.triangulateShape(footprint,[]))
          for(const i of tri){const p=footprint[i];vert(p.x,top,p.y,1);}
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
    // Returning to an untextured block must not accumulate darker shadows.
    if(!t.hasPhoto){
      parent.shadows??=new Set();
      if(parent.shadows.has(x+y*1024)){t.patch=null;return;}
      parent.shadows.add(x+y*1024);
    }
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
    if(!img){
      ctx.strokeStyle='rgba(161,155,145,.42)';ctx.lineWidth=28/s;ctx.lineJoin='round';
      ctx.stroke(built);
    }
    ctx.fill(shadow);
    if(shore){ctx.globalCompositeOperation='destination-out';ctx.fill(shore);}
    if(img||outlines.length){t.patch=ctx.canvas;t.hasPhoto=!!img;}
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
    t.frame=metreFrame(t);
    t.bay=map.onBay(lon,lat,180/t.n);
    const local=t.local=map.localPath(lon,lat,180/t.n);
    const url=endpoint?.replace('{z}',t.z).replace('{x}',t.i).replace('{y}',t.j);
    const buf=url?await read(url,t.ctrl).catch(err=>{if(!local)throw err;return null;}):null;
    if(t.ctrl.signal.aborted||signal.aborted)return;
    if(!buf&&!local)return;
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
    if(!block&&T.tileSurface)landForms??=T.tileSurface(signal).catch(()=>null);
    const [alt,img,forms]=await Promise.all([buf?heights(t):localHeight(t),buf&&near&&!terrainOnly?read(japan?gsi:photo,t.ctrl,true)
      .catch(()=>japan?read(photo,t.ctrl,true).catch(()=>null):null):null,block?null:landForms]);
    if(t.ctrl.signal.aborted||signal.aborted){img?.close();return;}
    if(t.bay&&!block&&!img)t.cells=await (cover??=T.baySurface().then(data=>data.cells).catch(()=>null));
    let roofs=buf&&japan&&near?combineRoofs(outlines,await plateau(t.i,t.j,t.ctrl.signal).catch(()=>null)):outlines;
    if(block&&local&&!roofs.length)roofs=await localRoofs(t,local);
    if(t.ctrl.signal.aborted||signal.aborted){img?.close();return;}
    if(block&&near)closeWaterfront(t,shore,edges,zone,roofs,alt,img);
    t.mesh=block?buildings(t,roofs,alt):plane(t,shore,img,alt,forms);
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
    for(const [key,e] of packed)if(e.used<stamp-8)packed.delete(key);
  }
  function sync(cam){
    endpoint=map.source();
    if(map.failure())map.localBackup?.(cam);
    const local=!!map.localPath(cam.x*360-180,latitude(cam.y));
    if(!endpoint&&!local)return;
    const cap=cam.width<700?1:2;
    const levels=cam.zoom>12.6?[[12,1],[14,cap]]:[[12,cam.zoom<11.8?3:1]];
    const key=[Math.floor(wrap(cam.x)*16384),Math.floor(cam.y*16384),JSON.stringify(levels),local,!!endpoint].join(':');
    if(lastKey===key)return;
    lastKey=key;stamp++;
    for(const t of tiles.values())t.want=false;
    for(const [z,r] of levels){
      const n=2**z,cx=Math.floor(wrap(cam.x)*n),cy=Math.floor(cam.y*n);
      for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
        const i=(cx+a+n)%n,j=cy+b;
        if(j<0||j>=n||omitTerrain(i,j,n))continue;
        const id=z+'/'+i+'/'+j;
        // Promote a distant row of buildings when the camera reaches it.
        const existing=tiles.get(id);
        if(existing&&(local&&existing.error||z===14&&existing.rank>=3&&Math.hypot(a,b)<1.5)){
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
  function draw(cam,metric,ahead){
    sync(ahead||cam);busy=0;let failed=map.failure(),degraded=false;
    for(const t of tiles.values()){
      if(!t.done)busy++;
      if(t.error)failed=true;
      if(t.error&&!t.local&&t.rank<2)map.localBackup?.(cam);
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
    return busy?'loading':degraded?'limited':failed?'missing':!endpoint?'loading':'';
  }
  function clear(){
    lastKey='';stamp+=10;pool.length=0;
    for(const t of tiles.values())t.want=false;
    trim();cover=bayHeight=null;packed.clear();
  }
  signal.addEventListener('abort',clear,{once:true});
  return {draw,prepare:sync,clear};
}
