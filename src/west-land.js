// Local patch mesh for the Seto Inland Sea. Split the actual collision rings,
// not a raster land mask. Each point is [east,south,onCoast,outgoingCoast].
// Pairing crossings along the cut also preserves disconnected headlands.
import * as T from 'three';
import {project} from './coordinates.js';
import {kudakoTiles} from './kudako-terrain.js';
import {reliefPeaks,keepPeaks,rimHeight} from './relief-peaks.js';
import {izuTerrain,izuFinish} from './izu-terrain.js';
import {inletFrames} from './alternate-inlets.js';
import {cityBlock,facade} from './city.js';
import {roofStream} from './roof-stream.js';
import {kanmonGrid,kanmonHeight,kanmonShader,mapKanmon,nearKanmon} from './kanmon-terrain.js';
import {kanmonDetails} from './kanmon-city.js';
import {ondoHeight,ondoCell,outsideOndo} from './ondo-terrain.js';
import {outsideOsaka} from './ajigawa.js';
import {kureGrid,kureHeight,nearKure,kureMap,kureShader} from './kure.js';
import {kanmonTerrain,kureTerrain} from '#area-data';

function cut(ring,axis,line,left,right,boundaryHeight,detailBoundary){
  const n=ring.length;
  const cuts=[];
  let a=ring[n-1];
  for(let i=0;i<n;i++){
    const b=ring[i];
    if((a[axis]<line)!==(b[axis]<line)){
      const t=(line-a[axis])/(b[axis]-a[axis]);
      const other=a[1-axis]+t*(b[1-axis]-a[1-axis]);
      const p=axis?[other,line,a[3],a[3]]:[line,other,a[3],a[3]];
      if(boundaryHeight&&!a[3]&&(detailBoundary?.(p[0],p[1])||kanmon.boundary(p[0],p[1])||kure.boundary(p[0],p[1]))){
        const h1=a[4]??boundaryHeight(a[0],a[1],a[2]);
        const h2=b[4]??boundaryHeight(b[0],b[1],b[2]);
        p[4]=h1+t*(h2-h1);
      }
      cuts.push({i,p,other});
    }
    a=b;
  }
  if(!cuts.length){(a[axis]<line?left:right).push(ring);return;}
  const ordered=cuts.length===2?cuts:cuts.slice().sort((a,b)=>a.other-b.other);
  for(let i=0;i<ordered.length;i++)ordered[i].next=ordered[i^1];
  for(let i=0;i<cuts.length;i++)cuts[i].end=cuts[(i+1)%cuts.length];
  for(const c of cuts){
    if(c.used)continue;
    const out=ring[c.i][axis]<line?left:right;
    let edge=c;
    const piece=[];
    do{
      edge.used=true;
      piece.push(edge.p);
      for(let i=edge.i;i!==edge.end.i;i=(i+1)%n)piece.push(ring[i]);
      const [x,z,bank]=edge.end.p;
      piece.push([x,z,bank,false,edge.end.p[4]]);
      edge=edge.end.next;
    }while(!edge.used);
    if(piece.length>=3)out.push(piece);
  }
}

// Including sub-metre offsets prevents a tile boundary coinciding with a
// vertical/horizontal stretch of quay surveyed in decimal degrees.
const size=8192, dx=91.478297,dz=74.370223;
const kanmon=kanmonGrid(dx,dz);
const kure=kureGrid(dx,dz);
function partition(geo){
  const [west,north,east,south]=geo.bounds;
  const tiles=[];
  const split=(rings,x,z,w,h)=>{
    if(!rings.length)return;
    if(w===1&&h===1){
      tiles.push({rings,x:x*size+dx,z:z*size+dz});
      return;
    }
    const l=[],r=[],vertical=w>h;
    const m=Math.floor((vertical?w:h)/2);
    const line=vertical?(x+m)*size+dx:(z+m)*size+dz;
    for(const ring of rings)cut(ring,vertical?0:1,line,l,r);
    if(vertical){
      split(l,x,z,m,h);split(r,x+m,z,w-m,h);
    }else{
      split(l,x,z,w,m);split(r,x,z+m,w,h-m);
    }
  };
  const x=Math.floor((west-dx)/size),z=Math.floor((north-dz)/size);
  // Breakwater collision rings are already rendered as Blender meshes.
  const terrain=geo.terrainCount==null?geo.polygons:geo.polygons.slice(0,geo.terrainCount);
  const rings=terrain.map(r=>r.map(([x,z])=>[x,z,true,true]));
  split(rings,x,z,Math.ceil((east-dx)/size)-x,Math.ceil((south-dz)/size)-z);
  izuTerrain(geo,tiles,size);
  kudakoTiles(geo,tiles,size);
  for(const p of reliefPeaks(geo,geo.toLocal??project)){
    const tile=tiles.find(t=>p.x>t.x&&p.z>t.z&&p.x<t.x+size&&p.z<t.z+size);
    if(tile)(tile.peaks??=[]).push(p);
    if(p.surveyed)for(const t of tiles){
      if(p.x>t.x-512&&p.x<t.x+size+512&&p.z>t.z-512&&p.z<t.z+size+512)(t.rim??=[]).push(p);
    }
  }
  return tiles;
}

