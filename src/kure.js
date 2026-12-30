import {portForm,portRound} from './pier-parts.js';
// Kure harbour landscape. Sources, model limits and licence credits: 呉港.md.
import * as T from 'three';
import {matteEnamel} from './paint.js';
import {project,unproject} from './coordinates.js';
import {siteForms} from './site-forms.js';
import {kureCity as city,kureTerrain as dem} from '#area-data';

const [west,south,east,north]=dem.bounds,nw=project(west,north),se=project(east,south);
const u=x=>(x-nw.x)/(se.x-nw.x);
function v(z){
  const lat=unproject({x:nw.x,z}).lat*Math.PI/180;
  return ((1-Math.asinh(Math.tan(lat))/Math.PI)*2**(dem.zoom-1)-dem.north)/dem.span;
}
const sat=t=>Math.max(0,Math.min(1,t));
let samples;
export function releaseKureSamples(){samples=null;}
export function nearKure(x,z,side=0){
  return x+side>nw.x&&x<se.x&&z+side>nw.z&&z<se.z;
}
export function kureGrid(dx,dz){
  const edge=(x,d)=>Math.floor((x-d)/256)*256+d;
  const w=edge(nw.x,dx),e=edge(se.x,dx)+256,n=edge(nw.z,dz),s=edge(se.z,dz)+256;
  return {
    cell:(x,z)=>!!dem.samples&&x>w-1&&x<e-1&&z>n-1&&z<s-1,
    boundary:(x,z)=>Math.min(Math.abs(x-w),Math.abs(x-e),Math.abs(z-n),Math.abs(z-s))<.001
  };
}
export function kureHeight(x,z,coarse){
  if(!dem.samples||!nearKure(x,z))return coarse;
  samples??=new DataView(Uint8Array.from(atob(dem.samples),c=>c.charCodeAt(0)).buffer);
  const size=dem.size,a=u(x)*size-.5,b=v(z)*size-.5;
  const i=Math.max(0,Math.min(size-2,Math.floor(a))),j=Math.max(0,Math.min(size-2,Math.floor(b)));
  const dx=sat(a-i),dz=sat(b-j);
  const row=k=>((1-dx)*samples.getUint16(2*k,true)+dx*samples.getUint16(2*k+2,true))*.25;
  const h=(1-dz)*row(i+j*size)+dz*row(i+(j+1)*size);
  const f=sat(Math.min(x-nw.x,se.x-x,z-nw.z,se.z-z)/770);
  return coarse+(h-coarse)*f*f*(3-2*f);
}

// The photo is sampled by the land shader only. No extra ground plane, so
// shore geometry, tides, cuts between terrain tiles and the water are shared.
export function kureMap(geometry){
  const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    uv[i*2]=u(p.getX(i));uv[i*2+1]=v(p.getZ(i));
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}
const drape=`
  vec2 edgeK=min(kureUv,1.-kureUv);
  float useK=smoothstep(.002,.068,min(edgeK.x,edgeK.y))*smoothstep(.16,.7,n.y)*kureReady;
  vec3 photoK=texture2D(kureImage,kureUv).rgb;
  float sunK=.89+.22*mix(sun,.4,overcast)+.11*(crowns.a-.5)+.09*(a.a-.5);
  useK*=smoothstep(.045,.16,max(photoK.r,photoK.g));
  col=mix(col,photoK*sunK*vec3(1.05,1.035,1.04),.945*useK);
`;
export function kureShader(base){
  const marker='float air=d*fogDensity;';
  if(!base?.isShaderMaterial||!base.fragmentShader.includes(marker))return base;
  const kureImage={value:null},kureReady={value:0};
  if(typeof document!=='undefined'){
    const tex=new T.TextureLoader().load(dem.photo,()=>{kureReady.value=1;});
    tex.flipY=false;tex.anisotropy=4;
    tex.name='GSI seamless photo · Kure';
    kureImage.value=tex;
  }
  return new T.ShaderMaterial({
    name:'Kure · GSI relief and port',
    vertexShader:'varying vec2 kureUv;\n'+base.vertexShader.replace('wp=position;','wp=position;kureUv=uv;'),
    fragmentShader:'varying vec2 kureUv;uniform float kureReady;uniform sampler2D kureImage;\n'+
      base.fragmentShader.replace(marker,drape+'\n'+marker),
    uniforms:{...base.uniforms,kureImage,kureReady},fog:base.fog,side:base.side
  });
}

