// Licensed basemaps, sampled only around the active camera. No navigation
// data enters this module and it cannot modify the simulation or its rings.
import * as T from 'three';
import {roofCoverage,selectRoofs} from './roof-coverage.js';
import {cubaScenery} from './cuba-scenery.js';
import {inletFrames} from './alternate-inlets.js';
import {sceneryFeatures} from './watch-vector.js';
import {nearDocks,nearUkoBerth} from './port-zones.js';
import {plateau,combineRoofs} from './port-plateau.js';
import {portFittings} from './port-fittings.js';
import {extent as sakuraGrid,sakuraDistrict} from './sakura-grid.js';
import {occupiesAtrium} from './harbour-blocks.js';
import {islandFrame} from './tane-harbor.js';
import {islandFace} from './izu-coast.glsl.js';

const ortho='https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/';
const eox='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/';
const maps='https://tiles.openfreemap.org/planet';
const deg=Math.PI/180;
const east=(lon,n)=>(lon+180)*n/360;
const south=(lat,n)=>(1-Math.asinh(Math.tan(lat*deg))/Math.PI)*.5*n;
const latitude=(j,n)=>Math.atan(Math.sinh(Math.PI*(1-2*j/n)))/deg;
const has=(b,x,z)=>x>=b.x&&z>=b.z&&x<b.x+b.w&&z<b.z+b.h;
function frame(s){
  const c=document.createElement('canvas');c.width=c.height=s;
  return c.getContext('2d');
}
function atlas(side){
  const ctx=frame(Math.min(1024,256*side)),texture=new T.CanvasTexture(ctx.canvas);
  texture.flipY=false;texture.anisotropy=4;
  return {ctx,side,texture,rect:new T.Vector4(0,0,1,1)};
}
const samples=`
uniform sampler2D coastWide,coastTown,coastClose;
uniform vec4 wideArea,townArea,closeArea;
vec4 coastalPhoto(sampler2D image,vec4 rect,vec2 xy) {
  vec2 st=(xy-rect.xy)/rect.zw;
  vec2 edge=min(st,1.-st);
  vec4 pixel=texture2D(image,clamp(st,0.,1.));
  pixel.a*=smoothstep(0.,.055,min(edge.x,edge.y));
  return pixel;
}
`;
const paint=`
  if(n.y>.16){
    vec4 wide=coastalPhoto(coastWide,wideArea,wp.xz);
    vec4 town=coastalPhoto(coastTown,townArea,wp.xz);
    vec4 closeUp=coastalPhoto(coastClose,closeArea,wp.xz);
    vec3 rgb=mix(mix(wide.rgb,town.rgb,town.a),closeUp.rgb,closeUp.a);
    float quality=max(max(town.a,closeUp.a),wide.a);
    float gray=dot(rgb,vec3(.25,.63,.12));
    // Dark blue offshore pixels must not paint the elevated edge of a quay.
    float dry=1.-smoothstep(.04,.16,rgb.b-rgb.r)*(1.-smoothstep(.18,.41,gray));
    vec3 printColor=mix(vec3(gray),rgb,1.07);
    printColor*=.85+.26*mix(max(sun,0.),.32,overcast)+.16*(crowns.a-.48);
    printColor+=.085*(nearRock.a-.5)*(1.-smoothstep(75.,680.,d));
    col=mix(col,clamp(printColor,vec3(.035),vec3(.94)),.95*dry*quality*smoothstep(.16,.59,n.y));
  }
`;

