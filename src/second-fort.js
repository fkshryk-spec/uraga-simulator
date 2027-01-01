// Visual reconstruction only. Same OSM coastline as the bay, same lamp in
// marks.js. The official 2004 transverse sections are historical, not a DEM
// of the completed (March 2025) revetment. All profiles below are estimates.
// https://www.pa.ktr.mlit.go.jp/wankou/history/pdf/chapter3.pdf pp.2-4
// https://www.pa.ktr.mlit.go.jp/wankou/work/index2.htm
// https://www.magazine.mlit.go.jp/discover/d012/
import {portForm} from './pier-parts.js';
import {project} from './coordinates.js';

const light=project(139.74138889,35.31166667);
const insideSite=(x,z)=>x> -975&&x< -480&&z> -7010&&z< -6730;
const square=x=>x*x;
function ease(a,b,x){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
function distance(x,z,a,b,c,d){
  const dx=c-a,dz=d-b;
  const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a-u*dx,z-b-u*dz);
}
function closest(ring,x,z){
  let d=1e6;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if(a[0]>x+d&&b[0]>x+d||a[0]<x-d&&b[0]<x-d)continue;
    d=Math.min(d,distance(x,z,a[0],a[1],b[0],b[1]));
  }
  return d;
}

// Keep the same sea-relative level under the existing white tower; it
// already has its own light sector, lamp height, range and tide behaviour.
function relief(ring,lightBase){
  return (x,z)=>{
    const edge=closest(ring,x,z);
    if(edge<.04)return 2.1;
    const west=distance(x,z,-858,-6869,-695,-6838);
    const east=distance(x,z,-660,-6827,-596,-6907);
    const mound=Math.hypot(x+659,(z+6814)*.95);
    const strip=Math.max(1-ease(11,33,west),1-ease(6,23,east));
    const path=1-ease(5,12,Math.abs(x+707));
    const ridge=strip*(1-path*.76);
    const bank=1-ease(12,46,mound);
    const variation=.15*Math.cos(x*.27)*Math.sin(z*.21)+.12*Math.sin(x*.59+z*.34);
    let y=3.48+Math.max(5.73*ridge,10.18*bank)+variation*(.3+ridge+bank);
    // Flat apron on the north side. Suppress the mound under the lower
    // buildings without flattening the southern lookout or access slope.
    y+=(3.77-y)*(1-ease(-6874,-6856,z))*ease(-743,-728,x);
    const seat=1-ease(10,19,Math.hypot(x-light.x,z-light.z));
    y+=seat*(lightBase-y);
    return 2.1+(y-2.1)*ease(.05,5.6,edge);
  };
}

// Only replace heights and subdivide faces of the isolated island in the
// display copy. Shared midpoints keep adjacent triangles watertight. New
// points never cross the existing outline, including the two narrow jetties.
export function gradeSecondFort(xyz,indices,polygons){
  const ring=polygons.find(p=>p.length>12&&insideSite(...p[0])&&p.every(q=>insideSite(...q)));
  if(!ring)return;
  const faces=[];
  let base;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3;
    if(!insideSite(xyz[a],xyz[a+2]))continue;
    const b=indices[i+1]*3,c=indices[i+2]*3;
    if(!insideSite(xyz[b],xyz[b+2])||!insideSite(xyz[c],xyz[c+2]))return;
    faces.push(i);
    const u=xyz[b]-xyz[a],v=xyz[b+2]-xyz[a+2],w=xyz[c]-xyz[a],h=xyz[c+2]-xyz[a+2];
    const dx=light.x-xyz[a],dz=light.z-xyz[a+2],det=u*h-v*w;
    const s=(dx*h-dz*w)/det,t=(dz*u-dx*v)/det;
    if(s>=0&&t>=0&&s+t<=1)base=xyz[a+1]*(1-s-t)+xyz[b+1]*s+xyz[c+1]*t;
  }
  if(!Number.isFinite(base))return;
  const y=relief(ring,base);
  const split=new Map(),vertices=new Set();
  for(const i of faces)for(let j=i;j<i+3;j++)vertices.add(indices[j]);
  for(const i of vertices)xyz[i*3+1]=y(xyz[i*3],xyz[i*3+2]);
  const length=(a,b)=>square(xyz[a*3]-xyz[b*3])+square(xyz[a*3+2]-xyz[b*3+2]);
  function divide(a,b,c,slot){
    const ab=length(a,b),bc=length(b,c),ca=length(c,a);
    if(Math.max(ab,bc,ca)<=81){
      indices[slot]=a;indices[slot+1]=b;indices[slot+2]=c;
      return;
    }
    if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a];
    else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b];
    const key=Math.min(a,b)*16777216+Math.max(a,b);
    let mid=split.get(key);
    if(mid==null){
      const x=(xyz[a*3]+xyz[b*3])*.5,z=(xyz[a*3+2]+xyz[b*3+2])*.5;
      mid=xyz.length/3;xyz.push(x,y(x,z),z);
      split.set(key,mid);
    }
    divide(a,mid,c,slot);
    divide(mid,b,c,indices.length);
  }
  for(const i of faces)divide(indices[i],indices[i+1],indices[i+2],i);
  return {ring,y,base};
}

