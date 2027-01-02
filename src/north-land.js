// GSHHG shoreline polygons and 2 arc-minute GMT/GEBCO elevations. The
// independent regional packages, licences and calibration are in NORTH-LAND.md.
import {redSeaTile} from './red-sea.js';
import {musandamTile} from './musandam.js';
import {shinkoEdge} from './shinko-edge.js';
import island from '../data/kudako-inset.json' with {type:'json'};
import northPort from '../data/wakayama-shore.json' with {type:'json'};
const M=111195,rad=Math.PI/180,wrap=x=>x-360*Math.floor((x+180)/360);
const key=(x,y)=>y*360+wrap(x);
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
let active={region:null,tiles:new Map()},serial=0;

// Wakayama north port: the older offshore ring leaves part of the
// industrial apron in the water. Splice the N03 edge between two fixed
// vertices only on the matching coastline. Do not snap a future survey.
function northPortEdge(rings){
  const pin=(xy,i,u,v)=>Math.round((xy[2*i]-135)*65535)===u&&Math.round((xy[2*i+1]-34)*65535)===v;
  const coast=rings.find(({xy})=>xy.length===3244&&pin(xy,529,7699,16191)&&pin(xy,552,5461,17012));
  if(!coast)return;
  coast.xy=Float64Array.of(...coast.xy.subarray(0,530*2),...northPort.edge.flat(),...coast.xy.subarray(552*2));
  // Only the detached segment present in the local pack is represented here.
  const x=northPort.wall.map(p=>p[0]),y=northPort.wall.map(p=>p[1]);
  rings.push({xy:Float64Array.from(northPort.wall.flat()),minX:Math.min(...x),maxX:Math.max(...x),
    minY:Math.min(...y),maxY:Math.max(...y)});
}