// GSI DEM pixel centres on a Web Mercator tile grid. The projected northing
// step varies by latitude. Search each axis once per sampled vertex.
function terrainHeight({lon,lat,h,grids},projectPoint=project){
  if(grids){
    const tiles=grids.map(g=>({a:projectPoint(g.lon[0],g.lat[0]),b:projectPoint(g.lon.at(-1),g.lat.at(-1)),sample:terrainHeight(g,projectPoint)}));
    return (x,z,bank)=>tiles.find(t=>t.a.x<=x&&t.a.z<=z&&x<=t.b.x&&z<=t.b.z)?.sample(x,z,bank)??2.1;
  }
  const xs=lon.map(a=>projectPoint(a,lat[0]).x),zs=lat.map(b=>projectPoint(lon[0],b).z);
  const width=xs.length;
  const cell=(axis,x)=>{
    let lo=0,hi=axis.length-1;
    while(hi>lo+1){
      const mid=(hi+lo)>>1;
      if(axis[mid]<=x)lo=mid;else hi=mid;
    }
    return lo;
  };
  return (x,z,bank)=>{
    const col=cell(xs,x),row=cell(zs,z);
    const a=(x-xs[col])/(xs[col+1]-xs[col]),b=(z-zs[row])/(zs[row+1]-zs[row]);
    const i=col+row*width;
    const coarse=(1-b)*((1-a)*h[i]+a*h[i+1])+b*((1-a)*h[i+width]+a*h[i+width+1]);
    const m=ondoHeight(x,z,kureHeight(x,z,kanmonHeight(x,z,coarse)));
    // The sea edge is a short quay or rocky face. Never extend an inland
    // DEM sample vertically to the sea when a cell straddles the shore.
    return bank?2.1+Math.min(11,Math.max(0,m-6)*.23):Math.max(2.1,m);
  };
}