// Reuse the project's Blender pier templates, one draw per material and
// level of detail. Axes are east, up, south in local metres, as in coast.
function kit(T,parent,name,shape='Plate'){
  const rows=[],part=new T.Object3D(),up=new T.Vector3(0,1,0);
  function put(color){
    part.updateMatrix();
    rows.push([part.matrix.clone(),new T.Color(color)]);
  }
  function solid(x,y,z,w,h,d,color,yaw=0,pitch=0){
    part.position.set(x,y,z);
    part.rotation.set(pitch,yaw,0,'YXZ');
    part.scale.set(w,h,d);
    put(color);
  }
  function beam(p,q,size,color){
    const a=new T.Vector3(...p),b=new T.Vector3(...q);
    part.position.lerpVectors(a,b,.5);
    part.scale.set(size,a.distanceTo(b),size);
    part.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
    put(color);
  }
  function flush(){
    if(!rows.length)return;
    const geo=portForm(T,shape);
    const mat=new T.MeshLambertMaterial({vertexColors:!!geo.attributes.color});
    const mesh=new T.InstancedMesh(geo,mat,rows.length);
    rows.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.name=name;mesh.layers.enable(12);mesh.computeBoundingSphere();
    parent.add(mesh);
    rows.length=0;
  }
  return {solid,beam,flush};
}

const stone=0xb7b2a4,ivory=0xe2dfd3,iron=0x625f59,steel=0x939796,deep=0x373f43;
function perimeter(ring,wall,piles,rock){
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
    const length=Math.hypot(u-x,v-z);
    if(length<.2)continue;
    const c=(u-x)/length,s=(v-z)/length,angle=-Math.atan2(s,c);
    // Retain the low working faces on the sheltered north side and the
    // original south jetty. No extension past the chart to meet a ship.
    const north=x>=-736&&x< -628&&z< -6870;
    const pier=(x> -756&&x< -747&&z> -6809&&u> -756&&u< -747);
    const height=pier?2.48:north?2.81:4.83;
    const apron=pier||north;
    const half=length/2;
    const face=(a,y,b,w,h,d,color)=>wall.solid(x+a*c-b*s,y,z+a*s+b*c,w,h,d,color,angle);
    face(half,(height-.36)/2,.88,length+.18,height+.36,1.37,i%4===1?0xada89c:stone);
    face(half,height+.055,.85,length+.31,.18,1.59,0xd3ccbd);
    face(half,.26,.1,length+.08,.5,.28,0x525957);
    const n=Math.max(1,Math.round(length/1.36));
    for(let j=0;j<n;j++){
      const t=(j+.5)*length/n,px=x+t*c,pz=z+t*s;
      if(!apron){
        const color=[0x887e70,0xaaa396,0x9d9486,0xa99d88,0x978d7e][(j+i)%5];
        piles.solid(px-.56*s,.05,pz+.56*c,.61,3.73,.61,color);
        if(j%5===0)face(t,3.33,.17,.048,2.81,.084,0x756f64);
      }else if(!pier&&i%2&&j%2===0){
        rock.solid(px-.5*s,.64,pz+.5*c,1.43,1.2,1.17,0xaead9f,angle+j*.37);
      }
    }
    if(apron&&length>6){
      for(let a=3;a<length;a+=8){
        face(a,height+.33,.78,.54,.39,.47,deep);
        face(a,height+.57,.78,.78,.13,.47,deep);
        face(a,1.36,.06,1.15,1.71,.28,0x394041);
      }
    }
  }
}