function coastMaterial(base,grids,gonoura,sakura,izu){
  const uniforms={...base.uniforms};
  for(const [name,area,grid] of [['coastWide','wideArea',grids[0]],['coastTown','townArea',grids[1]],['coastClose','closeArea',grids[2]]]){
    uniforms[name]={value:grid.texture};
    uniforms[area]={value:grid.rect};
  }
  const marker='float air=d*fogDensity;';
  // The apron uses lamp pools. Lift only the unlit slope behind it, grading
  // into the unmodified terrain and leaving daylight and all other ports alone.
  const hill=gonoura?`
    float localHill=1.-smoothstep(980.,2240.,length(wp.xz-vec2(${gonoura.x.toFixed(2)},${gonoura.z.toFixed(2)})));
    float rise=smoothstep(2.5,15.,wp.y);
    float bounce=localHill*rise*(1.-smoothstep(.0,.34,daylight));
    col+=bounce*vec3(.63,.51,.37)*(.66+.28*max(n.y,0.)+.33*(crowns.a-.5)+.25*n.z);
  `:'';
  // The optional basemap normally replaces land colours. Retain the volcanic
  // relief over it only on the mountain; the ferry aprons keep the map.
  if(sakura)uniforms.hasTerrace={value:false};
  const varying=sakura?'varying vec3 lavaTone;uniform bool hasTerrace;\n':'';
  const {x0,z0,nx,nz,cell}=sakuraGrid;
  const lava=sakura?`
    // The port renderer replaces the inland shader. Retain the inset's
    // vertex colours and relief under the optional photographic layer.
    if(hasTerrace){
      vec2 coast=wp.xz-vec2(-852002.54,1727520.);
      float sector=1.-smoothstep(1080.,1660.,length(coast));
      if(sector>0.){
        vec3 surface=sqrt(max(lavaTone,vec3(.001)));
        float relief=dot(n,normalize(vec3(-.52,.47,.65)))-.46;
        float cliff=1.-smoothstep(.41,.91,n.y);
        float head=smoothstep(295.,399.,coast.x)*(1.-smoothstep(340.,670.,abs(coast.y)));
        float beds=wp.y+.175*(coast.x-475.)-.065*coast.y+1.8*(b.g-.5);
        float bands=.65*sin(1.55*beds)+.35*sin(3.22*beds+.8*a.a);
        surface*=mix(vec3(1.),vec3(.78,.83,.92),head*(1.-smoothstep(2.,9.,wp.y)));
        // Shade a shallow, wet strip on the strand without lowering the DEM.
        float beachMask=(1.-smoothstep(115.,260.,coast.x))*smoothstep(-95.,12.,coast.y);
        float wet=beachMask*smoothstep(.77,.96,n.y)*(1.-smoothstep(.55,2.65,wp.y+.57*(b.g-.5)));
        surface*=mix(vec3(1.),vec3(.64,.69,.76),wet);
        float tooth=.31*(crowns.a-.5)+.26*(b.g-.5)+.23*(a.a-.5);
        surface*=clamp(.67+.40*mix(max(sun,0.),.40,overcast)+.34*relief+tooth+.16*cliff*bands,.38,1.23);
        col=mix(col,surface,sector*.94);
      }
    }
    vec2 lavaPoint=wp.xz-vec2(${x0.toFixed(2)},${z0.toFixed(2)});
    vec2 lavaEdge=min(lavaPoint,vec2(${(nx-1)*cell}.,${(nz-1)*cell}.)-lavaPoint);
    float mountain=smoothstep(0.,350.,min(lavaEdge.x,lavaEdge.y))*smoothstep(7.,45.,wp.y);
    if(mountain>0.){
      vec3 lava=sqrt(max(vec3(.002),lavaTone));
      float exposed=smoothstep(-.03,.04,lava.r-lava.g);
      float chisel=dot(n,normalize(vec3(-.32,.38,.83)))-.39;
      float grain=.28*(crowns.a-.5)+.31*(a.a-.5)+.19*(b.g-.5);
      lava*=mix(vec3(.92,.94,.96),vec3(.81,.75,.71),exposed);
      lava*=max(.33,.63+.51*mix(sun,.48,overcast)+grain+.59*chisel);
      col=mix(col,lava,mountain*mix(.68,.95,exposed));
    }
  `:'';
  let fragmentShader=varying+samples+base.fragmentShader.replace(marker,paint+hill+lava+'\n  '+marker);
  if(izu){
    // Mixing absolute coordinates on two planes produces a very high UV
    // derivative far from the origin. Keep the Blender relief in local metres.
    const night='col*=mix(vec3(.108,.156,.244)';
    fragmentShader=fragmentShader
      .replace('vec2 metres=mix(q,wp.xz,smoothstep(.08,.65,abs(n.y)));',
        'vec2 metres=wp.xz-vec2(-40960.,1310720.)+wp.y*vec2(.42,-.56);')
      .replace(night,islandFace+night);
  }
  return new T.ShaderMaterial({uniforms,side:base.side,fog:true,vertexColors:sakura,
    vertexShader:sakura?varying+base.vertexShader.replace('wp=position;','wp=position;lavaTone=color.rgb;'):base.vertexShader,
    fragmentShader});
}

