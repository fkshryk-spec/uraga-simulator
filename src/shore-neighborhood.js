import {patinaGLSL} from './coast-finish.js';
import {portForm} from './pier-parts.js';
import lines from '../data/izu-roads.json' with {type:'json'};

// Break up silhouettes without a separate draw or a screen-space pattern.
// Coordinates are local to the Izu tiles, so small leaves survive GPU precision.
function islandFinish(material,trees,origin){
  material.customProgramCacheKey=()=>trees?'grove-izu':'cut-izu';
  material.onBeforeCompile=s=>{
    const decl='varying vec3 hillCoord;\n';
    if(!trees)s.uniforms.cutOrigin={value:[origin.x+40960,origin.z-1310720]};
    s.vertexShader=decl+s.vertexShader.replace('#include <project_vertex>',`
      vec4 localHill=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        localHill=instanceMatrix*localHill;
      #endif
      hillCoord=localHill.xyz-vec3(-40960.,0.,1310720.);
      #include <project_vertex>
    `);
    s.fragmentShader=decl+(trees?'':'uniform vec2 cutOrigin;\n')+patinaGLSL+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 h=hillCoord;
      vec2 pH=vec2(h.x*.705-h.z*.709,h.y);
      float footprint=max(length(dFdx(pH)),length(dFdy(pH)));
      float sharp=1.-smoothstep(.24,1.55,footprint);
      ${trees?`
        vec2 leafP=mat2(.76,.65,-.65,.76)*h.xz+vec2(.39,-.66)*h.y;
        float spray=.6*bankField(leafP*.72)+.65*bankField(vec2(h.z*.48+h.x*.5,h.y)*.81);
        float bud=bankField(leafP*2.1+spray+h.y*.95);
        float lightH=clamp(1.+.93*spray+.81*sharp*bud,.37,1.63);
        diffuseColor.rgb*=lightH*vec3(.96,1.,1.17);
      `:`
        // Only the cut is grey with a slight blue cast. Leave the rail
        // and ochre kerbs alone.
        if(diffuseColor.b>diffuseColor.r){
          float pits=bankField(pH*1.54);
          float drops=bankField(pH*vec2(.65,.068)+pits*.07);
          float stainH=bankField(pH*vec2(.119,.093));
          float crack=1.-smoothstep(.0,.047,abs(drops+.16*stainH));
          diffuseColor.rgb*=clamp(.86+.48*stainH+.52*drops+sharp*(.54*pits-.31*crack),.24,1.43);
          // Estimated open lattice at the uphill end, anchored to the road.
          float along=dot(h.xz-cutOrigin,vec2(.748,-.664));
          vec2 span=vec2(along-.24*h.y,h.y-.12*along);
          vec2 opening=abs(fract(span/2.9+.5)-.5)*2.9;
          float frame=1.-smoothstep(.08,.18+.5*footprint,min(opening.x,opening.y));
          float lattice=smoothstep(216.,221.,along)*sharp;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.053,.081,.048),vec3(.34,.32,.28),frame),lattice*.79);
        }
      `}
    `);
  };
}

// GSI optimal vector tiles z16 RdCL. Width is stored in cm, coordinates as
// integer microdegrees relative to a local origin. No speculative connections.
function roads(T,root,map,local,land,coast,exclude,island){
  if(!map)return;
  const [lon,lat,rows]=map,vertices=[],indices=[],colors=[],dedup=new Set();
  const mikura=island==='mikura';
  const shoulders=mikura||island==='miike'||island==='motomachi';
  const village=mikura&&local(139.589323,33.895691);
  // An extra batched surface follows the measured centreline and terrain.
  // Grey cut and pale parapet based on Wharf_in_Mikurajima (2008).
  // Section depths and extent are estimated. Keep the route mesh separate.
  const bank=[],tri=[],tones=[];
  const quad=(a,b,c,d,tint,t1=tint,t2=tint,t3=tint)=>{
    const i=bank.length/3;
    bank.push(...a,...b,...c,...d);
    tri.push(i,i+1,i+2,i,i+2,i+3);
    for(const t of [tint,t1,t2,t3])tones.push(t.r,t.g,t.b);
  };
  const curb=new T.Color(0xd5d0b9),foot=new T.Color(0x5b5c56),verge=new T.Color(0xa9a596);
  function section(x,z,u,v,left,right){
    const width=Math.hypot(u,v);
    const pt=(f,y)=>[x+u*f,y,z+v*f];
    const row=[pt(.89,left+.21),pt(1,left+.25),pt(1,left-.53),
      pt(-.89,right+.21),pt(-1,right+.25),pt(-1,right-.53)];
    // Only the uphill branch above the waterfront road has this cliff.
    if(!village)return row;
    const east=x-village.x,south=z-village.z;
    if(width>1.8&&east>63&&east<184&&Math.abs(south+1.13*east-23)<6&&u>0&&v>0){
      const rise=Math.min(1,(east-63)/11,(184-east)/25);
      const far=4+(26+3.5*Math.sin(east*.087)+Math.cos(east*.27))*rise,edge=right+.34;
      row.push(pt(-1,edge+1),pt(-.91,edge+1));
      for(let i=0;i<=16;i++){
        const t=i/16,dist=width+(far-width)*t;
        const dx=x+u*dist/width,dz=z+v*dist/width;
        const h=land.ground(dx,dz);
        if(!coast.inland(dx,dz))break;
        const offset=i===16?-.18:i===0?.25:1.1+.15*Math.sin(dx*.67+dz*.8);
        row.push([dx,h+offset,dz]);
        exclude(dx,dz,1.5);
      }
    }
    return row;
  }
  // Integrate almost vertical runoff stains along the road. No bands
  // repeated at a constant elevation, even where the road turns a corner.
  function rockTone([x,y,z]){
    const pos=(x-z)*.704;
    const mark=Math.sin(pos*.42+y*.034)+.6*Math.sin(pos*1.46-y*.08);
    const mineral=Math.sin(x*334+z*281+y*129);
    return new T.Color(0x8e8d91).multiplyScalar(.96+.095*mark+.11*mineral);
  }
  function join(a,b){
    for(const i of [0,3]){
      quad(a[i],a[i+1],b[i+1],b[i],verge);
      quad(a[i+1],a[i+2],b[i+2],b[i+1],foot);
    }
    if(a.length<9||b.length<9)return;
    quad(a[4],a[6],b[6],b[4],curb);
    quad(a[6],a[7],b[7],b[6],curb);
    for(let j=8;j<Math.min(a.length,b.length)-1;j++){
      const face=[a[j],a[j+1],b[j+1],b[j]];
      quad(...face,...face.map(rockTone));
    }
  }
  const approach=new T.Color(0x9d9b8f),road=new T.Color(shoulders?0x54575a:0x707373);
  for(const [w,...path] of rows){
    const token=path.join(',');
    if(dedup.has(token))continue;
    dedup.add(token);
    let a=local(lon+path[0]/1e6,lat+path[1]/1e6);
    let end,edgeEnd;
    for(let i=2;i<path.length;i+=2){
      const b=local(lon+path[i]/1e6,lat+path[i+1]/1e6);
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
      if(d<.4){a=b;continue;}
      const n=Math.ceil(d/(shoulders?1.95:4)),nx=-dz/d*Math.min(w/200,8),nz=dx/d*Math.min(w/200,8);
      let last;
      for(let j=0;j<=n;j++){
        const x=a.x+dx*j/n,z=a.z+dz*j/n;
        let fit=1;
        while(fit>.38&&(!coast.inland(x+fit*nx,z+fit*nz)||!coast.inland(x-fit*nx,z-fit*nz)))fit-=.2;
        if(fit<=.38){last=end=edgeEnd=null;continue;}
        // Retain a constant surface width across the hillside. A constant
        // plan width would stretch a nearly vertical terrace into a wall.
        const drop=land.ground(x+nx,z+nz)-land.ground(x-nx,z-nz);
        const spread=Math.min(fit,(w/100)/Math.hypot(w/100,drop));
        const u=nx*spread,v=nz*spread;
        const left=land.ground(x+u,z+v),right=land.ground(x-u,z-v);
        exclude(x,z,Math.min(w/200,8)+3);
        const id=vertices.length/3;
        vertices.push(x+u,left+.15,z+v,x-u,right+.15,z-v);
        const tint=road.clone().lerp(approach,Math.min(1,Math.max(0,(6-(left+right)/2)/3.5)));
        if(shoulders)tint.multiplyScalar(.92+.08*Math.cos(x*.19+z*.13));
        colors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
        // Close the gaps on the outer bend of successive RdCL segments.
        if(!j&&end!=null){
          const m=vertices.length/3;
          vertices.push(x,land.ground(x,z)+.15,z);
          colors.push(tint.r,tint.g,tint.b);
          indices.push(end,id,m,end+1,m,id+1);
        }
        const strip=shoulders&&w>=380?section(x,z,u,v,left,right):null;
        if(!j&&strip&&edgeEnd)join(edgeEnd,strip);
        edgeEnd=strip;
        if(last&&Math.abs(last.left-left)<d/n*1.2&&Math.abs(last.right-right)<d/n*1.2){
          if(strip&&last.strip)join(last.strip,strip);
          indices.push(last.id,id,id+1,last.id,id+1,last.id+1);
        }
        last={left,right,id,strip};
        end=id;
      }
      a=b;
    }
  }
  function surface(name,vertices,indices,colors){
    if(!indices.length)return;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const street=new T.Mesh(geometry,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    if(mikura&&name==='RdCL-edges')islandFinish(street.material,false,village);
    street.name=name;street.layers.enable(12);root.add(street);
  }
  surface('RdCL',vertices,indices,colors);
  surface('RdCL-edges',bank,tri,tones);
}

// Estimated tree and rock patches. Sample only triangles in the current
// terrain, never open water. An uncharted quay does not acquire a new reef.
function landscape(T,root,at,local,land,coast,cells,map){
  const blocked=new Set(),key=(x,z)=>x*2048+z;
  const ix=x=>Math.floor((x-at.x)/9),iz=z=>Math.floor((z-at.z)/9);
  const exclude=(x,z,r)=>{
    for(let i=ix(x-r);i<=ix(x+r);i++)for(let j=iz(z-r);j<=iz(z+r);j++)blocked.add(key(i,j));
  };
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const rows=cells.get((Math.floor(at.x/1200)+i)+','+(Math.floor(at.z/1200)+j));
    for(const {x,z,w,d} of rows??[])if(Math.hypot(x-at.x,z-at.z)<1650)exclude(x,z,Math.min(190,Math.hypot(w,d)/2+2));
  }
  roads(T,root,map,local,land,coast,exclude,at.key);
  let seed=1921;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const island=map&&['mikura','miike','motomachi'].includes(at.key);
  // The exposed face north of Miike hall is below the treeline in
  // the port photograph. Its edges are estimates, not a surveyed boundary.
  const hall=at.key==='miike'&&local(139.563627,34.079762);
  function onFace(x,y,z){
    return hall&&z<hall.z-21&&z>hall.z-260&&x<hall.x-40&&x>hall.x-162&&
      y<19+2*Math.sin(z*.13)+Math.cos(x*.29);
  }
  const crowns=[],rocks=[],palette=island?[0x385b3f,0x507039,0x516d43,0x30543c,0x456237,0x638047]:
    [0x3d603c,0x587344,0x516e38,0x31523c,0x465c36,0x688354];
  // Scatter along steep *inland* coastal slopes with a visible cliff face.
  // Require an uninterrupted inland footprint and leave flat quays bare.
  if(map)for(let i=0;i<(island?2800:4500);i++){
    const x=at.x+1920*(random()-.5),z=at.z+1920*(random()-.5);
    const y=land.ground(x,z);
    if(y<3||y>(island?57:25)||blocked.has(key(ix(x),iz(z)))||!coast.inland(x,z))continue;
    const dx=land.ground(x+10,z)-land.ground(x-10,z),dz=land.ground(x,z+10)-land.ground(x,z-10);
    const g=Math.hypot(dx,dz);
    if(g<2.4||coast.inland(x-dx/g*(island?75:58),z-dz/g*(island?75:58)))continue;
    for(let j=-5;j<=5;j++){
      const off=island?random()*4-2:0;
      const X=x+dz/g*j*2+off,Z=z-dx/g*j*2-off,r=1.4+2*random();
      if(!coast.inland(X,Z)||blocked.has(key(ix(X),iz(Z)))||!coast.inland(X-r*dx/g,Z-r*dz/g))continue;
      const base=land.ground(X,Z);
      if(base<3&&island)continue;
      rocks.push([X,base-.21*r,Z,1.2*r,r*(.55+random()),r,[0x55524b,0x756b59,0x5e6059][Math.abs(j)%3]]);
    }
    if(rocks.length>(island?280:520))break;
  }
  for(let i=0;i<8700;i++){
    // A tapered belt of lower, overlapping crowns, with fewer independent
    // instances above the village. The texture continues past the 3D limit.
    const width=island?660+1630*random():2780;
    let x=at.x+width*(random()-.5),z=at.z+width*(random()-.5);
    // Leave residential plots clear while filling small gaps in the treeline.
    if(island&&i%3===0){
      const [lon,lat]=at.key==='mikura'?[139.59094,33.89624]:
        at.key==='miike'?[139.56329,34.08069]:[139.35524,34.75178];
      const base=local(lon,lat);
      x=base.x+450*(random()-.5);z=base.z+395*(random()-.5);
    }
    const y=land.ground(x,z);
    if(y<7.2||y>1000||blocked.has(key(ix(x),iz(z)))||!coast.inland(x,z))continue;
    const slope=Math.hypot(land.ground(x+6,z)-land.ground(x-6,z),land.ground(x,z+6)-land.ground(x,z-6))/12;
    if(onFace(x,y,z)){
      if(rocks.length>=410||slope<.23)continue;
      // Short, embedded outcrops only. Basalt spans about two local
      // units, so a scale of five would produce detached 10 m blocks.
      const w=.72+random()*.86;
      if(coast.inland(x+w,z)&&coast.inland(x-w,z)&&coast.inland(x,z+w)&&coast.inland(x,z-w))
        rocks.push([x,y-.38*w,z,w*.85,w*.63,w*1.39,0x756f68]);
      continue;
    }
    if(slope>1.5){
      if(rocks.length<230&&y<85&&slope<6){
        const r=2+random()*5;
        rocks.push([x,y-.35*r,z,r*1.5,r*1.28,r,0x645f58]);
      }
      continue;
    }
    if(slope<.05&&y<24)continue;
    const r=island?(4.2+random()*6.3)*(y<23&&hall ? .56 : 1):3+random()*6.5;
    const h=r*(island?.49+.35*random():.72+.63*random());
    const shade=Math.floor(random()*palette.length);
    crowns.push([x,y+(island?-.12:.16)*h,z,r*(island?1.28:1.16),h,r*(.72+.55*random()),palette[shade]]);
    if(map)for(let j=1;j<(island?3:4);j++){
      const phase=j*2.1+(island?x+z:0);
      const X=x+r*Math.cos(phase),Z=z+r*Math.sin(phase),a=r*(.46+.31*random());
      if(blocked.has(key(ix(X),iz(Z)))||!coast.inland(X,Z))continue;
      const Y=land.ground(X,Z);
      if(island&&(Y<6||Math.abs(Y-y)>9||onFace(X,Y,Z)))continue;
      crowns.push([X,Y+(island?-.08:.28)*a,Z,a,a*(island?.58+.48*random():.86+.78*random()),a*.83,palette[Math.floor(random()*palette.length)]]);
    }
    if(crowns.length>(island?2120:map?4900:1300))break;
  }
  // Shoreline sampling may also have found these cells. Keep
  // those stones under the same height limit on the Miike face.
  if(hall)for(const rock of rocks){
    const [x,y,z]=rock;
    if(!onFace(x,y,z))continue;
    rock[3]=Math.min(rock[3],1.58);
    rock[4]=Math.min(rock[4],1.02);
    rock[5]=Math.min(rock[5],2.28);
  }
  const o=new T.Object3D();
  for(const [name,rows] of [['Canopy',crowns],['Rock',rocks]]){
    if(!rows.length)continue;
    const form=name==='Canopy'?'Grove':'Basalt';
    const foliage=name==='Canopy';
    // Soft ambient fill keeps shaded leaves from turning into black stones.
    const m=new T.InstancedMesh(portForm(T,form),new T.MeshLambertMaterial({
      vertexColors:true,emissive:foliage?0x152417:0,emissiveIntensity:.43
    }),rows.length);
    if(island&&foliage)islandFinish(m.material,true);
    rows.forEach(([x,y,z,w,h,d,c],i)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(random()*(foliage?.11:.36),random()*6.28,(random()-.5)*(foliage?.16:.52));
      o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c).multiplyScalar(foliage?1.14:1.36));
    });
    m.name='shore-'+name;m.layers.enable(12);m.computeBoundingSphere();root.add(m);
    if(island)m.userData.density=rows.length;
  }
}

// Stream one local cluster at a time. Do not paint foliage over ice, bare
// desert, other detailed reconstructions or coastlines without height data.
export function shoreNeighborhood(T,group,chart,mode,local,land,coast,cells){
  if(!chart.elevation||['suez','djibouti','aden','redSea','syowa','cuba','cubaLoop','iwoto'].includes(mode))return;
  const ports=(chart.ports??[]).filter(p=>Math.abs(p.lat)<62&&Number.isFinite(p.lon)&&
    !(mode==='sadoRun'&&p.key?.endsWith('-jet'))&&
    !(mode==='izuRun'&&['takeshiba','osanbashi'].includes(p.key))).map(p=>({...local(p.lon,p.lat),key:p.key}));
  if(!ports.length)return;
  let current,root,revision;
  return (eye,low)=>{
    let best,d=mode==='izuRun'?6200:3200;
    if(!low)for(const p of ports){
      const r=Math.hypot(eye.x-p.x,eye.z-p.z);
      if(r<d){best=p;d=r;}
    }
    if(!best){if(root)root.visible=false;return;}
    if(best!==current||revision!==land.reliefRevision){
      if(root){
        root.removeFromParent();root.traverse(m=>{m.geometry?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose();});
      }
      current=best;revision=land.reliefRevision;
      root=new T.Group();root.name='shore-neighborhood';
      landscape(T,root,best,local,land,coast,cells,mode==='izuRun'||mode==='sadoRun'?lines[best.key]:null);
      // Empty, level quays must not add a non-instance object to the
      // district list used when the Sakurajima GLB replaces the plots.
      if(root.children.length)group.add(root);
    }
    root.visible=true;
    for(const m of root.children)if(m.userData.density){
      const range=Math.max(d,eye.y||0);
      m.count=Math.ceil(m.userData.density*(range<1200?1:range<2200?.55:range<3300?.28:.13));
    }
  };
}