function centralWorks(y,structure,posts,details,shrubs){
  const {solid,beam}=structure;
  // A low circular parapet, estimated access stairs and turf around the
  // lookout. No weapons, operational or interior equipment.
  const cx=-659,cz=-6814;
  const top=y(cx,cz);
  posts.solid(cx,top-.72,cz,11.7,1.97,11.7,0x968d7a);
  posts.solid(cx,top+.29,cz,10.5,.14,10.5,0x84815d);
  for(let i=0;i<31;i++){
    const a=.45+(i+.5)*.178;
    solid(cx+11.13*Math.sin(a),top+.61,cz+11.13*Math.cos(a),2.16,.75,.89,i%4?0xbdb39c:0x968e7e,a);
  }
  const foot=y(cx,cz+41);
  for(let i=0;i<30;i++){
    const t=(i+.5)/30,z=cz+41-30*t;
    const level=Math.max(y(cx,z)+.27,foot+(top+.4-foot)*t);
    solid(cx,level-1.13,z,2.63,2.27,1.07,0xc9c1b1);
    if(i%3===0)for(const s of [-1,1])details.solid(cx+s*1.18,level+.35,z,.094,1.23,.094,steel);
  }
  // The existing tower remains the only lighthouse. Add its surrounding
  // hardstanding and a guard rail, leaving the lantern and focal point clear.
  const base=y(light.x,light.z);
  posts.solid(light.x,base-.28,light.z,6.52,.75,6.52,0xb4afa4);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    details.solid(light.x+6.1*Math.sin(a),base+.55,light.z+6.1*Math.cos(a),.088,1.01,.088,ivory);
    details.solid(light.x+6.03*Math.sin(a+.196),base+1.03,light.z+6.03*Math.cos(a+.196),2.48,.086,.086,ivory,a+.196);
  }
  // Lattice mast east of the lighthouse. Dimensions and fittings are
  // illustrative. Do not register the mast as a navigation aid or light.
  const mx=-680,mz=-6854,my=y(mx,mz);
  solid(mx,my-1.54,mz,8.3,4.84,8.3,stone);
  const p=(i,j)=>[mx+Math.cos(i*Math.PI/2+.785)*(4.26-.433*j),my+.7+j*3.6,
    mz+Math.sin(i*Math.PI/2+.785)*(4.26-.433*j)];
  for(let i=0;i<4;i++)for(let j=0;j<7;j++){
    beam(p(i,j),p(i,j+1),.29,steel);
    beam(p(i,j),p(i+1,j),.19,steel);
    beam(p(i,j),p(i+1,j+1),.17,steel);
    beam(p(i+1,j),p(i,j+1),.17,steel);
  }
  solid(mx,my+25.96,mz,3.28,.34,3.28,deep);
  posts.solid(mx,my+27.3,mz,.37,3.72,.37,ivory);
  posts.solid(mx,my+28.24,mz,1.74,1.12,1.74,ivory);
  // Low workshops north of the mound and a long, shaded brick front on
  // the north-west arm. Every use and dimension is approximate.
  function house(x,z,w,d,h,angle,wall,roof){
    const b=y(x,z),c=Math.cos(angle),s=Math.sin(angle);
    solid(x,b+h*.5-1.27,z,w,h+2.54,d,wall,angle);
    solid(x,b+h+.13,z,w+.65,.46,d+.67,roof,angle);
    for(const sign of [-1,1]){
      const k=sign*(d*.5+.07);
      const n=Math.max(2,Math.round(w/3.8));
      for(let j=0;j<n;j++){
        const a=w*((j+.5)/n-.5);
        details.solid(x+c*a+s*k,b+h*.63,z-s*a+c*k,w/n*.66,h*.36,.19,deep,angle);
      }
    }
  }
  house(-675,-6883,18,10,4.1,.21,ivory,steel);
  house(-648,-6885,12.8,8.4,5.27,.72,0xb8b1a0,0xc7c4bb);
  house(-635,-6897,13,6.8,4.1,.73,steel,ivory);
  house(-717,-6881,11,6.6,4.03,.1,ivory,0x777c7e);
  house(-744,-6857,13.3,7.6,4.01,-.17,0xaca891,ivory);
  house(-893,-6892,26,11,3,-.16,0x896b54,0x857463);
  const angle=-.168;
  for(let i=0;i<17;i++){
    const x=-861+i*6.35,z=-6885+i*1.07;
    solid(x,5.48,z,6.39,5.27,9.72,0x8f715a,angle);
    solid(x,8.17,z,6.5,.52,10.3,0x767158,angle);
    details.solid(x+.84,5.19,z-4.85,3.5,3.03,.23,0x3e3833,angle);
    for(const s of [-1,1])details.solid(x+.84+s*2.69,5.28,z-4.85+s*.45,.7,5.44,.69,0xa08367,angle);
  }
  for(let i=0;i<12;i++){
    const x=-768+i*4.42,z=-6842+i*.6,base=y(x,z);
    for(let j=0;j<2;j++)solid(x,base+1.16,z+j*3.32,4.32,.18,3.16,0x3f505e,-.13,.26);
  }
  // Sparse low cover rather than a continuous row of full-height trees.
  for(let i=0;i<74;i++){
    const x=-867+((i*61)%146),z=-6869+(x+867)*.144+Math.sin(i*77.4)*7.4;
    if(Math.hypot(x-light.x,z-light.z)<8.4||x> -777&&z> -6846)continue;
    const r=1.4+1.12*Math.sin(i*5.66)**2;
    shrubs.solid(x,y(x,z)+.42,z,r*1.38,1.37,r,0x8e985d,i*4);
  }
}