export function kureRoofs(rows){
  if(!city.roofs)return rows;
  const terminal=city.landmarks.terminal.roof;
  const replaced=new Set(city.replace.map(([x,z])=>x+','+z));
  return rows.filter(([,x,z])=>!replaced.has(x+','+z)).concat(city.roofs.filter(row=>row!==terminal));
}

// Batch the small members of each structure into a single vertex-colour mesh.
function assembly(){
  const pos=[],normal=[],rgb=[],index=[];
  const cube=portForm(T,'Cabinet'),column=portRound(T,'Post',1,1,1),dome=portForm(T,'Dome',1,1,1);
  const v=new T.Vector3(),up=new T.Vector3(0,1,0),tint=new T.Color(),q=new T.Quaternion();
  const mat=new T.Matrix4(),nm=new T.Matrix3();
  function part(shape,p,size,c){
    mat.compose(p,q,size);nm.getNormalMatrix(mat);tint.set(c);
    const base=pos.length/3;
    for(let i=0;i<shape.attributes.position.count;i++){
      v.fromBufferAttribute(shape.attributes.position,i).applyMatrix4(mat);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(shape.attributes.normal,i).applyMatrix3(nm).normalize();normal.push(v.x,v.y,v.z);
      rgb.push(tint.r,tint.g,tint.b);
    }
    for(const k of shape.index.array)index.push(base+k);
  }
  function box(x,y,z,w,h,d,c,shape=cube){
    q.identity();part(shape,new T.Vector3(x,y,z),new T.Vector3(w,h,d),c);
  }
  function beam(a,b,w,d,c){
    const p=new T.Vector3(...a),r=new T.Vector3(...b),l=p.distanceTo(r);
    q.setFromUnitVectors(up,r.clone().sub(p).normalize());
    part(cube,p.lerp(r,.5),new T.Vector3(w,l,d),c);
  }
  function bake(){
    const g=new T.BufferGeometry();
    for(const [key,values] of [['position',pos],['normal',normal],['color',rgb]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,3));
    g.setIndex(index);g.computeBoundingSphere();
    cube.dispose();column.dispose();dome.dispose();return g;
  }
  return {box,beam,column,dome,bake};
}

const cream=0xe2ded1,steel=0xb3bfc2,glass=0x385667,brick=0xae6754,bronze=0x47897d,black=0x263642;
function ferryHall(){
  const {box,column,dome,bake}=assembly();
  box(0,4,0,36,14,36,brick);
  for(const s of [-1,1]){
    for(const h of [3.2,7.4]){
      box(0,h,s*18,34,2.2,.32,glass);
      box(s*18,h,0,.32,2.2,34,glass);
    }
    for(let i=-4;i<=4;i++){
      box(i*4.25,5,s*18.16,.6,10,.5,cream);
      box(s*18.16,5,i*4.25,.5,10,.6,cream);
    }
  }
  box(0,9.6,0,38,.55,38,cream);box(0,10.8,0,37,.6,37,bronze);
  box(0,11.8,0,12,2,12,glass,column);
  box(0,12.85,0,12.45,.5,12.45,cream,column);
  box(0,13,0,12.4,city.landmarks.terminal.roof[0]-13,12.4,bronze,dome);
  box(0,17.2,0,1.4,.6,1.4,cream,column);
  box(0,18.4,0,.15,2.6,.15,steel,column);
  return bake();
}

function dock(length){
  const {box,bake}=assembly();
  box(0,-.35,0,8,4,length,0x657379);
  box(0,2.04,0,8.6,.56,length,0xbdb9ac);
  box(0,5.3,0,5,.32,length-7,0x90a9b1);
  for(const s of [-1,1]){
    for(let z=-length/2+5;z<length/2-2;z+=7){
      box(s*1.9,3.55,z,.19,3.1,.19,cream);
      box(s*4.13,.54,z,.6,2.52,1.12,black);
      box(s*3.63,2.25,z,.4,.43,.54,0xdca738);
    }
    box(s*1.9,5.19,0,.2,.28,length-6,cream);
  }
  return bake();
}