// Interpolate the same grid on both sides of each split. Only physical
// shore segments receive a below-water skirt, never the interior cuts.
function build(tile,height,mode,detail,forms,canal){
  if(!detail&&tile.kudako){
    detail=tile.kudako;
    height=detail.sample(height);
  }
  const xyz=[],triangles=[],grid=new Map();
  const harbour=detail?null:tile.izu;
  const block=(v,offset)=>Math.floor((v-offset)/128)*128+offset+64;
  const scale=(x,z)=>harbour.spacing(block(x,dx),block(z,dz));
  if(harbour){
    const raw=height;
    height=(x,z,bank)=>harbour.height(x,z,raw(x,z,bank),bank);
  }
  for(const p of tile.rim??[])if(p.island==='miyake')p.base=height(p.x,p.z,false);
  // Dover's chalk outcrops between the harbour and South Foreland.
  // Limit the finer mesh and pale rock colour to this stretch of coast.
  const chalk=mode==='dover';
  const nw=chalk&&project(1.342,51.163),se=chalk&&project(1.402,51.126);
  const chalkCoast=(x,z,pad=0)=>chalk&&x>=nw.x-pad&&x<=se.x+pad&&z>=nw.z-pad&&z<=se.z+pad;
  const point=(p)=>{
    const [x,z,edge]=p;
    const key=(x-tile.x)*16384+(z-tile.z);
    if(!edge&&grid.has(key))return grid.get(key);
    const i=xyz.length/3;
    const value=p[4]??height(x,z,edge);
    xyz.push(x,tile.rim&&!edge?rimHeight(tile.rim,x,z,value):value,z);
    if(!edge)grid.set(key,i);
    return i;
  };
  function patch(r){
    const ids=r.map(point);
    const outline=r.map(p=>new T.Vector2(p[0]-tile.x,p[1]-tile.z));
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(outline,[])){
      const a=ids[i],b=ids[j],c=ids[k];
      if(!mode&&r[i][2]&&r[j][2]&&r[k][2]){
        // A small island may contain no grid samples. Preserve its interior.
        const x=(r[i][0]+r[j][0]+r[k][0])/3,z=(r[i][1]+r[j][1]+r[k][1])/3;
        const mid=xyz.length/3;
        xyz.push(x,height(x,z,false),z);
        triangles.push(a,mid,b,b,mid,c,c,mid,a);
      }else triangles.push(a,c,b);
    }
    for(let i=0;i<r.length;i++){
      if(!r[i][3])continue;
      const j=(i+1)%r.length,[x,z]=r[i],[u,v]=r[j],n=xyz.length/3;
      const toe=mode==='darwin'||mode==='cairns'?-11:-3;
      xyz.push(x,xyz[ids[i]*3+1],z,u,xyz[ids[j]*3+1],v,u,toe,v,x,toe,z);
      if(forms){for(const index of forms.shore)triangles.push(n+index);}
      else triangles.push(n,n+1,n+2,n,n+2,n+3);
    }
  }
  function descend(rings,x,z,w,d,fine=false){
    if(!rings.length)return;
    if(w===256&&d===256)fine=mode==='gibraltar'?
      Math.abs(x-463000)<2600&&Math.abs(z+14500)<3900:chalkCoast(x,z,256)||kanmon.cell(x,z)||kure.cell(x,z)||(!mode&&ondoCell(x,z));
    const rim=tile.rim?.some(p=>Math.abs(p.x-x-w/2)<w/2+380&&Math.abs(p.z-z-d/2)<d/2+380);
    const cell=canal?.fine(x+w/2,z+d/2)&&w<=256&&d<=256?32:detail?detail.spacing(x,z,w,d):harbour?Math.min(rim?32:128,scale(x,z)):rim?32:!mode&&w<=256&&d<=256&&ondoCell(x,z)?16:['izuRun','iwoto','ogasawara','minamitori'].includes(mode)?128:fine?(mode?64:32):256;
    if(w<=cell&&d<=cell){for(const ring of rings)patch(ring);return;}
    const left=[],right=[],axis=w>d?0:1;
    const line=axis?z+d/2:x+w/2;
    const stitch=detail?.boundary&&w<=256&&d<=256?detail.boundary:
      tile.rim&&rim&&cell>=32&&w<=128&&d<=128?(u,v)=>!tile.rim.some(p=>Math.abs(u-p.x)<380&&Math.abs(v-p.z)<380):
      harbour&&w<=128&&d<=128?(u,v)=>Math.max(scale(u-.05,v-.05),scale(u+.05,v+.05))>=Math.max(w,d):null;
    for(const ring of rings)cut(ring,axis,line,left,right,fine||stitch?height:null,stitch);
    if(axis){
      descend(left,x,z,w,d/2,fine);descend(right,x,line,w,d/2,fine);
    }else{
      descend(left,x,z,w/2,d,fine);descend(right,line,z,w/2,d,fine);
    }
  }
  descend(tile.rings,tile.x,tile.z,size,size);
  if(tile.peaks&&!detail)keepPeaks(tile.peaks,xyz,triangles);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  if(mode){
    const colors=[],desert=mode==='suez'||mode==='djibouti'||mode==='aden'||mode==='redSea'&&tile.z>4450000,c=new T.Color();
    const normals=geometry.getAttribute('normal');
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],z=xyz[i+2],y=xyz[i+1],slope=Math.abs(normals.getY(i/3));
      const wooded=mode==='izuRun'||mode==='sadoRun'||mode==='ryukyu'||mode==='ogasawara';
      const bare=slope<(wooded?.61:.78)||y<3||y>(wooded?1250:650);
      const white=chalkCoast(x,z)&&slope<.97&&y>=2;
      c.set(desert?(y<2.15?0xba905e:0xe9c78c):white?0xfffaef:bare?(wooded?0x7e776c:0xb6aa91):
        wooded&&y>18?(y>80?0x446643:0x608251):0x728958);
      const grain=Math.sin(.0052*x+.001*z)+Math.cos(.012*z-.003*x)+.45*Math.sin(.061*x-.003*z);
      harbour?.tint(c,x,y,z,slope);
      c.multiplyScalar(.96+.082*grain);
      detail?.tint?.(c,x,y,z,slope);
      colors.push(c.r,c.g,c.b);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

