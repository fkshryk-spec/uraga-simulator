// Render-only relief for the strait. Coordinates are in a ship-centred ENU
// tangent plane (+X east, +Z south), matching north-voyage.offset.
// © OpenStreetMap contributors, ODbL. Terrain Tiles / USGS. See CREDITS.md.
const M=111195,R=Math.PI/180,C=Math.cos(26*R),dx=M*C/5,dy=M/12;
let payload=null;
const live=new Set();
const tile=(i,j)=>i*1024+j;
export function musandamTile(west,north){
  return !!(live.size&&payload?.keys.has(tile(Math.round(west*5),Math.round(north*12))));
}
export function loadMusandam(raw){
  const u=raw instanceof Uint8Array?raw:new Uint8Array(raw);
  const data=new DataView(u.buffer,u.byteOffset,u.byteLength);
  let p=0;
  const short=()=>{const v=data.getUint16(p,true);p+=2;return v;};
  const word=()=>{const v=data.getUint32(p,true);p+=4;return v;};
  const bad=()=>{throw Error('Invalid Musandam relief pack');};
  const magic=word();
  if(magic!==0x3144534d&&magic!==0x3244534d)bad();
  const count=word(),chunks=[],keys=new Set();
  if(!count||count>128)bad();
  const read=(n,max)=>{
    let current=0;
    const a=new Uint32Array(n);
    for(let i=0;i<n;i++){
      let bits=0,shift=0,b;
      do{
        if(shift>28||p>=u.length)bad();
        b=u[p++];bits|=(b&127)<<shift;shift+=7;
      }while(b&128);
      current+=(bits>>>1)^-(bits&1);
      if(current<0||current>=max)bad();
      a[i]=current;
    }
    return a;
  };
  for(let k=0;k<count;k++){
    const i=short(),j=short(),nv=word(),nt=word(),nr=word();
    if(i<265||i>285||j<294||j>327||nv<3||nv>150000||nt>nv*3||nr>nv*3||keys.has(tile(i,j)))bad();
    const pos=new Float32Array(nv*3),baseX=(i-280)*dx,baseZ=(312-j)*dy;
    // Columnar signed differences, with modulo wrap at each u16 increment.
    const channel=(c,a,r)=>{
      let val=0;
      for(let n=c;n<nv*3;n+=3){val=(val+short())&65535;pos[n]=a+r*val;}
    };
    channel(0,baseX,dx/65535);
    channel(2,baseZ+dy,-dy/65535);
    channel(1,0,.1);
    const ao=u.slice(p,p+nv);p+=nv;
    const faces=read(nt*3,nv),edges=read(nr*2,nv);
    chunks.push({i,j,nv,nt,nr,pos,ao,faces,edges});
    keys.add(tile(i,j));
  }
  const blocks=new Map();
  if(magic===0x3244534d){
    const n=word();
    if(n>16000||p+n*20!==u.length)bad();
    for(let j=0;j<n;j++){
      const east=(word()|0)*.1,north=(word()|0)*.1;
      const w=short()*.1,d=short()*.1,base=(short()<<16>>16)*.1,top=short()*.1;
      const angle=short()*.0001,kind=u[p++],style=u[p++];
      if(w<.2||d<.2||w>1200||d>1200||top<=base||kind>6||Math.abs(north)>166000||east < -300050||east>120050)bad();
      const id=tile(Math.floor(east/20000)+280,Math.ceil(north*12/M)+312);
      if(!blocks.has(id))blocks.set(id,[]);
      blocks.get(id).push({x:east*M*C/100000,z:-north,w,d,base,top,angle,kind,style});
    }
  }
  if(p!==u.length)bad();
  if(!live.size)payload={chunks,keys,blocks};
}
function terrain(T,patch){
  const {i,j,nv,nt,pos,ao,faces,edges:all}=patch;
  // A shared cut has identical edge vertices and height on both sides.
  // Leave out its deep skirt: only the exposed coastline needs a submerged
  // return, and an internal wall can win depth ties in a telephoto shot.
  const x0=Math.fround((i-280)*dx),x1=Math.fround((i-279)*dx);
  const z0=Math.fround((312-j)*dy),z1=Math.fround((313-j)*dy);
  const kept=new Uint32Array(all.length),keys=payload.keys;
  let length=0;
  for(let n=0;n<all.length;n+=2){
    const a=all[n],b=all[n+1],x=pos[a*3],z=pos[a*3+2];
    if(x===pos[b*3]&&((x===x0&&keys.has(tile(i-1,j)))||(x===x1&&keys.has(tile(i+1,j)))))continue;
    if(z===pos[b*3+2]&&((z===z0&&keys.has(tile(i,j+1)))||(z===z1&&keys.has(tile(i,j-1)))))continue;
    kept[length++]=a;kept[length++]=b;
  }
  const nr=length/2,edges=kept.subarray(0,length);
  // Top and lip have separate normals. Lower loops are hidden below waves.
  const rim=new Map();
  for(const index of edges)if(!rim.has(index))rim.set(index,nv+2*rim.size);
  const n=nv+rim.size*2;
  const xyz=new Float32Array(3*n),shade=new Uint8Array(n);
  const index=n<=65535?new Uint16Array(3*nt+6*nr):new Uint32Array(3*nt+6*nr);
  xyz.set(pos);shade.set(ao);index.set(faces);
  for(const [src,dst] of rim){
    for(let v=dst;v<=dst+1;v++){
      xyz[3*v]=pos[3*src];xyz[3*v+1]=v===dst?pos[3*src+1]:-24;xyz[3*v+2]=pos[3*src+2];
      shade[v]=ao[src];
    }
  }
  for(let a=0,k=nt*3;a<edges.length;a+=2){
    const i=rim.get(edges[a]),j=rim.get(edges[a+1]);
    index[k++]=i;index[k++]=i+1;index[k++]=j;
    index[k++]=i+1;index[k++]=j+1;index[k++]=j;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('rockSky',new T.BufferAttribute(shade,1,true));
  g.setIndex(new T.BufferAttribute(index,1));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
const cliffGLSL=`
varying vec3 msRock,msNormal;
varying float msSky;
uniform float msDay;
float msHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float msNoise(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(msHash(i),msHash(i+vec2(1,0)),t.x),mix(msHash(i+vec2(0,1)),msHash(i+vec2(1)),t.x),t.y)-.5;
}
float msVein(float p,float thickness){
  float d=fwidth(p);
  float w=min(.34,.45*d+.015);
  float f=abs(fract(p+.5)-.5);
  return (1.-smoothstep(thickness-w,thickness+w,f))*(1.-smoothstep(.28,.76,d));
}
// Anisotropic joint sets and erosion. The metres remain fixed on the
// rock as the ship turns. Use cubic interpolation plus a triangular ridge
// instead of sampling a photograph on each cliff.
float msShards(vec2 p){
  float h=msNoise(p)+.44*msNoise(p*2.32+.28)+.17*msNoise(p*5.11+.82);
  return 1.-abs(1.65*h);
}
float msTri(vec3 p,vec3 w){
  return dot(w,vec3(msNoise(p.yz),msNoise(p.zx+vec2(33.,17.)),msNoise(p.xy)));
}
float msBreak;
vec3 msBump(vec3 point,vec3 n,float height){
  vec3 dx=dFdx(point),dy=dFdy(point);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  vec3 grad=sign(det)*(dFdx(height)*a+dFdy(height)*b);
  return normalize(max(1.e-7,abs(det))*n-grad);
}
vec3 msFace(){
  // Derivative filtering keeps thin seams from flickering in telephoto.
  vec3 r=msRock;
  vec2 p=r.xz;
  float h=r.y;
  vec3 n=normalize(msNormal);
  float cliff=1.-smoothstep(.32,.88,abs(n.y));
  float iran=1.-smoothstep(-76400.,-64500.,p.y);
  float east=smoothstep(15500.,59000.,p.y);
  float north=1.-smoothstep(2700.,6600.,length(p-vec2(52000.,-55350.)));
  vec2 f=vec2(.83*p.x+.55*p.y,.83*p.y-.55*p.x);
  float wide=msNoise(f*.00073);
  float terrace=msNoise(f*.0045+vec2(h*.006,0));
  float talus=msNoise(p*.012+vec2(.0045,-.006)*h);
  float pitch=.09*sin(f.x*.0008+f.y*.00015);
  // Strata are anchored to the bedrock, including the steep upper slabs.
  float bed=h*.9-.165*p.x+.18*p.y+71.*wide+8.*terrace+2.25*talus+32.*sin(f.x*.0024+pitch);
  vec2 face=vec2(dot(p,vec2(.79,-.62)),h)+.18*vec2(p.y,p.x);
  float px=max(.01,min(length(dFdx(r)),length(dFdy(r))));
  vec3 weight=n*n+.025;
  weight/=dot(weight,vec3(1.));
  vec3 cut=vec3(p.x+.19*h,h*.87+.22*p.x-.09*p.y,p.y-.23*h);
  float strata=msNoise(vec2(.0026*f.y,bed*.029));
  float sheets=msVein(bed/26.,.07)+.44*msVein((bed+2.)/8.4,.095);
  float dust=msNoise(face*.043);
  float spall=msNoise(face*.139);
  float fine=msTri(cut*.73,weight);
  float relief=wide*.17+terrace*.31+talus*.27+(dust*.35+spall*.28)*(1.-smoothstep(8.,52.,px))+fine*.24*(1.-smoothstep(.5,2.9,px));
  vec2 q=vec2(dot(p,vec2(.71,.68)),dot(p,vec2(-.73,.69)));
  vec2 crack=vec2(q.x+.21*h,q.y-.13*h);
  float coarse=msNoise(q*.007+vec2(.001,-.0008)*h);
  float joint=.54*msNoise(crack*.039+vec2(terrace,dust)*.2)+.72*msTri(cut*.054,weight);
  float flute=msTri(cut*.143+.4*vec3(joint,coarse,spall),weight);
  float rake=msTri(cut*.316+vec3(joint,flute,coarse),weight);
  float a=1.-smoothstep(1.,6.,px),b=1.-smoothstep(5.,25.,px);
  float f1=smoothstep(.048,.36,-joint+.7*flute+.4*rake);
  float f2=smoothstep(.04,.30,-flute-.24*rake+.32*fine);
  float ravine=smoothstep(.16,.49,flute+.19*terrace);
  float jag=msShards(.088*vec2(q.x+.35*h,q.y-.3*h)+.28*terrace);
  float deepCut=smoothstep(.15,.38,joint-.16*flute);
  float bevel=mix(.71,1.,cliff);
  float dark=bevel*(.32*f1*b+.28*f2*a+.19*deepCut*b+.16*ravine*a);
  float rubble=.28*spall+.39*flute+.23*rake+.21*fine;
  float pits=.08*msVein(bed/2.8,.061);
  float drifts=msNoise(p*.002+vec2(h*.0008,h*.0012));
  msBreak=bevel*((1.4*coarse+drifts)*26.+(5.1*joint+.98*talus-.67*f1)*b+
      (2.1*flute+1.52*rake+.68*dust-.35*f2+.68*fine-1.8*jag)*a);
  msBreak+=1.5*strata-.47*sheets-.32*pits;
  msBreak*=.95+.22*north;
  vec3 limestone=mix(vec3(.31,.241,.187),vec3(.55,.432,.304),clamp(.55+wide+.51*strata+.14*talus,0.,1.));
  vec3 loam=mix(vec3(.51,.374,.254),vec3(.33,.262,.205),smoothstep(36.,320.,h+90.*wide));
  vec3 main=mix(loam,limestone,clamp(.19+.76*cliff+.35*talus,0.,1.));
  main=mix(main,vec3(.134,.106,.098),.76*east*smoothstep(14.,205.,h));
  main=mix(main,mix(vec3(.46,.269,.149),vec3(.65,.50,.333),.53+.7*wide),.79*iran);
  // Softer sand / salt margins on the low islands west of the strait.
  float gulfWest=1.-smoothstep(-77000.,-41000.,p.x);
  float dune=gulfWest*(1.-smoothstep(4.,23.,h))*(1.-.86*cliff);
  main=mix(main,mix(vec3(.52,.397,.282),vec3(.81,.702,.56),clamp(.68+wide+.33*talus,0.,1.)),.83*dune);
  float fracture=1.+relief+(.26*strata-.17*sheets-.09*ravine)*(cliff*.59+.41);
  main=mix(main,vec3(.242,.181,.152),.14+.19*cliff*deepCut);
  fracture+=.38*coarse-.44*dark+.55*rubble*a+.13*drifts;
  main*=clamp(fracture,.29,1.56)*pow(msSky,2.05)*max(.27,1.-dark-.85*pits);
  main*=mix(1.,.77+.29*msSky,north);
  // Jointed cap rock. Suppress narrow bedding as its footprint drops below a pixel.
  float dip=h+.055*p.x-.037*p.y+1.28*talus+.45*dust;
  float ledge=msVein(dip/5.3,.10)+.57*msVein((dip+1.3)/9.1,.13);
  main*=mix(vec3(1.),vec3(1.14,1.08,.936)*(1.06-.2*ledge+.15*talus),
            north*cliff*(1.-smoothstep(.7,3.,px)));
  float immersed=1.-smoothstep(.2,2.55,h+.63*flute);
  float notch=1.-smoothstep(.16,.65+px*.45,abs(h-2.62+flute*.45));
  main*=1.-.40*immersed+.15*notch*(1.-smoothstep(2.,7.,px));
  return main*(.67+.33*msDay);
}
`;
function bedrock(T,eye,day){
  const material=new T.MeshLambertMaterial({side:T.FrontSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.msEye=eye;shader.uniforms.msDay=day;
    shader.vertexShader=`
      attribute float rockSky;
      varying vec3 msRock,msNormal;
      varying float msSky;
      uniform vec4 msEye;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      msRock=position;msSky=rockSky;msNormal=normal;
      float midLat=msEye.z-(position.z-msEye.y)*7.848056e-8;
      transformed.x+=(position.x-msEye.x)*(cos(midLat)*msEye.w-1.);
    `);
    shader.fragmentShader=cliffGLSL+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=msFace();
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 hard=cross(dFdx(vViewPosition),dFdy(vViewPosition));
      vec3 surface=hard*inversesqrt(max(dot(hard,hard),1.e-20));
      normal=normalize(mix(normal,surface,.54));
      normal=msBump(-vViewPosition,normal,msBreak);
    `);
  };
  material.customProgramCacheKey=()=>'musandam-bedrock-v1';
  return material;
}
function settlementMaterial(T,eye,day){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.msEye=eye;shader.uniforms.msDay=day;
    shader.vertexShader=`
      attribute vec2 wallUV;
      varying vec2 msWall;
      uniform vec4 msEye;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      msWall=wallUV;
      float midLat=msEye.z-(position.z-msEye.y)*7.848056e-8;
      transformed.x+=(position.x-msEye.x)*(cos(midLat)*msEye.w-1.);
    `);
    shader.fragmentShader=`
      varying vec2 msWall;
      uniform float msDay;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 wt=abs(fract(msWall)-.5);
      vec2 f=fwidth(msWall);
      vec2 win=1.-smoothstep(vec2(.155,.197)-min(.15*f,vec2(.11)),vec2(.205,.242)+min(.25*f,vec2(.12)),wt);
      float facade=step(.0,msWall.y);
      float windows=mix(win.x*win.y,.18,smoothstep(.12,.75,max(f.x,f.y)));
      diffuseColor.rgb*=1.-facade*(.68*windows+.12);
      diffuseColor.rgb*=.45+.55*msDay;
    `);
  };
  material.customProgramCacheKey=()=>'musandam-coast-towns-v1';
  return material;
}
function settlement(T,blocks){
  const xyz=[],colors=[],uv=[],faces=[];
  function quad(a,b,c,d,tint,wall=false){
    const i=xyz.length/3,v0=wall?.72:1;
    for(const p of [a,b,c,d])xyz.push(...p);
    for(const s of [v0,v0,1,1])colors.push(tint[0]*s,tint[1]*s,tint[2]*s);
    if(wall){
      const u=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/3.1));
      const v=Math.max(1,Math.round((d[1]-a[1])/3.4));
      uv.push(0,0,u,0,u,v,0,v);
    }else uv.push(0,-1,0,-1,0,-1,0,-1);
    faces.push(i,i+1,i+2,i+2,i+3,i);
  }
  const plaster=[[.82,.73,.63],[.80,.775,.72],[.66,.534,.361],[.75,.641,.49],[.88,.82,.73],[.588,.59,.55]];
  const stone=[.74,.677,.58],grey=[.33,.34,.34],white=[.86,.80,.70],sand=[.61,.49,.36];
  for(const {x,z,w,d,base,top,angle,kind,style} of blocks){
    const a=Math.cos(angle),b=Math.sin(angle);
    const pt=(u,v,y)=>[x+u*a-v*b,y,z-u*b-v*a];
    const tint=plaster[style%plaster.length];
    function box(u,v,bottom,roof,W,D,paint,wall=true){
      const f=(i,y)=>pt(u+(i===0||i===3?-.5:.5)*W,v+(i<2?-.5:.5)*D,y);
      const topFace=[0,1,2,3].map(i=>f(i,roof));
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(f(i,bottom),f(j,bottom),topFace[j],topFace[i],paint,wall);
      }
      quad(...topFace,paint);
    }
    function cylinder(u,v,low,high,r1,r2,paint,n=9){
      const arc=(j,r,y)=>pt(u+Math.cos(2*Math.PI*j/n)*r,v+Math.sin(2*Math.PI*j/n)*r,y);
      for(let j=0;j<n;j++)quad(arc(j,r1,low),arc(j+1,r1,low),arc(j+1,r2,high),arc(j,r2,high),paint);
    }
    function dome(u,v,y,r,paint,count=10){
      cylinder(u,v,y-.1,y+r*.38,r,r*.92,paint,count);
      cylinder(u,v,y+r*.38,y+r*.72,r*.92,r*.615,paint,count);
      cylinder(u,v,y+r*.72,y+r*.91,r*.615,.01,paint,count);
    }
    if(kind===4){
      // Approximate silhouette on the mapped 215 m by 97 m footprint.
      // Six minarets, a large west prayer hall and an eastern courtyard.
      const y=top-100;
      box(0,0,base,y+5,w,d,stone,false);
      box(-w*.236,0,y+4,y+18,w*.52,d*.95,white);
      box(-w*.242,0,y+17,y+28,w*.29,d*.63,stone,false);
      box(.23*w,.445*d,y+4,y+12,w*.51,d*.108,white);
      box(.23*w,-.445*d,y+4,y+12,w*.51,d*.108,white);
      box(.445*w,0,y+4,y+12,.095*w,d*.88,white);
      dome(-w*.242,0,y+28,21.4,grey,18);
      for(let i=-1;i<=1;i++)for(const sign of [-1,1]){
        dome((-w*.242)+i*26,sign*32,y+17,11,grey);
        const u=(i*.442)*w,v=sign*d*.442,H=y+(i===1?84:100);
        cylinder(u,v,y+4,H-22,3.3,2.06,white,8);
        for(const dz of [22,31,40])cylinder(u,v,H-dz-1,H-dz,3.7,3.6,stone,8);
        cylinder(u,v,H-22,H-16,2.1,2.1,white,8);
        cylinder(u,v,H-16,H,2.26,.07,grey,8);
      }
      for(let j=0;j<7;j++){
        const step=(j+.5)/7;
        dome(.45*w,(step-.5)*d*.81,y+12,4.5,grey,6);
        for(const s of [-1,1])dome(w*(.028+step*.36),s*d*.45,y+12,4.4,grey,6);
      }
      continue;
    }
    if(kind===5){
      box(0,0,base,top,w,d,style%2?[.25,.225,.197]:[.37,.347,.30],false);
    }else if(kind===6){
      // Small groups of adjoining low roofs, no isolated tower here.
      box(-.123*w,0,base,top,w*.754,d,tint);
      box(w*.37,-.067*d,base,top*(style%2?.94:1.041),w*.246,d*.82,plaster[(style+3)%6]);
    }else{
      const main=kind===3&&style%3===0?[.44,.532,.595]:tint;
      box(0,0,base,top,w,d,main);
      if(kind===1||kind===2||kind===3){
        const h=kind===3?3.4:kind===2?1.85:1.3;
        box(w*.16,d*.1,top-.15,top+h,w*.39,d*.48,style%2?stone:white,false);
        if(kind===3){
          box(0,0,top-1.7,top+.18,w+1.45,d+1.45,sand,false);
          box(0,0,base+3.8,base+5,w+.8,d+.8,stone,false);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('wallUV',new T.Float32BufferAttribute(uv,2));
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
export function musandam(T,scene){
  if(!payload)return {draw(){},dispose(){}};
  const group=new T.Group(),eye={value:new T.Vector4()},daylight={value:1};
  const stone=bedrock(T,eye,daylight);
  group.name='Gulf islands and Musandam – render only';group.visible=false;
  for(const chunk of payload.chunks){
    const m=new T.Mesh(terrain(T,chunk),stone);
    m.name='coast '+chunk.i+'/'+chunk.j;
    group.add(m);
  }
  const walls=settlementMaterial(T,eye,daylight);
  for(const [id,blocks] of payload.blocks){
    const m=new T.Mesh(settlement(T,blocks),walls);
    m.name='coastal buildings '+id;
    group.add(m);
  }
  scene.add(group);
  live.add(group);
  let closed=false;
  return {
    draw(s,day,detail,time){
      if(closed)return;
      group.visible=s.region==='me'&&s.lon>52.46&&s.lon<57.70&&s.lat>24.24&&s.lat<27.62;
      if(!group.visible)return;
      const phi=s.lat*R,c=Math.cos(phi),east=(s.lon-56)*M*C,south=(26-s.lat)*M;
      group.scale.x=c/C;
      group.position.set(-east*c/C,0,-south);
      eye.value.set(east,south,phi,1/c);
      daylight.value=day;
      const surface=group.children;
      // Cull only beyond the simulator's far limit including a camera margin.
      for(let i=0;i<surface.length;i++){
        const m=surface[i],b=m.geometry.boundingSphere;
        const x=(b.center.x-east)*c/C,z=b.center.z-south;
        m.visible=x*x+z*z<(43400+b.radius)**2;
      }
    },
    dispose(){
      if(closed)return;
      closed=true;
      live.delete(group);scene.remove(group);
      for(const m of group.children)m.geometry.dispose();
      stone.dispose();walls.dispose();
    }
  };
}
