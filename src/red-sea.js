// Display-only Red Sea coastal land relief.
// See NORTH-LAND.md and CREDITS.md for sources, dates and limits.
// No voyage state, nautical lights, chart, mask or weather is modified.
const M=111195, RAD=Math.PI/180, STEP=M/12;
const regions=[
  [38,24,'Yanbu'],[43,13,'Hanish and Bab al Mandab'],[42,15,'Southern Red Sea']
].map(([lon,lat,name])=>({lon,lat,name,cos:Math.cos(lat*RAD),span:M*Math.cos(lat*RAD)/5}));
const tile=(i,j)=>i*1024+j;
const live=new Set();
export function redSeaTile(west,north){
  const k=tile(Math.round(west*5),Math.round(north*12));
  for(const active of live)if(active.has(k))return true;
  return false;
}
// Query the exact display triangles, never the chart or collision mask.
// Outside a loaded, visible region returns undefined, sea returns null.
export function redSeaElevation(lon,lat){
  if(!Number.isFinite(lon)||!Number.isFinite(lat))return;
  const i=Math.floor(lon*5),j=Math.ceil(lat*12),id=tile(i,j);
  for(const active of live){
    if(!active.has(id))continue;
    const entry=active.tiles.get(id),{info,mesh}=entry;
    const {r,x,z,nt}=info,g=mesh.children[0].geometry;
    const p=g.attributes.position.array,t=g.index.array;
    const X=(lon-r.lon)*M*r.cos,Z=(r.lat-lat)*M;
    const cellX=v=>Math.max(0,Math.min(47,Math.floor(48*(v-x)/r.span)));
    const cellZ=v=>Math.max(0,Math.min(23,Math.floor(24*(z-v)/STEP)));
    if(!entry.bins){
      const bins=entry.bins=new Map();
      for(let k=0;k<nt*3;k+=3){
        const a=3*t[k],b=3*t[k+1],c=3*t[k+2];
        const x0=cellX(Math.min(p[a],p[b],p[c])),x1=cellX(Math.max(p[a],p[b],p[c]));
        const z0=cellZ(Math.max(p[a+2],p[b+2],p[c+2])),z1=cellZ(Math.min(p[a+2],p[b+2],p[c+2]));
        for(let u=x0;u<=x1;u++)for(let v=z0;v<=z1;v++){
          const cell=u+v*48;
          if(!bins.has(cell))bins.set(cell,[]);
          bins.get(cell).push(k);
        }
      }
    }
    for(const k of entry.bins.get(cellX(X)+48*cellZ(Z))||[]){
      const a=3*t[k],b=3*t[k+1],c=3*t[k+2];
      const u=X-p[a],v=Z-p[a+2],bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2];
      const d=bx*cz-bz*cx;
      if(Math.abs(d)<1e-8)continue;
      const B=(u*cz-v*cx)/d,C=(v*bx-u*bz)/d,A=1-B-C;
      if(Math.min(A,B,C)>=-1.e-6)return p[a+1]*A+p[b+1]*B+p[c+1]*C;
    }
    return null;
  }
}
function invalid(){throw Error('Invalid Red Sea relief pack');}
async function openPack(readPack){
  const b64=await readPack(RED_SEA_RELIEF);
  const deflated=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):(()=>{
    const s=atob(b64),u=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
    return u;
  })();
  const stream=new Blob([deflated]).stream().pipeThrough(new DecompressionStream('gzip'));
  return decodeRedSea(await new Response(stream).arrayBuffer());
}
export function decodeRedSea(rawArrayBuffer,regionList=regions){
  const bytes=rawArrayBuffer instanceof Uint8Array?rawArrayBuffer:new Uint8Array(rawArrayBuffer);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(0,true)!==0x31534945)invalid();
  const count=view.getUint32(4,true),lookup=new Map();
  if(!count||count>4096)invalid();
  let off=8;
  for(let t=0;t<count;t++){
    const end=off+4+view.getUint32(off,true),region=view.getUint16(off+4,true);
    const blocks=view.getUint16(off+6,true),i=view.getUint16(off+8,true),j=view.getInt16(off+10,true);
    const nv=view.getUint32(off+12,true),nt=view.getUint32(off+16,true),nr=view.getUint32(off+20,true);
    const id=tile(i,j),p=off+24;
    if(end>bytes.length||!regionList[region]||i<170||i>280||j<125||j>310||nv<3||nv>200000||
       blocks!==0||!nt||nt>nv*3||nr>nv*3||lookup.has(id)||p+10*nv+3*nt+2*nr+12*blocks>end)invalid();
    const basis=regionList[region];
    const r=Array.isArray(basis)?{lon:basis[0],lat:basis[1],name:basis[2],cos:Math.cos(basis[1]*RAD),span:M*Math.cos(basis[1]*RAD)/5}:basis;
    if(!Number.isFinite(r.lon+r.lat+r.cos+r.span))invalid();
    const x=(i-r.lon*5)*r.span,z=(r.lat*12-j+1)*STEP;
    lookup.set(id,{id,i,j,x,z,r,region,nv,nt,nr,p,end,blocks});
    off=end;
  }
  if(off!==bytes.length)invalid();
  return {view,bytes,lookup};
}
export function unpackRedSea(pack,info){
  const {view,bytes}=pack,{i,j,x,z,r,nv,nt,nr,end,blocks}=info;
  let p=info.p;
  const limit=end-12*blocks;
  const short=()=>{const v=view.getUint16(p,true);p+=2;return v;};
  const pos=new Float32Array(nv*3),cover=new Uint8Array(nv*4);
  const channel=(c,start,range)=>{
    let val=0;
    for(let n=c;n<nv*3;n+=3){
      val=(val+short())&65535;
      pos[n]=start+range*val;
    }
  };
  channel(0,x,r.span/65535);channel(2,z,-STEP/65535);channel(1,0,.1);
  for(let k=0;k<4;k++)for(let j=k;j<cover.length;j+=4)cover[j]=bytes[p++];
  const read=n=>{
    let last=0;
    const result=new Uint32Array(n);
    for(let h=0;h<n;h++){
      let bits=0,shift=0,b;
      do{
        if(shift>21||p>=limit)invalid();
        b=bytes[p++];bits|=(b&127)<<shift;shift+=7;
      }while(b&128);
      last+=(bits>>>1)^-(bits&1);
      if(last<0||last>=nv)invalid();
      result[h]=last;
    }
    return result;
  };
  const faces=read(nt*3),edges=read(nr*2),roofs=[];
  if(p!==limit)invalid();
  // A near-collinear chord may reverse when integer coordinates are rounded
  // to Float32 at a large regional origin. Preserve the upward top surface.
  for(let k=0;k<faces.length;k+=3){
    const a=3*faces[k],b=3*faces[k+1],c=3*faces[k+2];
    const up=(pos[b+2]-pos[a+2])*(pos[c]-pos[a])-(pos[b]-pos[a])*(pos[c+2]-pos[a+2]);
    if(up<0){const last=faces[k+2];faces[k+2]=faces[k+1];faces[k+1]=last;}
  }
  if(p!==end)invalid();
  return {nv,nt,pos,cover,faces,edges,roofs};
}
function terrain(T,pack,info,mesh){
  const {nv,nt,pos,cover,faces,edges}=mesh;
  // The pack omits skirts shared on both sides. Real exposed cuts retain
  // their shore skirts even when the neighbouring patch also has land.
  const rim=new Map();
  let n=0;
  for(let h=0;h<edges.length;h+=2){
    const a=edges[h],b=edges[h+1];
    edges[n++]=a;edges[n++]=b;
    if(!rim.has(a))rim.set(a,nv+2*rim.size);
    if(!rim.has(b))rim.set(b,nv+2*rim.size);
  }
  const size=nv+2*rim.size,xyz=new Float32Array(size*3),colors=new Uint8Array(size*4);
  const ids=size>65535?new Uint32Array(nt*3+n*3):new Uint16Array(nt*3+n*3);
  xyz.set(pos);colors.set(cover);ids.set(faces);
  for(const [src,dest] of rim)for(let v=dest;v<=dest+1;v++){
    xyz[v*3]=pos[src*3];xyz[v*3+1]=v===dest?pos[src*3+1]:-16;xyz[v*3+2]=pos[src*3+2];
    for(let k=0;k<4;k++)colors[v*4+k]=cover[src*4+k];
  }
  for(let a=0,k=nt*3;a<n;a+=2){
    const u=rim.get(edges[a]),v=rim.get(edges[a+1]);
    ids[k++]=u;ids[k++]=u+1;ids[k++]=v;
    ids[k++]=u+1;ids[k++]=v+1;ids[k++]=v;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('biome',new T.BufferAttribute(colors,4,true));
  g.setIndex(new T.BufferAttribute(ids,1));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
// cameraPosition is supplied at render time, after bridge/exterior selection.
// On a flat ocean, hide the lower section *beyond* the eye's horizon only.
// The ship, world projection and sea simulation are left untouched.
const projection=`
uniform vec2 coastEye;
vec3 coastProject(vec3 p){
  vec3 w=(modelMatrix*vec4(p,1.)).xyz;
  float x=w.x*cos(coastEye.x-w.z*(.5/6371000.))*coastEye.y;
  p.x+=(x-w.x)/modelMatrix[0].x;
  float range=length(vec2(x,w.z)-cameraPosition.xz);
  float horizon=sqrt(max(.0,cameraPosition.y)*12742000.);
  float beyond=max(0.,range-horizon);
  p.y-=beyond*beyond/12742000.;
  return p;
}`;

const slope=`
varying vec3 ecPoint,ecNormal;
varying vec4 ecCover;

uniform float ecDay,ecArea;
float eiHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float eiNoise(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(eiHash(i),eiHash(i+vec2(1,0)),t.x),mix(eiHash(i+vec2(0,1)),eiHash(i+vec2(1)),t.x),t.y)-.5;
}
float eiVein(float p,float thickness){
  float d=fwidth(p);
  float w=min(.34,.45*d+.015);
  float f=abs(fract(p+.5)-.5);
  return (1.-smoothstep(thickness-w,thickness+w,f))*(1.-smoothstep(.28,.76,d));
}
// Anisotropic joint sets and erosion. The metres remain fixed on the
// rock as the ship turns. Use cubic interpolation plus a triangular ridge
// instead of sampling a photograph on each cliff.
float eiShards(vec2 p){
  float h=eiNoise(p)+.44*eiNoise(p*2.32+.28)+.17*eiNoise(p*5.11+.82);
  return 1.-abs(1.65*h);
}
float eiTri(vec3 p,vec3 w){
  return dot(w,vec3(eiNoise(p.yz),eiNoise(p.zx+vec2(33.,17.)),eiNoise(p.xy)));
}
float eiBreak;
vec3 eiBump(vec3 point,vec3 n,float height){
  vec3 dx=dFdx(point),dy=dFdy(point);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  vec3 grad=sign(det)*(dFdx(height)*a+dFdy(height)*b);
  return normalize(max(1.e-7,abs(det))*n-grad);
}

vec3 ecAlbedo(){
  vec3 p=ecPoint;
  vec3 n=normalize(ecNormal+vec3(.0001,.0001,.0001));
  vec3 blend=pow(abs(n),vec3(3.));
  blend/=max(dot(blend,vec3(1.)),.01);
  vec2 x=p.xz;
  float h=p.y,px=length(fwidth(p));
  float close=1.-smoothstep(2.,18.,px);
  float fine=1.-smoothstep(.7,4.2,px);
  // Grazing views of low coastal plains can cover hundreds of metres
  // in a single scanline. Band-limit each octave to the local footprint.
  float plain=1.-smoothstep(.0007,.024,1.-clamp(n.y,0.,1.));
  float footprint=max(.04,px*(.71+plain*.97));
  float wide=1.-smoothstep(84.,290.,footprint);
  float medium=1.-smoothstep(24.,95.,footprint);
  float rock=1.-smoothstep(8.,36.,footprint);
  float foo=eiNoise(x*.00167)*wide;
  float wet=eiNoise(x*.0057+vec2(.0015,-.003)*h)*medium;
  float crag=eiTri(p*.027+vec3(wet,foo,wet),blend)*rock;
  float grit=eiTri(p*.115+vec3(crag,wet,foo),blend)*(1.-smoothstep(1.5,7.5,footprint));
  float joint=eiTri(p*.279+.36*vec3(grit,crag,wet),blend)*fine;
  float shadow=pow(max(.34,ecCover.x),2.41);
  float wall=smoothstep(.18,.78,1.-max(n.y,0.));
  float boulder=eiShards(.042*(x+vec2(.5*h,-.28*h))+.26*wet);
  vec2 shear=vec2(dot(x,vec2(.798,.603)),dot(x,vec2(-.603,.798)));
  float fold=eiNoise(.008*shear+.15*wet)*(1.-smoothstep(25.,104.,footprint));
  float layer=h+.081*shear.y-.098*shear.x+wet*4.6+crag*1.51+foo*26.+fold*9.5;
  float gash=eiNoise(vec2(.017*dot(x,vec2(.71,.704)),.005*h)+vec2(.26*wet,.11*foo));
  float flutes=eiShards(vec2(dot(x,vec2(.724,-.689))*.021,h*.008)+vec2(.31*crag,.18*wet));
  float strata=(eiVein(layer/6.9,.083)+.47*eiVein((layer+1.)/13.1,.114))*smoothstep(-.44,.36,.61*fold+crag+.31*wet+.11);
  gash*=1.-smoothstep(12.,46.,footprint);
  flutes=mix(.57,flutes,rock);
  boulder=mix(.55,boulder,rock);
  float shelf=1.-.22*strata+.42*crag+.31*grit*close;
  float trees=clamp(ecCover.y+.24*wet+.31*crag,0.,1.);
  float built=smoothstep(.04,.67,ecCover.z+.071*wet);
  float convex=clamp(ecCover.w+.055*crag-.013,0.,1.);
  float bare=clamp(1.-.89*trees-.76*built,0.,1.);
  float gully=smoothstep(.065,.405,.48-convex);
  float crest=smoothstep(.075,.394,convex-.51);
  float head=smoothstep(.18,.78,.46+wet+.55*foo);
  float canopy=smoothstep(.03,.81,.63*boulder+.4*grit*close+.27*joint*fine);
  float heightCut=smoothstep(2.3,12.,h+4.*grit);
  float wooded=clamp(trees+.11*head,0.,1.)*(1.-.86*wall)*heightCut;
  vec3 stone=mix(vec3(.158,.146,.132),vec3(.331,.311,.27),head);
  vec3 leaf=mix(vec3(.033,.075,.046),vec3(.104,.144,.061),clamp(head+.4*wet,0.,1.));
  vec3 floorColor=mix(vec3(.163,.188,.081),vec3(.273,.244,.15),head);
  vec3 town=mix(vec3(.223,.206,.188),vec3(.336,.338,.327),clamp(.56+wet,0.,1.));
  // Light sediment flats at Yanbu contrast with darker volcanic rock
  // and rusty sun-exposed ridges along the southern rift coast.
  float sand=1.-smoothstep(2.2,22.,h+6.*foo+2.1*crag);
  float ridges=smoothstep(.009,.195,1.-n.y);
  float scree=mix(.58,eiShards(.013*x+.1*wet+vec2(.002*h,-.006*h)),1.-smoothstep(12.,48.,footprint));
  float cinder=clamp(.42+.63*wet+.47*foo+.23*scree-.1*strata,0.,1.);
  float black=clamp(.74-.58*sand+.26*foo+.31*wet+.34*ridges,0.,1.);
  if(ecArea<.5){
    floorColor=mix(vec3(.391,.225,.129),vec3(.625,.45,.291),head);
    stone=mix(vec3(.238,.132,.094),vec3(.488,.301,.167),cinder);
    town=vec3(.56,.506,.414);
    black*=.31;
  }else{
    floorColor=mix(vec3(.263,.144,.087),vec3(.489,.326,.213),head);
    stone=mix(vec3(.061,.051,.047),vec3(.215,.113,.071),cinder);
    vec3 lava=mix(vec3(.041,.041,.043),vec3(.139,.093,.068),clamp(.5+.49*foo+crag,0.,1.));
    float basalt=clamp(.42+.76*foo+.34*wet+.63*gash+.27*flutes-.11*scree,0.,1.);
    floorColor=mix(floorColor,stone,black*.86);
    floorColor=mix(floorColor,lava,basalt*(.21+.54*black));
    floorColor+=vec3(.067,.025,.011)*crest*(.42+.63*cinder);
  }
  vec3 dune=mix(vec3(.462,.322,.202),vec3(.738,.609,.424),clamp(.5+wet+.39*foo,0.,1.));
  if(ecArea<.5){
    // Broad desert colour remains stable as the ship turns. Avoid bands
    // of undersampled high-frequency grain on the nearly level apron.
    float washField=eiNoise(vec2(.00067*dot(x,vec2(.78,.63)),.0008*dot(x,vec2(-.63,.78))));
    washField*=1.-smoothstep(192.,665.,footprint);
    vec3 apron=mix(vec3(.49,.368,.254),vec3(.635,.51,.377),clamp(.46+washField+.37*foo,0.,1.));
    dune=mix(dune,apron,.87*plain);
    floorColor=mix(floorColor,apron,.38*plain);
  }
  floorColor=mix(floorColor,dune,sand*(1.-ridges));
  float wash=smoothstep(.07,.6,1.-shadow)*smoothstep(0.,.62,.33+.59*scree);
  floorColor=mix(floorColor,dune,clamp(.19*wash+.33*gully*(1.-ridges),0.,1.));
  float rib=clamp(.5+.51*(flutes-.5)+.82*gash+.36*crag+.35*wet,0.,1.);
  stone*=.78+.36*rib+.14*crest;
  floorColor*=.872+.218*rib+.084*crest;
  shadow*=1.-gully*.136;
  wooded=clamp(ecCover.y+.066*crag,0.,.93)*(1.-.82*ridges);
  leaf*=.84+.39*canopy+.27*grit*close;
  vec3 soil=mix(floorColor,stone,(.16+.42*black)*bare*(1.-.89*sand));
  soil=mix(soil,town,built*(1.-.91*wall));
  vec3 result=mix(soil,leaf,wooded);
  result=mix(result,stone*shelf,clamp(wall+.19*ridges,0.,1.));
  float salt=1.-smoothstep(.15,2.25,h+.74*grit);
  // Colour variation on exposed volcanic ridges and rough scree.
  float scar=smoothstep(.02,.17,1.-n.y)*(.48+.34*wet+.25*crag);
  float crack=eiVein(.047*dot(x,vec2(.837,-.548))+.37*wet+.45*crag+.012*h,.043)
       *smoothstep(-.18,.17,grit+.22*fold);
  float debris=eiShards(x*.087+vec2(.033*h,.026*h)+.48*grit);
  vec2 exposed=vec2(.031*(shear.x+.52*shear.y),.05*(h-.33*shear.y-.17*shear.x));
  float ribbon=eiNoise(exposed+vec2(crag,wet)*.27)*rock;
  float chip=eiNoise(exposed*2.84+vec2(ribbon,.41*crag))*(1.-smoothstep(1.8,8.,footprint));
  float channels=smoothstep(.12,.43,.57*crag+.69*ribbon+.55*chip-.24*grit);
  float cavities=smoothstep(.05,.44,.52*ribbon-.67*chip+.79*grit);
  float scarp=smoothstep(.004,.097,1.-n.y);
  float rubble=(.23*ribbon-.21*channels-.15*cavities+.25*chip+.21*grit);
  // Cross-bedding and fragments follow the face instead of flat
  // horizontal contours at high magnification.
  vec3 split=vec3(shear.x+.16*h,.81*h+.24*shear.y-.12*shear.x,shear.y-.27*h);
  float ash=eiTri(split*.326+vec3(.74*chip,.38*crag,.46*ribbon),blend);
  float shard=eiNoise(.51*vec2(.64*shear.x-.77*shear.y+.11*h,
                              .58*h+.47*shear.x+.59*shear.y)+.21*grit);
  float channelsFine=smoothstep(.071,.436,ash+.48*chip-.58*grit);
  float detritus=.36*ash+.34*shard-.177*channelsFine;
  float bedrock=clamp(.76*scarp+.41*wall,0.,1.);
  float pixel=min(length(dFdx(p)),length(dFdy(p)));
  float focus=1.-smoothstep(.39,1.52,pixel);
  float chipAA=(1.-smoothstep(1.1,6.3,footprint))*focus;
  result*=1.+scarp*rubble+bedrock*detritus*chipAA;
  float rough=clamp(ridges+.44*wall-.23*sand,0.,1.);
  result+=vec3(.013,.006,.003)*(rough*.53+.35*scarp)*rock*(.43+.37*crag+.36*chip);
  result*=1.+rough*(.37*grit*close+.18*(debris-.53)*fine)
            -scar*(.26*crack+.15*strata);
  float notch=eiVein((h-.91+grit*.71)/2.93,.14)*(1.-smoothstep(1.1,4.2,h));
  float scaleFade=1.-smoothstep(30.,89.,px);
  float lumen=1.02+.179*foo+.181*wet+.206*crag*scaleFade+close*(.27*grit+.16*(canopy-.53))+.21*joint*fine;
  lumen+=ridges*(.108*flutes+.19*gash-.068);
  eiBreak=wet*5.3+crag*2.65*scaleFade+grit*.86*close+joint*.37*fine+
       (gash*2.84+flutes*1.4)*ridges+
       (canopy-.5)*wooded*2.26*close+(boulder*.43-strata*.38)*wall;
  eiBreak+=ridges*((debris-.5)*.45*fine-.35*crack+grit*.48*close);
  eiBreak+=scarp*(1.31*ribbon+.63*chip+.87*rubble);
  eiBreak+=bedrock*detritus*chipAA*.17;
  eiBreak*=1.-.94*plain;
  lumen=mix(lumen,1.+.095*foo+.044*wet,.86*plain);
  return result*max(.36,lumen)*shadow*(1.-.34*salt+.24*notch)*mix(.07,1.,smoothstep(.015,.61,ecDay));
}`;
function landMaterial(T,eye,day,region){
  const mat=new T.MeshLambertMaterial({side:T.FrontSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.coastEye=eye;
    shader.uniforms.ecDay=day;
    shader.uniforms.ecArea={value:region};
    shader.vertexShader=projection+`
      attribute vec4 biome;

      varying vec4 ecCover;
      varying vec3 ecPoint,ecNormal;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=coastProject(position);
      ecPoint=position;ecNormal=normal;ecCover=biome;
    `);
    // Compress only the far depth values of solid relief. The projected
    // horizontal, vertical, atmospheric and physical distances stay intact.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      float farPlane=projectionMatrix[3][2]/min(-1.e-10,1.+projectionMatrix[2][2]);
      float zReal=-mvPosition.z;
      float zKnee=farPlane*.707;
      if(zReal>zKnee && farPlane<64000.){
        float zReserve=farPlane*.986-zKnee;
        float zGap=zReal-zKnee;
        float bend=1./zReserve-1./(68000.-zKnee);
        float zBuffer=zKnee+zGap/(1.+zGap*bend);
        gl_Position.z=gl_Position.w*(projectionMatrix[3][2]/zBuffer-projectionMatrix[2][2]);
      }
    `);
    shader.fragmentShader=slope+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=ecAlbedo();
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 face=cross(dFdx(vViewPosition),dFdy(vViewPosition));
      vec3 surface=face*inversesqrt(max(dot(face,face),1.e-20));
      normal=normalize(mix(normal,surface,.43));
      normal=eiBump(-vViewPosition,normal,eiBreak);
    `);
  };
  mat.customProgramCacheKey=()=>'red-sea-slope-range';
  return mat;
}

export function redSea(T,scene,{readPack}){
  const eye={value:new T.Vector2()},sun={value:1};
  const materials=regions.map((_,n)=>landMaterial(T,eye,sun,n));
  const group=new T.Group(),occupied=new Set(),residents=new Map();
  occupied.tiles=residents;
  group.name='Red Sea – land relief only';group.visible=false;
  scene.add(group);
  const roots=regions.map(r=>{
    const g=new T.Group();g.name=r.name;group.add(g);return g;
  });
  let closed=false,requested=false,pack=null;
  const clear=chunk=>{
    chunk.mesh.removeFromParent();
    for(const obj of chunk.mesh.children)obj.geometry.dispose();
    occupied.delete(chunk.info.id);
    residents.delete(chunk.info.id);
  };
  function fail(e){
    if(closed)return;
    for(const chunk of residents.values())clear(chunk);
    group.visible=false;pack=null;live.delete(occupied);
    console.warn('Red Sea relief unavailable, keeping the base coast',e);
  }
  const install=info=>{
    const data=unpackRedSea(pack,info),mesh=new T.Group();
    mesh.name=info.r.name+' '+info.i+'/'+info.j;
    const land=new T.Mesh(terrain(T,pack,info,data),materials[info.region]);
    land.name='land';
    land.boundingSphere=land.geometry.boundingSphere.clone();
    mesh.add(land);
    const entry={info,mesh};
    roots[info.region].add(mesh);
    residents.set(info.id,entry);
    return entry;
  };
  function setCull(entry,s){
    // Only the bounding volume used for culling is remapped. Move it along
    // the same viewing ray and scale its radius to retain angular coverage.
    // Include a margin for bridge, outside-camera and reflection offsets.
    const {info,mesh}=entry,land=mesh.children[0],r=info.r;
    const bounds=land.geometry.boundingSphere,cap=land.boundingSphere;
    const x=(s.lon-r.lon)*M*r.cos,z=(r.lat-s.lat)*M;
    const dx=bounds.center.x-x,dz=bounds.center.z-z;
    const k=Math.min(1,29500/Math.max(1,Math.hypot(dx,dz)));
    cap.center.set(x+dx*k,bounds.center.y*k,z+dz*k);
    cap.radius=bounds.radius*k+1850*(1-k)+110;
  }
  return {
    draw(s,day,detail,time,w){
      if(closed)return;
      const route=s.region==='me'&&s.id==='me-yanbu';
      group.visible=route&&!!pack;
      if(!route){occupied.clear();return;}
      if(!requested&&s.lon>=37&&s.lon<45.2&&s.lat>11&&s.lat<25){
        requested=true;
        openPack(readPack).then(data=>{
          if(closed)return;
          pack=data;live.add(occupied);
        }).catch(fail);
      }
      if(!pack)return;
      const phi=s.lat*RAD,cos=Math.cos(phi);
      eye.value.set(phi,1/cos);sun.value=day;
      for(let k=0;k<roots.length;k++){
        const g=roots[k],r=regions[k];
        g.scale.x=cos/r.cos;
        g.position.set((r.lon-s.lon)*M*cos,0,(s.lat-r.lat)*M);
      }
      const density=scene.fog?.density||.000034;
      const reach=Math.min(69000,Math.max(41000,2.35/density));
      const queue=[];
      occupied.clear();
      for(const info of pack.lookup.values()){
        const u=Math.max(0,Math.abs((info.i+.5)/5-s.lon)-.1)*M*cos;
        const v=Math.max(0,Math.abs((info.j-.5)/12-s.lat)-1/24)*M;
        const range=Math.hypot(u,v);
        const chunk=residents.get(info.id);
        if(range>reach+4000){
          if(chunk)clear(chunk);
          continue;
        }
        if(chunk){
          setCull(chunk,s);
          occupied.add(info.id);
        }else queue.push({info,range});
      }
      queue.sort((a,b)=>a.range-b.range);
      const start=performance.now();
      try{
        for(const {info,range} of queue){
          setCull(install(info),s);
          occupied.add(info.id);
          // Lazy geometry: a cold transition never needs to decode the
          // entire corridor before the game can render again.
          // Warm up the entire bridge frontage together so a port model
          // reading the departure tile does not see an incomplete quay.
          if(performance.now()-start>3.8&&(info.region!==0||range>7600))break;
        }
      }catch(e){fail(e);}
    },
    dispose(){
      if(closed)return;
      closed=true;
      live.delete(occupied);occupied.clear();
      for(const chunk of residents.values())clear(chunk);
      scene.remove(group);
      for(const m of materials)m.dispose();
      pack=null;
    }
  };
}