function hallRoof(){
  const {beam,box,bake}=assembly();
  for(const k of [-1,1]){
    beam([0,2.7,0],[0,.28,19.8*k],173,.46,0x8097a2);
    for(let i=-4;i<=4;i++)
      beam([i*18,2.88,3*k],[i*18,.88,18.4*k],3.3,.33,0xb9d5dc);
  }
  box(0,3.25,0,144,1.45,4.4,0xbdcacc);
  box(0,4.12,0,145,.38,5,0x677983);
  return bake();
}

function shipyardCrane(){
  const {box,beam,column,bake}=assembly();
  const red=0xb94430,orange=0xdc6131,grey=0xb6c3c5,wire=0x293441;
  for(const s of [-1,1]){
    box(s*7,1.8,0,3,6,18,wire);
    for(const k of [-1,1]){
      beam([s*7,2,k*7],[s*3.4,21,k*3.4],2.25,2.25,red);
      beam([s*7,4,k*7],[-s*4,17,k*4],.7,.7,orange);
    }
  }
  box(0,21,0,12,4,12,red);box(0,24,0,6,3,6,grey,column);
  box(-3,28,0,22,6,11,red);box(-8,34,0,11,6.5,10,cream);
  box(5,33,4.3,5,5,3.4,glass);
  for(const s of [-1,1]){
    beam([-10,30,s*3],[-5,56,s*2.5],1.3,1.3,red);
    beam([4,30,s*3],[-5,56,s*2.5],1.3,1.3,red);
    beam([-5,56,s*2.5],[39,66,s*1.8],.41,.41,wire);
    beam([-5,56,s*2.5],[58,67,s*1.8],.28,.28,wire);
    for(let i=0;i<10;i++){
      const x=5+i*4,y=30+i*3.4;
      for(const j of [0,4])beam([x,y+j,s*2],[x+4,y+3.4+j,s*2],.67,.67,orange);
      beam([x,y+4*(i%2),s*2],[x+4,y+3.4+4*(1-i%2),s*2],.41,.41,red);
      if(s===1)beam([x,y+4,-2],[x,y+4,2],.42,.42,red);
    }
    beam([45,68,s*2],[60,67,s*1],.85,.85,orange);
    beam([45,64,s*2],[60,67,s*1],.85,.85,red);
    beam([60,67,s],[60,39,s*.42],.14,.14,wire);
  }
  box(60,38.7,0,1.5,1.75,1.5,0xd8922e);
  box(-5,56,0,3,1.2,6,cream);
  return bake();
}

export function makeKure(scene){
  if(!city.landmarks)return null;
  const terminal=city.landmarks.terminal.roof;
  const group=new T.Group();
  group.name='呉港 · 中央桟橋と造船の景観';
  const mat=matteEnamel(new T.MeshPhongMaterial({vertexColors:true}));
  const ground=scene.userData.kureGround??((x,z)=>Math.max(2.1,kureHeight(x,z,2.1)));
  function put(name,geo,x,z,heading,base=ground(x,z),scale=1){
    const mesh=new T.Mesh(geo,mat);
    mesh.name=name;mesh.position.set(x,base,z);mesh.rotation.y=heading;
    mesh.scale.setScalar(scale);group.add(mesh);
  }
  put('呉中央桟橋ターミナル',ferryHall(),terminal[1],terminal[2],-.722);
  for(const [x,z,a,b] of [[-654635,112118,-654689,112168],[-654594,112157,-654657,112204]]){
    put('旅客桟橋',dock(Math.hypot(a-x,b-z)),(x+a)/2,(z+b)/2,Math.atan2(a-x,b-z),0);
  }
  const crane=shipyardCrane();
  for(const [x,z,h,k] of [[-654983,112892,2.88,.96],[-654928,112821,2.4,1.10],[-654893,112770,2.95,.91],[-654781,112717,1.26,.83],[-654886,113090,4.0,.98]])
    put('造船クレーン（景観）',crane,x,z,h,ground(x,z),k);
  put('港湾倉庫の採光屋根',hallRoof(),-654779,112772,-.710,ground(-654779,112772)+13);
  scene.add(group);
  const keys=['Hall','Pier0','Pier1','Crane','Crane','Crane','Crane','Crane','Roof'];
  siteForms(group,'kure',group.children.map((mesh,i)=>({mesh,key:keys[i]})));
  return group;
}
