import {portForm} from './pier-parts.js';
import lines from '../data/izu-roads.json' with {type:'json'};

// GSI optimal vector tiles z16 RdCL. Width is stored in cm, coordinates as
// integer microdegrees relative to a local origin. No speculative connections.
function roads(T,root,map,local,land,coast,exclude,island){
  if(!map)return;
  const [lon,lat,rows]=map,vertices=[],indices=[],colors=[],dedup=new Set();
  const mikura=island==='mikura';
  const approach=new T.Color(0x9d9b8f),road=new T.Color(0x707373);
  for(const [w,...path] of rows){
    const token=path.join(',');
    if(dedup.has(token))continue;
    dedup.add(token);
    let a=local(lon+path[0]/1e6,lat+path[1]/1e6);
    let end;
    for(let i=2;i<path.length;i+=2){
      const b=local(lon+path[i]/1e6,lat+path[i+1]/1e6);
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
      if(d<.4){a=b;continue;}
      const n=Math.ceil(d/(mikura?2.3:4)),nx=-dz/d*Math.min(w/200,8),nz=dx/d*Math.min(w/200,8);
      let last;
      for(let j=0;j<=n;j++){
        const x=a.x+dx*j/n,z=a.z+dz*j/n;
        let fit=1;
        while(fit>.38&&(!coast.inland(x+fit*nx,z+fit*nz)||!coast.inland(x-fit*nx,z-fit*nz)))fit-=.2;
        if(fit<=.38){last=end=null;continue;}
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
        colors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
        // Close the gaps on the outer bend of successive RdCL segments.
        if(!j&&end!=null){
          const m=vertices.length/3;
          vertices.push(x,land.ground(x,z)+.15,z);
          colors.push(tint.r,tint.g,tint.b);
          indices.push(end,id,m,end+1,m,id+1);
        }
        if(last&&Math.abs(last.left-left)<d/n*1.2&&Math.abs(last.right-right)<d/n*1.2){
          indices.push(last.id,id,id+1,last.id,id+1,last.id+1);
        }
        last={left,right,id};
        end=id;
      }
      a=b;
    }
  }
  if(!indices.length)return;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const street=new T.Mesh(geometry,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  street.name='RdCL';street.layers.enable(12);root.add(street);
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
    const width=island?1200+1570*random():2780;
    const x=at.x+width*(random()-.5),z=at.z+width*(random()-.5);
    const y=land.ground(x,z);
    if(y<7.2||y>1000||blocked.has(key(ix(x),iz(z)))||!coast.inland(x,z))continue;
    const slope=Math.hypot(land.ground(x+6,z)-land.ground(x-6,z),land.ground(x,z+6)-land.ground(x,z-6))/12;
    if(slope>1.5){
      if(rocks.length<230&&y<85&&slope<6){
        const r=2+random()*5;
        rocks.push([x,y-.35*r,z,r*1.5,r*1.28,r,0x645f58]);
      }
      continue;
    }
    if(slope<.05&&y<24)continue;
    const r=island?4.5+random()*7:3+random()*6.5;
    const h=r*(island?.49+.42*random():.72+.63*random());
    const shade=Math.floor(random()*palette.length);
    crowns.push([x,y+.16*h,z,r*(island?1.32:1.16),h,r*(.72+.55*random()),palette[shade]]);
    if(map)for(let j=1;j<(island?3:4);j++){
      const phase=j*2.1+(island?x+z:0);
      const X=x+r*Math.cos(phase),Z=z+r*Math.sin(phase),a=r*(.46+.31*random());
      if(blocked.has(key(ix(X),iz(Z)))||!coast.inland(X,Z))continue;
      const Y=land.ground(X,Z);
      if(island&&(Y<6||Math.abs(Y-y)>9))continue;
      crowns.push([X,Y+.28*a,Z,a,a*(island?.58+.48*random():.86+.78*random()),a*.83,palette[Math.floor(random()*palette.length)]]);
    }
    if(crowns.length>(island?2120:map?4900:1300))break;
  }
  const o=new T.Object3D();
  for(const [name,rows] of [['Canopy',crowns],['Rock',rocks]]){
    if(!rows.length)continue;
    const form=name==='Canopy'?'Grove':'Basalt';
    const m=new T.InstancedMesh(portForm(T,form),new T.MeshLambertMaterial({vertexColors:true}),rows.length);
    rows.forEach(([x,y,z,w,h,d,c],i)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(random()*.36,random()*6.28,random()*.52-.26);
      o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c).multiplyScalar(name==='Canopy'?1.51:1.36));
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