// Split by the centroid in tile coordinates. Tile buffers overlap by design.
// Positive winding in the screen coordinate system denotes an outer ring.
export function footprint(p,b){
  let x=0,z=0,area=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    x+=p[i];z+=p[i+1];area+=p[j]*p[i+1]-p[i]*p[j+1];
  }
  x*=2/p.length;z*=2/p.length;
  if(!Number.isFinite(x+z)||area<=0||p.length<6||x<0||x>=512||z<0||z>=512)return null;
  const sx=b.w/512,sz=b.h/512;
  const row=[p.height,b.x+x*sx,b.z+z*sz];
  for(let j=0;j<p.length;j+=2)row.push((p[j]-x)*sx*2,(p[j+1]-z)*sz*2);
  return {row,area:area*sx*sz*.5};
}

import {agedQuay} from './coast-finish.js';
export function coastal({scene,env,source,sim,coast,unproject,project,cityBlock,detail}){
  const local=source===env.land;
  const geo=sim.west?.geography??coast;
  const mode=local?'uraga':geo.mode||'west';
  const japan=['uraga','west','bay','irago','miyako','tsugaru','aomori','hakodate','niigata','maizuru','maizuruEast','sendai','oarai','tsushimaRun','ikiTsushima','ryukyu','sadoRun','izuRun','ogasawara','iwoto','minamitori'].includes(mode);
  const {inland}=sim.coast;
  // Black Sea ports have a screened civil footprint layer. Use broad
  // terrain only near restricted islands and avoid reintroducing details.
  const overviewOnly=mode==='blackFree'||mode==='iwoto'||mode==='minamitori'||mode==='cubaLoop';
  const origin=sim.own,{lon,lat}=unproject(origin);
  const ox=origin.x,oz=origin.z;
  const kx=1/(unproject({x:ox+1,z:oz}).lon-lon),kz=1/(lat-unproject({x:ox,z:oz+1}).lat);
  const ll=(x,z)=>[lon+(x-ox)/kx,lat-(z-oz)/kz];
  const stats=scene.userData.coastalStats={mode,pending:true,bytes:0,images:0,blocks:0,plateau:0,quays:0,cranes:0,tiles:0,errors:0,version:1};
  const root=scene.userData.coastalShadow=new T.Group();
  // A georeferenced overview travels inside these ports' lazy chart packs.
  // Leave the near grids free for detailed online cells and building footprints.
  const chart=sim.west?.route.chart;
  const ferryDistrict=sakuraDistrict(chart);
  const reserved=occupiesAtrium(chart?.districts,project);
  const islands=chart?.ports?.filter(p=>p.taneQuay).map(p=>islandFrame(chart,p))??[];
  if(mode==='ryukyu'&&chart)islands.push(...inletFrames(chart));
  const onPier=(x,z)=>islands.some(f=>f.inside(x,z))||
    (mode==='ryukyu'&&terrace?.occupied?.(x,z));
  let terrace,reliefVersion;
  const orthoPack=chart?.ortho;
  const ferryEdges=chart?.ferryQuays&&chart.wharfEdges.map(([a,b])=>project((a[0]+b[0])/2,(a[1]+b[1])/2));
  const ferry=ferryEdges?(x,z)=>ferryEdges.some(p=>Math.hypot(x-p.x,z-p.z)<410):
    mode==='west'?(x,z)=>nearUkoBerth(...ll(x,z)):null;
  const grids=[atlas(orthoPack?6:2),atlas(3),atlas(2)];
  const gonoura=mode==='ikiTsushima'?{x:ox+(129.67834-lon)*kx,z:oz+(lat-33.74621)*kz}:null;
  const home=env.land.material,material=coastMaterial(home,grids,gonoura,mode==='ryukyu',mode==='izuRun');
  const facades=scene.userData.uragaCity.material;
  const saved=new Map(),cells=new Map(),requests=new Map(),jobs=[];
  root.userData.roadTiles=cells;
  const known=Object.values(sim.west?.route.chart?.equipment??{}).flat().filter(p=>p?.lon).map(p=>project(p.lon,p.lat));
  const ground=local?(x,z)=>scene.userData.uragaCity.terrainAt()?.(x,z)??2.1:source.ground;
  const port=detail?.({scene,env,source,sim,project,unproject,root,ground,inland,chart,material});
  const regional=mode==='cuba'||mode==='cubaLoop'?cubaScenery({T,root,project,ground,inland,mode:sim.mode,env,localHavana:!!port}):null;
  const cuba=port?{occupied:(x,z)=>port.occupied(x,z)||regional?.occupied(x,z),
    update(pos,low,plan,time){regional?.update(pos,low,plan,time);port.update(pos,low,plan,time);},
    dispose(){regional?.dispose();port.dispose();}}:regional;
  const fittings=agedQuay(new T.MeshLambertMaterial());
  const test=frame(1);
  let closed=false,loading=0,pattern,prevKey='',prevX=Infinity,prevZ=Infinity;
  let maxRunning=4,dirty=false,waiting=0,cached;
  if(orthoPack){
    const g=grids[0],img=new Image();
    const [w,n,e,s]=geo.bounds;
    g.rect.set(w,n,e-w,s-n);
    g.decoding=true;
    img.onload=()=>{
      if(closed)return;
      g.ctx.drawImage(img,0,0,g.ctx.canvas.width,g.ctx.canvas.height);
      g.decoding=false;g.loaded=true;g.texture.needsUpdate=true;dirty=true;
    };
    img.onerror=()=>{g.decoding=false;stats.errors++;};
    img.src=orthoPack;
  }
  scene.add(root);
  const coverage=roofCoverage();
  if(!local)source.detailedAt=(x,z)=>{
    if(port?.occupied(x,z)||onPier(x,z))return true;
    return !ferryDistrict?.(x,z)&&coverage.covers(x,z);
  };
  if(!local)source.equippedAt=(x,z)=>{
    for(const c of cells.values())if(c.docks?.userData.stats.quays&&has(c.b,x,z))return true;
    return false;
  };

  function bounds(i,j,n,side=1){
    const north=latitude(j,n);
    return {x:ox+(360*i/n-180-lon)*kx,z:oz+(lat-north)*kz,
      w:360*side/n*kx,h:(north-latitude(j+side,n))*kz};
  }
  function bind(mesh){
    if(!mesh||mesh.material===material)return;
    saved.set(mesh,mesh.material);mesh.material=material;
  }
  function request(url,signal){
    return fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(9000)]),credentials:'omit',referrerPolicy:'no-referrer',cache:'force-cache'})
      .then(async r=>{
        if(!r.ok)throw Error('Tile '+r.status);
        const blob=await r.blob();stats.bytes+=blob.size;
        return blob;
      });
  }
  const abortAll=new AbortController();
  function address(){
    return pattern??=request(maps,abortAll.signal).then(b=>b.text()).then(raw=>{
      const url=JSON.parse(raw).tiles?.find(t=>t.startsWith(maps+'/')&&['{z}','{x}','{y}'].every(s=>t.includes(s)));
      if(!url)throw Error('Missing vector grid');
      return url;
    });
  }
  function pump(){
    while(!closed&&waiting&&loading<maxRunning){
      let entry;
      for(const item of requests.values())if(item.ready===false&&!item.started&&(!entry||item.rank<entry.rank))entry=item;
      if(!entry){waiting=0;break;}
      const {key,i,j,z,ctrl,vector}=entry;
      entry.started=true;
      loading++;waiting--;
      (async()=>{
        try{
          const signal=ctrl.signal;
          if(vector){
            const [pm,osm]=await Promise.allSettled([japan?plateau(i,j,signal):null,
              address().then(url=>request(url.replace('{z}',z).replace('{x}',i).replace('{y}',j),signal)).then(b=>b.arrayBuffer())]);
            if(pm.value){entry.pm=pm.value;stats.bytes+=pm.value.bytes;}
            if(osm.status==='fulfilled')entry.buf=osm.value;
            else if(!signal.aborted)stats.errors++;
          }else{
            const url=japan&&z>=14?ortho+z+'/'+i+'/'+j+'.jpg':eox+z+'/'+j+'/'+i+'.jpg';
            const blob=await request(url,signal).catch(error=>{
              if(signal.aborted||!japan||z!==14||mode==='bay'||mode==='uraga')throw error;
              return request(eox+z+'/'+j+'/'+i+'.jpg',signal);
            });
            entry.img=await createImageBitmap(blob);
          }
        }catch(e){
          if(!ctrl.signal.aborted)stats.errors++;
        }finally{
          entry.ready=true;loading--;
          if(closed||requests.get(key)!==entry)entry.img?.close();
          else if(vector)jobs.push(entry.job=makeCell(entry));
          else dirty=true;
          pump();
        }
      })();
    }
  }
  function enqueue(i,j,z,rank,vector=false){
    const key=(vector?'v':'p')+z+'/'+i+'/'+j;
    let item=requests.get(key);
    if(!item){
      item={i,j,z,key,vector,rank,b:bounds(i,j,2**z),ctrl:new AbortController(),ready:false};
      requests.set(key,item);waiting++;
    }
    item.rank=rank;item.keep=true;
    return item;
  }
  function refresh(){
    stats.images=grids[0].loaded?1:0;
    for(const g of grids){
      if(!g.items)continue;
      const {ctx,side,items}=g;
      const tile=ctx.canvas.width/side;
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      for(const e of items)if(e.img){
        ctx.drawImage(e.img,tile*(e.i-g.left),tile*(e.j-g.top),tile,tile);
        stats.images++;
      }
      // The cached OSM roads and industrial zoning are in 512-unit tile
      // coordinates. Avoid overwriting the fine aerial and custom pier work.
      if(g===grids[1]&&!local&&!overviewOnly)for(const e of g.items){
        const cell=cells.get('v'+e.key.slice(1));
        if(!cell?.mapReady||japan&&e.img)continue;
        ctx.save();
        ctx.translate(tile*(e.i-g.left),tile*(e.j-g.top));ctx.scale(tile/512,tile/512);
        ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip();
        ctx.fillStyle='rgba(159,151,139,.24)';ctx.fill(cell.roads.town);
        ctx.fillStyle='rgba(157,151,139,.26)';ctx.fill(cell.zone);
        ctx.fillStyle='rgba(54,92,61,.48)';ctx.fill(cell.roads.wood);
        ctx.lineCap='round';ctx.strokeStyle='rgba(134,132,124,.59)';
        ctx.lineWidth=1.45;ctx.stroke(cell.roads.street);
        ctx.lineWidth=2.65;ctx.strokeStyle='rgba(187,181,163,.73)';ctx.stroke(cell.roads.main);
        ctx.restore();
      }
      g.texture.needsUpdate=true;
    }
    dirty=false;
  }
  function drop(cell){
    for(const m of cell.list){m.removeFromParent();m.geometry.dispose();}
    cell.docks?.removeFromParent();cell.docks?.userData.dispose();
    coverage.drop(cell);cells.delete(cell.key);stats.version++;dirty=true;
  }
  function schedule(pos,low,plan){
    if(Math.hypot(pos.x-prevX,pos.z-prevZ)<90&&cached===low+':'+plan)return;
    prevX=pos.x;prevZ=pos.z;cached=low+':'+plan;
    const [lng,phi]=ll(prevX,prevZ);
    const list=grids.map(({side},k)=>{
      const z=[12,14,15][k],n=2**z;
      return [z,Math.round(east(lng,n)-side/2),Math.round(south(phi,n)-side/2)];
    });
    const key=String(list)+cached;
    if(key===prevKey)return;
    prevKey=key;maxRunning=low?2:4;
    for(const item of requests.values())item.keep=false;
    for(let k=0;k<grids.length;k++){
      if(k===0&&orthoPack)continue;
      const g=grids[k],side=g.side,[z,left,top]=list[k];
      const r=bounds(left,top,2**z,side);
      g.rect.set(r.x,r.z,r.w,r.h);
      g.items=[];g.left=left;g.top=top;
      if(k===2&&(!japan||low||plan))continue;
      if(k>0&&overviewOnly&&(mode==='blackFree'||phi<26||lng>150))continue;
      for(let i=left;i<left+side;i++)for(let j=top;j<top+side;j++){
        const b=bounds(i,j,2**z),dist=Math.hypot(pos.x-b.x-b.w*.5,pos.z-b.z-b.h*.5);
        // The far grid remains visible through the inner grid as it fills.
        const rank=dist/2500+(k===0?1.8:k===2?.65:0);
        if(!touchesLand(b))continue;
        // In Tokyo Bay use GSI aerials and the local vector atlas only.
        if(k!==0||(mode!=='bay'&&mode!=='uraga'))g.items.push(enqueue(i,j,z,rank));
        if(k===1&&dist<(low?2400:4700))enqueue(i,j,z,rank+.32,true);
      }
    }
    for(const [id,e] of requests)if(!e.keep){
      if(!e.started)waiting--;
      e.job?.return();
      e.ctrl.abort();e.img?.close();requests.delete(id);
      if(cells.has(id))drop(cells.get(id));
    }
    dirty=true;pump();
  }
  function touchesLand(b){
    const [west,north,east,south]=geo.bounds;
    if(b.x>east||b.z>south||b.x+b.w<west||b.z+b.h<north)return false;
    if(inland(b.x+.5*b.w,b.z+.5*b.h))return true;
    return edgesFor(b,true);
  }
  function edgesFor(b,first=false){
    const edges=[];
    const blocks=local?[{rings:geo.polygons}]:source.tiles;
    for(const tile of blocks){
      if(!local&&(tile.x>b.x+b.w||tile.x+8192<b.x||tile.z>b.z+b.h||tile.z+8192<b.z))continue;
      for(const ring of tile.rings){
        let a=ring.at(-1);
        for(const p of ring){
          if((local||a[3])&&Math.min(a[0],p[0])<=b.x+b.w&&Math.max(a[0],p[0])>=b.x&&
             Math.min(a[1],p[1])<=b.z+b.h&&Math.max(a[1],p[1])>=b.z){
            if(first)return true;
            edges.push([a[0],a[1],p[0],p[1]]);
          }
          a=p;
        }
      }
    }
    return first?false:edges;
  }

  function localRoofs(){
    // Give PLATEAU and the local GSI footprints priority. Their cells are
    // independent of the Mercator seams, including in the Tokyo Bay charts.
    return scene.children.flatMap(o=>o.visible?o.userData.roofFootprints?.()??[]:[]);
  }
  function* makeCell(e){
    const {key,b,ctrl}=e;
    if(ctrl.signal.aborted)return;
    const zone=new Path2D(),built=new Path2D(),list=[];
    const roads={street:new Path2D(),main:new Path2D(),town:new Path2D(),wood:new Path2D()};
    let outlines=[];
    if(e.buf){
      try{({outlines}=sceneryFeatures(e.buf,true,zone,null,roads));}
      catch{stats.errors++;}
      e.buf=null;
      yield;
    }
    if(e.pm){
      outlines=combineRoofs(outlines,e.pm);e.pm=null;
    }
    const cell={key,b,list,roads,zone,count:0,mapReady:false,plateau:0};
    cells.set(key,cell);
    const old=localRoofs();
    const within=(x,z)=>has(b,x,z);
    const u=x=>(x-b.x)*512/b.w,v=z=>(z-b.z)*512/b.h;
    const fromLocal=(x,z)=>old.some(t=>Math.abs(t.x-x)<t.side/2&&Math.abs(t.z-z)<t.side/2);
    const edges=edgesFor(b);
    const detail=Math.hypot(prevX-b.x-b.w/2,prevZ-b.z-b.h/2)<2200&&maxRunning>2;
    const rows=[];
    for(let i=0;i<outlines.length;i++){
      if(i%80===0)yield;
      const p=outlines[i];
      const block=footprint(p,b);
      if(!block)continue;
      built.moveTo(p[0],p[1]);
      for(let j=2;j<p.length;j+=2)built.lineTo(p[j],p[j+1]);
      built.closePath();
      const {area,row}=block,[h,x,z]=row;
      if(reserved?.(x,z)||cuba?.occupied(x,z)||source.iragoOccupied?.(x,z)||ferryDistrict?.(x,z)||onPier(x,z)||fromLocal(x,z)||!inland(x,z))continue;
      if((mode==='bay'||mode==='uraga')&&scene.userData.uragaCity?.occupied?.(x,z))continue;
      if(area<(detail?35:185)&&h<(detail?8:12))continue;
      if(!detail&&h<9&&area<350)continue;
      if(!edges.length&&h<12&&area<300)continue;
      let dry=true;
      for(let j=3;j<row.length;j+=2){
        if(!inland(x+row[j]*.5,z+row[j+1]*.5)){dry=false;break;}
      }
      if(dry)rows.push({row,score:Math.sqrt(area)*h,pm:p.plateau});
    }
    yield;
    const chosen=selectRoofs(rows,detail?5250:maxRunning===2?725:1650);
    const limit=chosen.length,accepted=[];
    // City geometry is in local metres to retain centimetre precision at
    // large false eastings. Keep the same facades as the core channel.
    const gx=Math.floor(b.x),gz=Math.floor(b.z);
    const site={ground:(x,z)=>ground(gx+x,gz+z),tanks:new Set(),gables:!cuba,
      accept:row=>accepted.push(row)};
    for(let i=0;i<limit;i+=100){
      const batch=chosen.slice(i,Math.min(i+100,limit)).map(({row,pm})=>{
        if(pm)cell.plateau++;
        row[1]-=gx;row[2]-=gz;return row;
      });
      const m=cityBlock(batch,facades,site,detail);
      m.position.set(gx,0,gz);m.layers.enable(12);
      list.push(m);
      yield;
    }
    // Atomically install only completed batches. Until this point the
    // previous city remains intact, even if the request is aborted.
    if(!local)coverage.add(cell,accepted,gx,gz);
    for(const m of list)root.add(m);
    cell.count=accepted.length;
    cell.mapReady=true;dirty=true;stats.version++;
    if(edges.length){
      const industrial=(x,z)=>test.isPointInPath(zone,u(x),v(z))||nearDocks(mode,...ll(x,z));
      const occupied=(x,z)=>cuba?.occupied(x,z)||scene.userData.bayFittings?.(x,z)||known.some(p=>Math.hypot(x-p.x,z-p.z)<72)||test.isPointInPath(built,u(x),v(z));
      const dockEdges=port?.replacesQuay?edges.filter(([x,z,u,v])=>!port.replacesQuay((x+u)/2,(z+v)/2)):edges;
      const visibleEdges=mode==='irago'?dockEdges.filter(([x,z,u,v])=>!source.iragoQuay?.((x+u)/2,(z+v)/2)):
        islands.length||terrace?dockEdges.filter(([x,z,u,v])=>!onPier((x+u)/2,(z+v)/2)):dockEdges;
      const docks=portFittings({T,edges:visibleEdges,ground,industrial,occupied,contains:within,land:inland,detail,material:fittings,tidal:!!orthoPack,ferry});
      cell.docks=docks;
      root.add(docks);
    }
    stats.version++;
  }
  function update(pos,low,plan){
    cuba?.update(pos,low,plan,sim.time);
    root.position.y=local?env.land.position.y:source.root.position.y;
    if(local)bind(env.land);
    else{
      if(mode==='ryukyu'){
        if(reliefVersion!==source.reliefRevision){
          reliefVersion=source.reliefRevision;
          const prior=terrace;
          terrace=source.tiles.find(tile=>tile.refine?.occupied)?.refine;
          material.uniforms.hasTerrace.value=!!terrace;
          // A vector tile may finish first. Its foundations and exclusion
          // areas must be recalculated once the terrain mesh is swapped.
          if(prior!==terrace)for(const [key,item] of requests){
            if(!item.vector||!item.job)continue;
            const {x,z,w,h}=item.b;
            if(![prior,terrace].some(t=>t?.intersects(x,z,Math.max(w,h))))continue;
            item.job.return();
            requests.delete(key);
            if(cells.has(key))drop(cells.get(key));
            prevX=Infinity;prevKey='';
          }
        }
      }
      for(const [m,prior] of saved)if(!m.parent){m.material=prior;saved.delete(m);}
      for(const tile of source.tiles)if(tile.mesh?.visible&&!tile.detailed)bind(tile.mesh);
    }
    schedule(pos,low,plan);
    if(dirty)refresh();
    const until=performance.now()+(low?1.4:2.8);
    while(jobs.length&&performance.now()<=until){
      const job=jobs[0];
      if(job.next().done)jobs.shift();
    }
    const revised=!local&&source.revision!==stats.version;
    if(!local)source.revision=stats.version;
    stats.tiles=requests.size;
    stats.quays=stats.cranes=stats.blocks=stats.plateau=0;
    for(const c of cells.values()){
      stats.blocks+=c.count;
      stats.plateau+=c.plateau;
      if(c.docks){
        stats.cranes+=c.docks.userData.stats.cranes;
        stats.quays+=c.docks.userData.stats.quays;
      }
    }
    return stats.pending=!!(loading||waiting||jobs.length||dirty||revised||grids[0].decoding);
  }
  function dispose(){
    cuba?.dispose();
    closed=true;abortAll.abort();
    for(const e of requests.values()){e.ctrl.abort();e.img?.close();}
    requests.clear();jobs.length=0;
    for(const c of cells.values())drop(c);
    for(const g of grids)g.texture.dispose();
    for(const [mesh,prior] of saved)mesh.material=prior;
    root.removeFromParent();
    fittings.dispose();material.dispose();
    if(!local){delete source.detailedAt;delete source.equippedAt;source.revision=0;}
    delete scene.userData.coastalShadow;
    delete scene.userData.coastalStats;
  }
  return {source,update,dispose,lowSea:!!port};
}