export function decodeLand(region,raw){
  const tiles=new Map(),detail=new Map(),view=new DataView(raw);
  let at=0;
  const uint=()=>{const v=view.getUint16(at,true);at+=2;return v;};
  const int=()=>{const v=view.getInt16(at,true);at+=2;return v;};
  const overview=[];
  const count=uint();
  for(let j=0;j<count;j++){
    const xy=new Float32Array(uint()*2);
    for(let i=0;i<xy.length;i++)xy[i]=int()*.01;
    overview.push(xy);
  }
  while(at<raw.byteLength){
    const x=int(),y=int(),n=uint(),rings=[];
    // Optional final section. The marker cannot be a one-degree tile.
    // Each block spans two arcminutes. Edge nodes are shared, even across
    // longitude 180. The original shore rings and coarse heights stay intact.
    if(x===32767){
      const blocks=view.getUint32(at,true);at+=4;
      if(y!==1||n!==8||at+blocks*166!==raw.byteLength)throw Error('Bad detail block');
      for(let k=0;k<blocks;k++){
        const i=int(),j=int();
        detail.set(j*10800+i,new DataView(raw,at,162));
        at+=162;
      }
      break;
    }
    const heights=new Uint8Array(raw,at,900);at+=900;
    for(let j=0;j<n;j++){
      const count=uint(),xy=new Float64Array(count*2);
      let minX=181,maxX=-181,minY=91,maxY=-91;
      for(let i=0,X=0;i<count;i++){
        X=(X+uint())&65535;
        const u=x+X/65535;
        xy[i*2]=u;
        if(u<minX)minX=u;if(u>maxX)maxX=u;
      }
      for(let i=0,Y=0;i<count;i++){
        Y=(Y+uint())&65535;
        const v=y+Y/65535;
        xy[i*2+1]=v;
        if(v<minY)minY=v;if(v>maxY)maxY=v;
      }
      rings.push({xy,minX,minY,maxX,maxY});
    }
    if(region==='jp'&&x===135&&y===34)northPortEdge(rings);
    tiles.set(key(x,y),{x,y,rings,heights});
  }
  return {region,tiles,overview,detail};
}
export async function loadLand(region,readPack,packs=NORTH_LAND){
  const run=++serial;
  if(active.region===region)return active;
  const data=await readPack(packs[region]);
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const next=decodeLand(region,await new Response(stream).arrayBuffer());
  if(serial===run)active=next;
  return next;
}
export function isLand(lon,lat){
  lon=wrap(lon);
  const t=active.tiles.get(key(Math.floor(lon),Math.floor(lat)));
  if(!t)return false;
  for(const {xy,minX,minY,maxX,maxY} of t.rings){
    if(lon<minX||lon>maxX||lat<minY||lat>maxY)continue;
    let inRing=false;
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
      const a=xy[i+1],b=xy[j+1];
      if((a>lat)!==(b>lat)&&lon<(xy[j]-xy[i])*(lat-a)/(b-a)+xy[i])inRing=!inRing;
    }
    if(inRing)return true;
  }
  return false;
}
function visit(w,s,e,n,fn){
  const x0=Math.floor(w),x1=Math.min(Math.floor(e),x0+359);
  for(let y=Math.floor(Math.max(-90,s));y<=Math.min(89,n);y++)for(let x=x0;x<=x1;x++){
    const t=active.tiles.get(key(x,y));
    if(!t)continue;
    const shift=x-t.x;
    for(const r of t.rings)
      if(r.maxX+shift>=w&&r.minX+shift<=e&&r.minY<=n&&r.maxY>=s)fn(r.xy,shift);
  }
}
function nearby(lon,lat,radius,fn){
  const d=radius/M,dx=Math.min(180,d/Math.max(.05,Math.cos(lat*rad)));
  visit(lon-dx,lat-d,lon+dx,lat+d,fn);
}
const seam=(a,b)=>a===b&&Number.isInteger(a);
// A swept, oriented corridor for the harbour approach planner. Intersect
// polygon edges rather than marching across them in fixed-size samples.
export function shoreCrosses(a,b,halfWidth){
  const kx=M*Math.max(.01,Math.cos((a.lat+b.lat)*.5*rad));
  const lon=a.lon+wrap(b.lon-a.lon),dx=(lon-a.lon)*kx,dy=(b.lat-a.lat)*M;
  const length=Math.hypot(dx,dy);
  if(!length)return isLand(a.lon,a.lat);
  const u=dx/length,v=dy/length;
  const w=Math.min(a.lon,lon)-halfWidth/kx,e=Math.max(a.lon,lon)+halfWidth/kx;
  const s=Math.min(a.lat,b.lat)-halfWidth/M,n=Math.max(a.lat,b.lat)+halfWidth/M;
  let hit=false;
  visit(w,s,e,n,(xy,shift)=>{
    if(hit)return;
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
      const a0=xy[j]+shift,a1=xy[i]+shift,b0=xy[j+1],b1=xy[i+1];
      if(Math.max(a0,a1)<w||Math.min(a0,a1)>e||Math.max(b0,b1)<s||Math.min(b0,b1)>n)continue;
      if(seam(a0,a1)||seam(b0,b1))continue;
      const x0=(a0-a.lon)*kx,y0=(b0-a.lat)*M,x1=(a1-a.lon)*kx,y1=(b1-a.lat)*M;
      const p=x0*u+y0*v,q=x1*u+y1*v,r=y0*u-x0*v,t=y1*u-x1*v;
      if(Math.max(p,q)<0||Math.min(p,q)>length||Math.max(r,t)<-halfWidth||Math.min(r,t)>halfWidth)continue;
      if(Math.abs((p-length*.5)*(t-r)-r*(q-p))<=Math.abs(t-r)*length*.5+Math.abs(q-p)*halfWidth){
        hit=true;return;
      }
    }
  });
  return hit;
}
export function nearestShore(lon,lat,radius=5000){
  const kx=M*Math.cos(lat*rad);
  let best=null;
  nearby(lon,lat,radius,(xy,shift)=>{
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
      if(seam(xy[i],xy[j])||seam(xy[i+1],xy[j+1]))continue;
      const x=(xy[i]+shift-lon)*kx,y=(xy[i+1]-lat)*M;
      const dx=(xy[j]-xy[i])*kx,dy=(xy[j+1]-xy[i+1])*M;
      const sq=dx*dx+dy*dy;if(sq<1)continue;
      const f=clamp(-(x*dx+y*dy)/sq);
      const a=x+f*dx,b=y+f*dy,d=Math.hypot(a,b);
      if(d<radius){
        radius=d;
        best={lon:wrap(lon+a/kx),lat:lat+b/M,distance:d,bearing:(Math.atan2(dx,dy)/rad+360)%360};
      }
    }
  });
  return best;
}
// Full-route projections stay stationary under ship and label updates.
// Cache at canvas resolution, preserving high-DPI sharpness on zoom changes.
const backdrops=new WeakMap();
export function drawLand(ctx,project,lon,lat,radius=100000){
  if(radius<1e7||typeof document==='undefined'||!ctx.canvas||!ctx.getTransform)
    return paint(ctx,project,lon,lat,radius);
  const {width,height}=ctx.canvas,transform=ctx.getTransform();
  const token=[active.region,width,height,lon,lat,transform.a,transform.d,
    ...project(lon,lat),...project(lon+1,lat+1)].join('/');
  let saved=backdrops.get(ctx);
  if(saved?.token!==token){
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const layer=canvas.getContext('2d');
    layer.setTransform(transform);
    paint(layer,project,lon,lat,radius);
    backdrops.set(ctx,saved={token,canvas});
  }
  ctx.save();ctx.resetTransform();ctx.drawImage(saved.canvas,0,0);ctx.restore();
}
function paint(ctx,project,lon,lat,radius){
  ctx.save();
  ctx.fillStyle=active.region==='cu'?'#486f5b':'#456475';
  ctx.strokeStyle='rgba(190,222,218,.75)';ctx.lineWidth=.85;
  const skip=radius>2000000?12:radius>500000?5:radius>90000?2:1;
  ctx.beginPath();
  if(radius>90000&&active.overview){
    ctx.beginPath();
    for(const xy of active.overview){
      for(let i=0;i<xy.length;i+=2){
        const p=project(xy[i],xy[i+1]),x=p[0]??p.x,y=p[1]??p.y;
        if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  const shores=[];
  nearby(lon,lat,radius,(xy,shift)=>{
    const n=xy.length;
    let first=true;
    // Rectangles clipped wholly inland have just four vertices. Do not
    // discard them as tiny islands when backing away from the coast.
    if(skip>2&&n<skip*2&&!xy.some(Number.isInteger))return;
    for(let i=0;i<n;i+=2){
      const j=i===0?n-2:i-2;
      if(i% (skip*2)&&!Number.isInteger(xy[i])&&!Number.isInteger(xy[i+1])&&i!==n-2)continue;
      const p=project(xy[i]+shift,xy[i+1]);
      const x=p[0]??p.x,y=p[1]??p.y;
      if(first)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      first=false;
      shores.push(x,y,seam(xy[i],xy[j])||seam(xy[i+1],xy[j+1])?0:1);
    }
    ctx.closePath();
    if(!first)shores.push(0,0,-1);
  });
  ctx.fill();ctx.beginPath();
  let first=true;
  for(let i=0;i<shores.length;i+=3){
    if(shores[i+2]===-1){first=true;continue;}
    if(first||!shores[i+2])ctx.moveTo(shores[i],shores[i+1]);else ctx.lineTo(shores[i],shores[i+1]);
    first=false;
  }
  ctx.stroke();ctx.restore();
}

// The global elevation grid is pixel registered. Interpolate across, never
// duplicate, tile edges. Missing neighbours are ocean in this display mesh.
function height(x,y){
  const i=Math.floor(x/30),j=Math.floor(y/30),tile=active.tiles.get(key(i,j));
  if(!tile)return 0;
  const v=tile.heights[(29-y+j*30)*30+x-i*30];
  return v*v/16;
}
function coarseElevation(lon,lat){
  const x=lon*30-.5,y=lat*30-.5,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  return (height(i,j)*(1-u)+height(i+1,j)*u)*(1-v)+(height(i,j+1)*(1-u)+height(i+1,j+1)*u)*v;
}

// Resampled Copernicus GLO-90 heights at 15 arcsecond grid intersections. The low seven
// bits are a fixed spatial fade to GEBCO wherever the two datasets meet.
function detailedNode(data,index,base){
  const word=data.getUint16(index*2,true),alpha=word&127,value=word>>>7;
  return base+(value*value/16-base)*(alpha/127);
}
export function landElevation(lon,lat){
  return elevationSample(lon,lat,null);
}
function elevationSample(lon,lat,coast){
  const x=wrap(lon)*30,y=lat*30,i=Math.floor(x),j=Math.floor(y);
  const data=active.detail?.get(j*10800+i);
  if(!data){
    if(coast)coast.detail=0;
    return coarseElevation(lon,lat);
  }
  const X=8*(x-i),Y=8*(y-j),cx=Math.min(7,Math.floor(X)),cy=Math.min(7,Math.floor(Y));
  const k=cy*9+cx,u=X-cx,v=Y-cy;
  if(coast){
    // Keep the same bilinear weights as the height across the 15-second
    // patch boundaries. A coarse GEBCO sample alone is not cliff evidence.
    const a=data.getUint16(k*2,true)&127,b=data.getUint16((k+1)*2,true)&127;
    const c=data.getUint16((k+9)*2,true)&127,d=data.getUint16((k+10)*2,true)&127;
    coast.detail=((a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v)/127;
  }
  const base=coarseElevation(lon,lat);
  if(coast)coast.base=base;
  return (detailedNode(data,k,base)*(1-u)+detailedNode(data,k+1,base)*u)*(1-v)+
    (detailedNode(data,k+9,base)*(1-u)+detailedNode(data,k+10,base)*u)*v;
}

// Rasterise each small, fixed geographic patch by scanline. A halo extends
// across neighbouring patches, so the coastal profile and snow line continue
// around a headland even when only one side is in view.
function coverage(lon,lat,dx,dy,n,halo){
  const width=n+1+2*halo,kx=n/dx,ky=n/dy,x0=lon-halo/kx,y0=lat+halo/ky;
  const dist=new Float32Array(width*width);
  let land=false,distinct=0;
  visit(x0,y0-width/ky,x0+width/kx,y0,(xy,shift)=>{
    const rows=[];
    for(let i=0,h=xy.length-2;i<xy.length;h=i,i+=2){
      const a=(y0-xy[h+1])*ky,b=(y0-xy[i+1])*ky;
      const lo=Math.max(Math.ceil(Math.min(a,b)),0),hi=Math.min(Math.ceil(Math.max(a,b)),width);
      if(hi<=lo)continue;
      const x=(xy[h]+shift-x0)*kx,slope=(xy[i]-xy[h])*kx/(b-a);
      for(let j=lo;j<hi;j++)(rows[j]??=[]).push(x+slope*(j-a));
    }
    rows.forEach((row,j)=>{
      row.sort((a,b)=>a-b);
      for(let k=0;k<row.length-1;k+=2){
        const from=Math.max(0,Math.ceil(row[k])),until=Math.min(width,Math.ceil(row[k+1]));
        if(until<=from)continue;
        dist.fill(1e5,j*width+from,j*width+until);
        if(j>=halo&&j<=halo+n&&until>halo&&from<=halo+n)land=true;
        distinct++;
      }
    });
  });
  if(!land||!distinct)return null;
  const xstep=dx*M*Math.cos(lat*rad)/n,zstep=dy*M/n,hyp=Math.hypot(xstep,zstep);
  for(let i=width+1;i<dist.length-width-1;i++)if(dist[i]>0)
    dist[i]=Math.min(dist[i],dist[i-1]+xstep,dist[i-width]+zstep,dist[i-width-1]+hyp,dist[i-width+1]+hyp);
  for(let i=dist.length-width-2;i>=width+1;i--)if(dist[i]>0)
    dist[i]=Math.min(dist[i],dist[i+1]+xstep,dist[i+width]+zstep,dist[i+width+1]+hyp,dist[i+width-1]+hyp);
  return {dist,width,xstep,zstep};
}

// Preserve even the narrow docks which fall between terrain samples. These
// shoreline triangles are only needed in the two nearest levels of detail.
// Clip in local metres before triangulation, not at the date line.
function beach(T,lon,lat,dx,dy,L,H,vertices,colors,indices,base,colour){
  const shinko=active.region==='jp'&&lon<139.648&&lon+dx>139.639&&lat>35.452&&lat-dy<35.458;
  function clip(poly,axis,bound,greater){
    const result=[];
    if(!poly.length)return result;
    let a=poly[poly.length-1];
    for(const b of poly){
      const inA=greater?a[axis]>=bound:a[axis]<=bound;
      const inB=greater?b[axis]>=bound:b[axis]<=bound;
      if(inA!==inB){
        const f=(bound-a[axis])/(b[axis]-a[axis]);
        result.push(new T.Vector2(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y)));
      }
      if(inB)result.push(b);
      a=b;
    }
    return result;
  }
  visit(lon,lat-dy,lon+dx,lat,(xy,shift)=>{
    let poly=[];
    for(let j=0;j<xy.length;j+=2)poly.push(new T.Vector2((xy[j]+shift-lon)*L/dx,(lat-xy[j+1])*H/dy));
    poly=clip(clip(clip(clip(poly,'x',0,true),'x',L,false),'y',0,true),'y',H,false);
    if(poly.length<3)return;
    const faces=T.ShapeUtils.triangulateShape(poly,[]);
    if(!faces.length)return;
    const k=base+vertices.length/3;
    for(const p of poly){
      vertices.push(p.x,1.55,p.y);colors.push(...colour);
    }
    for(const [a,b,c] of faces)indices.push(k+a,k+c,k+b);
    for(let j=0,last=poly.length-1;j<poly.length;last=j++){
      const a=poly[last],b=poly[j];
      if((a.x===b.x&&(a.x===0||a.x===L))||(a.y===b.y&&(a.y===0||a.y===H)))continue;
      const i=base+vertices.length/3;
      vertices.push(a.x,-5,a.y,b.x,-5,b.y);
      colors.push(.03,.033,.035,.03,.033,.035);
      indices.push(i,k+j,k+last,i,i+1,k+j);
      if(shinko){
        const x=lon+dx*(a.x+b.x)*.5/L,y=lat-dy*(a.y+b.y)*.5/H;
        if(x>139.639&&x<139.647&&y>35.4526&&y<35.4576){
          shinkoEdge(a,b,y<35.456,base,vertices,colors,indices);
        }
      }
    }
  });
}
// Estimated graded yards under the Blender quay meshes only. This mask
// never changes the coast, the elevation data, navigation or depth checks.
// Centre lon/lat, half-width and half-length (metres), 180 m transition.
const yards=[
  [141.6328,42.6400,560,535],[141.660,42.642,1850,1100],[141.699,42.639,1620,1040],
  [141.819,42.610,570,515],[141.783,42.610,515,625],[141.805,42.609,520,625],
  [140.975,42.326,360,415],[140.944,42.346,300,218],[140.933,42.365,530,420],
  [140.968,42.335,480,360],[140.989,42.345,875,820]
];
function gradedYard(a,b){
  if(a<140.91||a>141.83||b<42.31||b>42.66)return 0;
  let distance=180;
  for(const [lon,lat,w,h] of yards){
    const x=81900*Math.abs(a-lon)-w;
    if(x<distance)distance=Math.min(distance,Math.max(x,M*Math.abs(b-lat)-h));
  }
  const t=clamp(1-distance/180);
  return t*t*(3-2*t);
}
// Kudako fits between two rows of the offshore DEM. Reuse the clipped
// coastal mesh, submerged rim included, in one tile at every detail level.
// Colour is estimated. No extra draw call, no raised offshore grid nodes.
function addKudako(lon,lat,vertices,colors,faces,offset){
  const {xyz}=island,k=M*Math.cos(lat*rad);
  offset+=vertices.length/3;
  for(let i=0;i<xyz.length;i+=3){
    const h=xyz[i+1]/100,t=clamp((h-3)/18);
    vertices.push((island.lon-lon+xyz[i]*1e-6)*k,h,(lat-island.lat-xyz[i+2]*1e-6)*M);
    colors.push(.129-.066*t,.119+.029*t,.094-.038*t);
  }
  for(const i of island.faces)faces.push(offset+i);
  return offset;
}
function insetHeight(patch,x,z){
  const pos=patch.mesh.geometry.attributes.position,idx=island.faces;
  for(let j=0;j<idx.length;j+=3){
    const a=idx[j]+patch.inset,b=idx[j+1]+patch.inset,c=idx[j+2]+patch.inset;
    const u=pos.getX(a),v=pos.getZ(a),bx=pos.getX(b)-u,bz=pos.getZ(b)-v;
    const cx=pos.getX(c)-u,cz=pos.getZ(c)-v,d=bx*cz-bz*cx;
    if(Math.abs(d)<1e-7)continue;
    const f=((x-u)*cz-(z-v)*cx)/d,g=(bx*(z-v)-bz*(x-u))/d;
    if(f>=0&&g>=0&&f+g<=1)return pos.getY(a)*(1-f-g)+pos.getY(b)*f+pos.getY(c)*g;
  }
  return null;
}
function reliefPatch(T,lon,lat,dx,dy,n,material,forms){
  const halo=Math.ceil(n*.23);
  const mask=coverage(lon,lat,dx,dy,n,halo);
  if(!mask)return null;
  const {dist,width,xstep,zstep}=mask;
  const points=new Float32Array((n+1)**2*3),colors=new Float32Array(points.length);
  const faces=[],stride=n+1,step=Math.min(xstep,zstep),coast={detail:0};
  const eastPassage=active.region==='me'&&lon>=68;
  const tropical=active.region==='cu'||eastPassage&&lat<24,basalt=active.region==='is',tussock=active.region==='fk';
  const dry=active.region==='me'&&!eastPassage||active.region==='af'&&lat>15||active.region==='sa'&&lat< -10&&lat> -32&&lon< -68;
  const green=eastPassage&&!tropical||['jp','uk','cn','sa','af','ak','no'].includes(active.region);
  const low=dry?[.49,.315,.151]:green?[.087,.158,.073]:tropical?[.083,.19,.054]:basalt?[.153,.19,.113]:tussock?[.26,.23,.118]:[.171,.17,.138];
  const rock=dry?[.31,.19,.107]:tropical?[.2,.24,.127]:basalt?[.092,.105,.11]:[.13,.137,.145];
  for(let z=0,k=0;z<=n;z++)for(let x=0;x<=n;x++,k+=3){
    const d=dist[(z+halo)*width+x+halo];
    points[k]=x*xstep;points[k+2]=z*zstep;
    if(!d){points[k+1]=-Math.max(6,.15*step);continue;}
    const a=lon+x*dx/n,b=lat-z*dy/n;
    const inland=d-step*.66,e=elevationSample(a,b,inland<1150?coast:null);
    const u=a*120,v=b*360;
    const wave=.5*Math.sin(.67*u+v)+.26*Math.cos(1.3*v-1.29*u)+.16*Math.cos(2.58*u+2.3*v)+.08*Math.sin(8*u-6*v);
    const rough=.45*Math.sin(17*u+12*v)+.4*Math.cos(10*u-24*v)+.15*Math.sin(36*u+28*v);
    // The grid is already in metres. Keep regional noise in the surface
    // colours only. Taper to the shoreline and use the existing 1 m lip
    // where a low or unsampled cell would sink through the water. This
    // stays below the 1.55 m near-field beach overlay, avoiding z-fighting.
    // The detailed DEM already averages coastal cells. A second 1.15 km
    // taper erases small peaks (Heimaey, Holyhead, northern Fukuoka).
    // Shorten it to just over one detail cell on high ground only. These
    // thresholds are display estimates. Leave low yards and sea masks alone.
    let taper=1150;
    if(inland<1150&&e>45&&coast.detail>.9){
      const f=clamp((e-45)/75)*clamp((coast.detail-.9)*10);
      // Blend back towards the old profile on very high fjord walls.
      // The greatest possible increase is below 76 m, at e = 185 m.
      taper-=610*f*f*(3-2*f)*Math.min(1,185/e);
    }
    let h=Math.max(1,e*Math.pow(clamp(inland/taper),.69));
    // Low headlands often stand above the coarse cell, too. Restore part
    // of that relief only where the detailed patch carries independent
    // positive relief. Keep the foreshore lip and graded yards unchanged.
    if(inland<1150&&h>1.55&&e<65&&coast.detail>.9&&e>coast.base+2){
      const f=clamp((coast.detail-.9)*10)*clamp((65-e)/20)*clamp((e-coast.base-2)/6);
      h+=Math.min(4,e-h)*f*clamp((h-1.55)/4)*clamp(inland/420)*.64;
    }
    // The relief grid is much coarser than the Cienfuegos terminal. Keep
    // undulating grass below its deck and ease back to the city grade.
    const terminal=tropical&&a>-80.46&&a<-80.453&&b>22.138&&b<22.145;
    const apron=terminal?clamp((.0024-Math.abs(a+80.45636))/.0008)
      *clamp((.0024-Math.abs(b-22.141))/.0008):0;
    const yard=active.region==='jp'?gradedYard(a,b):0;
    points[k+1]=n>=48&&d<step*1.18?1:h-Math.max(0,h-1.9)*Math.max(apron,yard);
    const t=clamp(h/330+.11*rough+(tropical?-.3:0));
    const cover=clamp((h-(basalt?420:tropical||dry||green&&Math.abs(lat)<46?2800:tussock?940:300)+wave*130+rough*55)/185);
    const value=(.90+.22*wave+.115*rough)*(.68+.32*clamp((d-step)/45));
    for(let j=0;j<3;j++)colors[k+j]=value*((low[j]*(1-t)+rock[j]*t)*(1-cover)+(.63+j*.06)*cover);
    if(yard)for(let j=0;j<3;j++)colors[k+j]+=(.155+.018*rough-colors[k+j])*yard;
  }
  const grid=forms?.indices(n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=i*stride+j,b=a+stride;
    if(points[3*a+1]<0&&points[3*b+1]<0&&points[3*a+4]<0&&points[3*b+4]<0)continue;
    if(grid){
      const k=(i*n+j)*6;
      faces.push(grid[k],grid[k+1],grid[k+2],grid[k+3],grid[k+4],grid[k+5]);
    }else faces.push(a,b,a+1,b,b+1,a+1);
  }
  // A narrow skirt hides T-junctions between levels of detail on land.
  const skirt=[],tints=[];
  function edge(a,b){
    const A=3*a,B=3*b;
    if(points[A+1]<0&&points[B+1]<0)return;
    const i=(points.length+skirt.length)/3;
    for(const j of [A,B])for(const h of [points[j+1],-15]){
      skirt.push(points[j],h,points[j+2]);
      tints.push(colors[j],colors[j+1],colors[j+2]);
    }
    faces.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  for(let i=0;i<n;i++){
    edge(i,i+1);edge(n*stride+i+1,n*stride+i);
    edge((i+1)*stride,i*stride);edge(i*stride+n,(i+1)*stride+n);
  }
  if(n>=48)beach(T,lon,lat,dx,dy,xstep*n,zstep*n,skirt,tints,faces,points.length/3,
    tropical?[.325,.31,.205]:[.117,.112,.093]);
  const inset=active.region==='jp'&&island.lon>lon&&island.lon<lon+dx&&island.lat<lat&&island.lat>lat-dy?
    addKudako(lon,lat,skirt,tints,faces,points.length/3):null;
  function append(a,b){
    const data=new Float32Array(a.length+b.length);
    data.set(a);data.set(b,a.length);return new T.BufferAttribute(data,3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',append(points,skirt));g.setAttribute('color',append(colors,tints));
  const p=g.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    uv[i*2]=(lon+p.getX(i)/xstep*dx/n)*49000;
    uv[i*2+1]=(lat-p.getZ(i)/zstep*dy/n)*M;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(faces);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.receiveShadow=true;
  return {mesh,lon,lat,dx,dy,n,inset};
}

// Sample the same triangle diagonal as the visible land mesh. This keeps
// buildings on steep fjord slopes from floating or disappearing underground.
let displayed=null;
export function landMeshHeight(lon,lat){
  if(!displayed||active!==displayed.area)return null;
  for(const patch of displayed.tiles.values())if(patch){
    const {dx,dy,n,mesh}=patch;
    const u=wrap(lon-patch.lon)*n/dx,v=(patch.lat-lat)*n/dy;
    if(u<0||u>n||v<0||v>n)continue;
    if(patch.inset!=null&&Math.abs(lon-island.lon)<.004&&Math.abs(lat-island.lat)<.004){
      const h=insetHeight(patch,u*dx/n*M*Math.cos(patch.lat*rad),v*dy/n*M);
      if(h!=null)return h;
    }
    const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v));
    const f=u-i,g=v-j,a=j*(n+1)+i,b=a+n+1;
    const p=mesh.geometry.attributes.position;
    const h=f+g<=1?p.getY(a)*(1-f-g)+p.getY(a+1)*f+p.getY(b)*g:
      p.getY(b+1)*(f+g-1)+p.getY(a+1)*(1-g)+p.getY(b)*(1-f);
    if(n>=48&&h<1.55&&isLand(lon,lat))return 1.55;
    return h<0?null:h;
  }
  return null;
}

import {patinaGLSL} from './coast-finish.js';
export function northLand(T,scene,forms){
  const snow={value:0};
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.shoreSnow=snow;
    shader.uniforms.shoreRelief={value:forms?.atlas??null};
    shader.uniforms.shoreModel={value:forms?1:0};
    shader.vertexShader='varying vec3 shoreP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshoreP=vec3(uv.x,position.y,uv.y);');
    shader.fragmentShader=patinaGLSL+`
    varying vec3 shoreP;
    uniform float shoreSnow,shoreModel;
    uniform sampler2D shoreRelief;
    float rockHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.113,.159,.173));
      q+=dot(q,q.yzx+19.19);
      return fract((q.x+q.y)*q.z);
    }
    float rockGrain(vec2 p){
      vec2 f=fract(p),a=f*f*(3.-2.*f),q=floor(p);
      return mix(mix(rockHash(q),rockHash(q+vec2(1.,0.)),a.x),
                 mix(rockHash(q+vec2(0.,1.)),rockHash(q+1.),a.x),a.y)-.5;
    }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 u=shoreP.xz;
      float folds = rockGrain(u*.005)+.52*rockGrain(u*.027)+.35*rockGrain(u*.09);
      float detail = 1.-smoothstep(1.,10.,length(fwidth(u)));
      float band = mix(0.,rockGrain(u*.28)+.5*rockGrain(u*.8),detail);
      float cover = smoothstep(.025,.9,shoreSnow*(1.+.77*folds))*smoothstep(-1.,10.,shoreP.y+shoreSnow*8.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.78,.83),cover);
      vec4 models=texture2D(shoreRelief,u/14.);
      float grass=smoothstep(.0,.06,diffuseColor.g-diffuseColor.r);
      float relief=mix(mix(models.b,models.r,grass),models.a,cover)-.5;
      diffuseColor.rgb*=1.+.22*folds+.21*band+.22*relief*detail*shoreModel;
      diffuseColor.rgb=bankFinish(diffuseColor.rgb,shoreP,length(fwidth(shoreP)));
    `);
  };
  let cache=new Map(),last=null,previous=active;
  function remove(piece){
    if(piece){scene.remove(piece.mesh);piece.mesh.geometry.dispose();}
  }
  function clear(){
    cache.forEach(remove);cache.clear();
  }
  function update(lon,lat,snowAmount=0){
    if(active!==previous){clear();previous=active;last=null;}
    snow.value=clamp(snowAmount);
    const cos=Math.max(.1,Math.cos(lat*rad)),cols=active.region==='cu'?10:active.region==='fk'?8:5;
    const dx=1/cols,dy=1/12,hx=M*cos*dx,hz=M*dy;
    if(!last||Math.abs(wrap(lon-last.lon))*M*cos+Math.abs(lat-last.lat)*M>450){
      const next=new Map(),r=39000;
      for(let x=Math.floor((lon-r/(M*cos))*cols);x<=(lon+r/(M*cos))*cols;x++){
        for(let y=Math.ceil((lat-r/M)*12);y<=(lat+r/M)*12+1;y++){
          const X=x*dx,Y=y*dy;
          const d=Math.hypot(Math.max(0,Math.abs((X+dx*.5-lon)*M*cos)-hx*.5),
            Math.max(0,Math.abs((Y-dy*.5-lat)*M)-hz*.5));
          if(d>=r)continue;
          const lod=d<1800?144:d<8500?48:d<19000?24:12;
          const id=Math.round(wrap(X)*cols)+'/'+y+'/'+lod;
          let piece=cache.get(id);
          if(piece===undefined){
            piece=reliefPatch(T,wrap(X),Y,dx,dy,lod,material,forms);
            if(piece)scene.add(piece.mesh);
          }else cache.delete(id);
          next.set(id,piece);
        }
      }
      clear();cache=next;last={lon,lat};displayed={area:active,tiles:cache};
    }
    for(const piece of cache.values())if(piece){
      const {mesh,lon:x,lat:y}=piece;
      // Share one tangent plane across all rows. Scaling each row by its
      // own northern latitude opens longitudinal cracks near the poles.
      const k=cos*M;
      mesh.position.set(wrap(x-lon)*k,0,(lat-y)*M);
      mesh.scale.x=k/(M*Math.cos(y*rad));
      if(active.region==='me')mesh.visible=!musandamTile(x,y)&&!redSeaTile(x,y);
    }
  }
  return {update,dispose(){if(displayed?.tiles===cache)displayed=null;clear();material.dispose();}};
}