// GSI optimal vector tiles z16. Ground the walls in rendered triangles,
// not the much coarser DEM. Every top face lies within one 256 m cell.
function buildingGround(tiles){
  const lookup=new Map();
  const key=(x,z,unit)=>Math.floor((x-dx)/unit)*4096+Math.floor((z-dz)/unit);
  for(const tile of tiles)lookup.set(key(tile.x+1,tile.z+1,size),tile);
  return (x,z)=>{
    const tile=lookup.get(key(x,z,size));
    if(!tile?.mesh)return 2.1;
    const geo=tile.mesh.geometry,p=geo.attributes.position.array,f=geo.index.array;
    let bins=geo.userData.terrain;
    if(!bins){
      bins=geo.userData.terrain=new Map();
      for(let i=0;i<f.length;i+=3){
        const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
        if(Math.min(p[a+1],p[b+1],p[c+1])<0)continue;
        const k=key((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3,256);
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(i);
      }
    }
    for(const i of bins.get(key(x,z,256))||[]){
      const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
      const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2];
      const det=u*t-v*s;
      if(!det)continue;
      const m=((x-p[a])*t-(z-p[a+2])*s)/det,n=((z-p[a+2])*u-(x-p[a])*v)/det;
      if(m>=-1e-5&&n>=-1e-5&&m+n<=1.00001)return (1-m-n)*p[a+1]+m*p[b+1]+n*p[c+1];
    }
    return 2.1;
  };
}

function waterfront(scene,root,ground,kind='west'){
  const material=facade(scene.userData.daylight);
  const stream=roofStream(kind,root,(rows,detailed,tanks)=>
    cityBlock(kind==='west'?rows.filter(r=>outsideOndo(r)&&outsideOsaka(r)):rows,material,{ground,tanks},detailed));
  let details;
  return (own,plan,low,on)=>{
    if(on&&kind==='west'){
      details??=kanmonDetails(root,{ground});
      details?.(own.x,own.z,plan);
    }
    return stream.update(own,plan,low,on,performance.now()+(low?1:2.5));
  };
}