// Follow only the existing small projection in the southern shoreline.
// This visual landing does not enable berthing or change the collision map.
function landing(y,structure,details){
  const yaw=-.157;
  structure.solid(-751,2.72,-6796.5,2.32,.43,19.5,stone,yaw);
  for(let k=0;k<=6;k++){
    const z=-6804.72+k*2.78,x=-749.7-k*.424;
    for(const side of [-1,1]){
      details.solid(x+side*.9,3.37,z,.084,1.08,.084,iron);
      details.solid(x+side*.95,1.82,z,.29,1.38,.39,deep);
    }
  }
  for(const side of [-1,1])details.solid(-751+side*.9,3.91,-6796.5,.112,.112,17.78,steel,yaw);
  // Northern steps run from the sheltered quay up to the bank.
  for(let i=0;i<10;i++){
    const x=-728+i*.24,z=-6895+i*.76,h=y(x,z)+.05+i*.066;
    details.solid(x,h-.34,z,3.6,.78,.92,stone,.29);
  }
}

// The root is parented to visual land so the tide and bay visibility apply
// exactly once. Neither the geometry kit nor a navigation mark is duplicated.
export function addSecondFort(T,land,site){
  if(!site)return;
  let root,close;
  function create(){
    root=new T.Group();root.name='second-fort';
    close=new T.Group();close.name='fort-near';
    root.add(close);land.add(root);
    const structure=kit(T,root,'fort-works'),posts=kit(T,root,'fort-drum','Tube');
    const wall=kit(T,root,'fort-wall'),piles=kit(T,close,'fort-piles','Tube');
    const details=kit(T,close,'fort-fittings'),rock=kit(T,close,'fort-rock','Basalt');
    const shrubs=kit(T,root,'fort-shrub','Grove');
    perimeter(site.ring,wall,piles,rock);
    centralWorks(site.y,structure,posts,details,shrubs);
    landing(site.y,structure,details);
    for(const k of [structure,posts,wall,piles,details,rock,shrubs])k.flush();
  }
  return (eye,reduced)=>{
    const distance=Math.hypot(eye.x-light.x,eye.z-light.z,eye.y||0);
    const show=land.visible&&distance<(reduced?3900:5200);
    if(show&&!root)create();
    if(root){
      root.visible=show;
      close.visible=show&&distance<(reduced?560:1700);
    }
  };
}