import {patinaGLSL} from './coast-finish.js';
// Only the local cape needs these pale tilted strata and the contrasting
// grass and concrete on the level shelf. Grain uses metres from the cape.
const islandBanks=`
  vec3 q=terrainLocal-vec3(-852002.54,0.,1727520.);
  if(abs(q.x)<1170. && abs(q.z)<990.){
    float edge=(1.-smoothstep(760.,1160.,abs(q.x)))*(1.-smoothstep(670.,980.,abs(q.z)));
    vec2 uv=q.xz;
    float a=bankField(uv*.056), b=bankField(uv*.289);
    float level=1.-smoothstep(.34,1.15,abs(q.y-18.5));
    float area=(1.-smoothstep(150.,200.,abs(q.x-4.)*.62+abs(q.z+214.+q.x*.49)*.43))
                *smoothstep(-465.,-411.,q.z)*(1.-smoothstep(-105.,-63.,q.z));
    float ledge=smoothstep(.18,.68,1.-surface.y);
    float headland=smoothstep(270.,385.,q.x);
    float sand=(1.-smoothstep(2.3,8.3,q.y))*(1.-headland);
    float rock=max(ledge,headland*(1.-smoothstep(10.,31.,q.y+b*4.)));
    float s=q.y+.16*uv.x+.06*uv.y+2.*a+.43*b;
    float exposed=bankField(vec2(.1*uv.x+.05*uv.y,.54*s));
    float wet=smoothstep(.2,4.1,q.y+.8*b);
    vec3 stone=mix(vec3(.08,.065,.055),vec3(.39,.272,.159),wet);
    vec3 layered=stone*(1.+.29*a+.23*b+.54*exposed+.13*sin(s*2.1));
    vec3 base=mix(diffuseColor.rgb,vec3(.51,.43,.285)*(1.+.18*a+.19*b),sand);
    base=mix(base,layered,rock);
    base=mix(base,vec3(.33,.32,.216)*(1.+.14*a+.13*b),level*area);
    diffuseColor.rgb=mix(diffuseColor.rgb,base,edge);
  }
`;
export function westLand(scene,geo,material,canal){
  const root=new T.Group();
  root.name='Seto Inland Sea · MLIT N03 / GSI DEM';
  root.visible=false;
  scene.add(root);
  const shade=geo.mode?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):
    material??scene.children.find(m=>m.material?.uniforms?.quayShade)?.material??
    new T.MeshLambertMaterial({color:0x5e7951,side:T.DoubleSide});
  const shoreQuality={value:1};
  if(geo.mode&&scene.userData.groundGrain){
    const izu=geo.mode==='izuRun',islands=geo.mode==='ryukyu';
    shade.customProgramCacheKey=()=>izu?'Izu shoreline':islands?'Southern islands':'coastal terrain';
    shade.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,scene.userData.groundGrain);
      shader.uniforms.shoreQuality=shoreQuality;
      shader.vertexShader='varying vec3 terrainLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nterrainLocal=position'+(izu?'-vec3(-40960.,0.,1310720.)':'')+';');
      shader.fragmentShader=patinaGLSL+'varying vec3 terrainLocal;uniform sampler2D groundRelief;uniform float groundReady,shoreQuality;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',izu?'#include <color_fragment>\n'+izuFinish:`
          #include <color_fragment>
          vec4 sampleField=texture2D(groundRelief,terrainLocal.xz/12.);
          // Project from the two sides on steep cliffs. A horizontal UV
          // map alone stretches one texel through a whole sea cliff.
          vec3 faceWeight=abs(cross(dFdx(terrainLocal),dFdy(terrainLocal)));
          vec3 surface=faceWeight/max(.000001,length(faceWeight));
          float cliff=(1.-smoothstep(.27,.91,surface.y))*smoothstep(3.,24.,terrainLocal.y);
          vec4 east=texture2D(groundRelief,terrainLocal.zy/12.);
          vec4 north=texture2D(groundRelief,terrainLocal.xy/12.);
          float mixAxis=surface.x/max(.0001,surface.x+surface.z);
          sampleField=mix(sampleField,mix(north,east,mixAxis),cliff);
          vec2 wallUV=vec2(dot(terrainLocal.xz,vec2(.69,.72)),terrainLocal.y);
          float beds=bankField(wallUV*vec2(.011,.045));
          float seams=bankField(wallUV*vec2(.063,.119)+beds);
          diffuseColor.rgb*=1.+cliff*(.29*beds+.24*seams);
          float hillside=smoothstep(.016,.105,diffuseColor.g-diffuseColor.r);
          float grains=mix(sampleField.b,sampleField.r,hillside);
          diffuseColor.rgb*=1.+groundReady*(grains-.5)*.25;
          vec3 patina=terrainLocal;
          patina.xz+=terrainLocal.y*vec2(.71,-.69)*cliff;
          diffuseColor.rgb=bankFinish(diffuseColor.rgb,patina,length(fwidth(terrainLocal)));
          ${islands?islandBanks:''}
        `);
    };
  }
  let tiles,height,ports,photo,kurePhoto,ground;
  function update(camera,own,visible,overview,offset=0,low=false){
    shoreQuality.value=low||overview||camera?.position?.y>900?0:1;
    root.position.y=-offset;
    root.visible=!!visible;
    if(!visible||photo&&!kanmonTerrain.samples||kurePhoto&&!kureTerrain.samples){
      for(const t of tiles??[])if(t.mesh){
        root.remove(t.mesh);t.mesh.geometry.dispose();t.mesh=null;
      }
      if(photo&&photo!==shade){photo.uniforms.kmImage.value?.dispose();photo.dispose();}
      if(kurePhoto&&kurePhoto!==shade){kurePhoto.uniforms.kureImage.value?.dispose();kurePhoto.dispose();}
      tiles=photo=kurePhoto=ground=height=null;
    }
    if(!visible){
      ports?.(own,false,low,false);
      return false;
    }
    tiles??=partition(geo);
    scene.userData.coastalLand=update;
    update.tiles=tiles;
    if(!height){
      height=terrainHeight(geo.elevation,geo.toLocal);
      if(canal){
        // The DEM is absolute. Preserve high terrain rather than adding the
        // lake height twice. Low shore vertices span down to the water.
        const dem=height;
        height=(x,z,edge)=>canal.bank(x,z,dem(x,z,edge));
      }
      if(geo.mode==='ryukyu'){
        // Avoid DEM roof heights poking through the two new aprons. This
        // changes only the land renderer, never soundings or collisions.
        const dem=height,frames=inletFrames(geo);
        height=(x,z,bank)=>frames.some(f=>f.inside(x,z))?2.1:dem(x,z,bank);
      }
      if(geo.mode==='irago'){
        // A surface model includes tank and roof tops. Level only the
        // reclaimed vehicle yards, industrial berths and runway (estimates).
        const dem=height;
        const strips=[[136.809,35.024,136.851,35.0515],[136.851,35.041,136.899,35.055],
          [136.840,35.056,136.851,35.065],[136.872,35.086,136.889,35.097],
          [136.82,34.96,136.858,35.012],[136.799,34.839,136.818,34.877]].map(([a,b,c,d])=>
            [project(a,d),project(c,b)]);
        height=(x,z,edge)=>strips.some(([p,q])=>x>=p.x&&x<=q.x&&z>=p.z&&z<=q.z)?2.65:dem(x,z,edge);
      }
    }
    ground??=buildingGround(tiles);
    if(!geo.mode){
      scene.userData.kureGround=ground;
      ports??=waterfront(scene,root,ground);
    }else if(geo.mode==='bay')ports??=waterfront(scene,root,ground,'bay');
    const {x,z,y}=camera.position;
    const radius=overview?Math.max(33000,y*1.5):Math.min(80000,Math.max(geo.elevation?.grids?34000:18500,y*2.3));
    for(const tile of tiles){
      const d=Math.hypot(Math.max(0,Math.abs(x-tile.x-size/2)-size/2),
        Math.max(0,Math.abs(z-tile.z-size/2)-size/2));
      if(d<=radius){
        const local=!!kanmonTerrain.samples&&nearKanmon(tile.x,tile.z,size);
        const atKure=!!kureTerrain.samples&&nearKure(tile.x,tile.z,size);
        // Replace a cached coarse tile when its port imagery and DEM arrive.
        if(tile.mesh&&!tile.detailed&&(local||atKure)){
          root.remove(tile.mesh);
          tile.mesh.geometry.dispose();
          tile.mesh=null;
        }
        if(!tile.mesh){
          const geometry=build(tile,tile.refine?.sample(height)??height,geo.mode,tile.refine,scene.userData.landForms,canal);
          tile.detailed=local||atKure;
          if(local){
            mapKanmon(geometry);
            photo??=kanmonShader(shade);
          }else if(atKure){
            kureMap(geometry);
            kurePhoto??=kureShader(shade);
          }
          tile.mesh=new T.Mesh(geometry,local?photo:atKure?kurePhoto:shade);
          root.add(tile.mesh);
        }
        tile.mesh.visible=true;
      }else if(tile.mesh){
        tile.mesh.visible=false;
        if(d>radius+size*2){
          root.remove(tile.mesh);
          tile.mesh.geometry.dispose();
          tile.mesh=null;
        }
      }
    }
    return ports?.(own,overview,low,true)??false;
  }
  // Aids use the same interpolated mesh as buildings once the tile is loaded.
  update.ground=(x,z)=>ground?.(x,z)??2.1;
  // A visual inset uses the same physical shoreline. Do not modify the
  // chart, collision index or the shared elevation arrays.
  update.refine=(detail,owner)=>{
    update.reliefRevision=(update.reliefRevision??0)+1;
    for(const tile of tiles??[]){
      if(owner&&tile.refine!==owner)continue;
      if(detail?!detail.intersects(tile.x,tile.z,size):!tile.refine)continue;
      tile.refine=detail;
      if(tile.mesh){
        const old=tile.mesh.geometry;
        tile.mesh.geometry=build(tile,detail?.sample(height)??height,geo.mode,detail,scene.userData.landForms,canal);
        old.dispose();
      }
    }
  };
  update.root=root;
  update.dispose=()=>{
    if(scene.userData.coastalLand===update)delete scene.userData.coastalLand;
    root.removeFromParent();
    if(geo.mode)shade.dispose();
    root.traverse(o=>{if(o.geometry)o.geometry.dispose();});
    if(scene.userData.kureGround===ground)delete scene.userData.kureGround;
  };
  return update;
}
