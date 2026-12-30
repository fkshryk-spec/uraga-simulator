// Tokyo Big Sight, Ariake. The footprint and roof reference points are from
// PLATEAU Tokyo 2020, processed via indigo-lab (CC BY 4.0). See docs/ariake-halls.md.
import * as T from '../vendor/three.module.min.js';
import {installLandmark} from './landmark-model.js';
import {project} from './coordinates.js';
import {portPaint} from './paint.js';

const center=project(139.7940769,35.6297838);
const yaw=Math.atan2(553,833),cs=Math.cos(yaw),sn=Math.sin(yaw);
export function inAriakeHalls(x,z){
  const dx=x-center.x,dz=z-center.z,u=dx*cs-dz*sn,v=dx*sn+dz*cs;
  return (u>-110&&u<96&&v>-119&&v<62) ||
         (u>-97&&u<127&&v>52&&v<225) ||
         (u>-117&&u<2&&v>=225&&v<449) ||
         (u>=96&&u<233&&v>-114&&v<30) ||
         (u>=233&&u<561&&v>-126&&v<128) ||
         (u>=561&&u<702&&v>-136&&v<88&&u+.62*v<639);
}

const ivory=0xece8de,pearl=0xd3d8d8,ti=0xc7c2b8,stone=0xb9afa1,steel=0x859299,
  glass=0x4c798c,sky=0x78a6b6,blue=0x34556a,slate=0x435263,dark=0x293c45;
const both=[-1,1];

function kit(group){
  const pieces=[],verts=[],colors=[];
  const axis=new T.Vector3(0,1,0),q=new T.Quaternion(),p=new T.Vector3(),dir=new T.Vector3(),s=new T.Vector3();
  const col=new T.Color();
  const store=c=>pieces.push([new T.Matrix4().compose(p,q,s),c]);
  function box(x,y,z,w,h,d,c,a=0){
    p.set(x,y,z);q.setFromAxisAngle(axis,a);s.set(w,h,d);store(c);
  }
  function beam(a,b,width,c,depth=width){
    p.fromArray(a);dir.fromArray(b).sub(p);
    p.addScaledVector(dir,.5);s.set(width,dir.length(),depth);q.setFromUnitVectors(axis,dir.normalize());store(c);
  }
  function face(a,b,c,color,d){
    portPaint(col.setHex(color));
    verts.push(...a,...b,...c);
    if(d)verts.push(...a,...c,...d);
    for(let i=0;i<(d?6:3);i++)colors.push(col.r,col.g,col.b);
  }
  function finish(){
    const g=new T.BoxGeometry(),shades=[];
    for(let i=0;i<g.attributes.position.count;i++){
      const y=g.attributes.normal.getY(i),k=y<-.5?.63:y>.5?1:.9+g.attributes.position.getY(i)*.18;
      shades.push(k,k,k);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const cells=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),pieces.length);
    pieces.forEach(([m,c],i)=>{cells.setMatrixAt(i,m);cells.setColorAt(i,portPaint(col.setHex(c)));});
    const shell=new T.BufferGeometry();
    shell.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    shell.computeVertexNormals();
    const panels=new T.Mesh(shell,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    for(const mesh of [cells,panels]){
      mesh.name=group.name;mesh.layers.enable(12);group.add(mesh);
    }
  }
  return {box,beam,face,finish};
}

// A four-sided, tapered wall with sloping panel joints on the four faces.
function tower({box,beam,face}){
  box(0,3,-8,95,10,101,stone);
  box(0,8,-8,97,1.6,103,pearl);
  box(0,15.4,0,95,13.3,23,glass);
  box(0,22.2,0,97,.75,25,steel);
  box(0,22.8,0,87,.7,12,sky);
  for(let i=-9;i<=9;i++)box(4.6*i,23.2,0,.55,.68,14,pearl);
  for(const side of both){
    // Stone parapets, raised entries and projecting deck edges.
    box(side*45,8.9,0,6,1.1,58,stone);
    box(side*45,9.5,0,6.6,.35,59,ivory);
    box(side*38,10.3,side*19,11,3.9,11,blue);
    box(side*38,12.4,side*19,12.5,.8,12.5,pearl);
    for(let n=-6;n<=6;n++)box(side*46,5.4,6*n,3,4.6,5.35,steel);
    for(const h of [10,14,18,22])box(0,h,side*11.6,95,.64,.84,pearl);
    for(let i=-9;i<=9;i++)box(i*4.9,16,side*11.8,.48,12,.58,steel);
    // Recessed lifts, glazing between each pair of inverted masses.
    box(0,39,side*25.5,34,24,3.5,blue);
    box(side*25.5,39,0,3.5,24,34,blue);
    for(let j=-3;j<=3;j++){
      box(j*4,39,side*27.4,.42,23,.52,steel);
      box(side*27.4,39,j*4,.52,23,.42,steel);
    }
    for(const h of [28,34,40,46,51]){
      box(0,h,side*27.5,33,.6,.51,ivory);
      box(side*27.5,h,0,.51,.6,33,ivory);
    }
    for(let k=0;k<6;k++){
      const y=30.1+k*3.5, tint=[0x3f6175,0x45697b,0x577e91,0x59798c,0x7190a0,0x7a97a4][k];
      box(0,y,side*27.28,31,3.2,.18,tint);
      box(side*27.28,y,0,.18,3.2,31,tint);
    }
    for(const z of [-9,9]){
      beam([side*16,16,z],[side*-18,36,z],2.9,slate);
      beam([side*16,17.7,z],[side*-18,37.7,z],.52,pearl);
    }
  }
  box(0,41,0,49,24,49,dark);
  for(const i of both)for(const j of both){
    const x=23.5*i,z=23.5*j;
    box(x,19,z,11.6,25,11.6,ti);
    for(const side of both){
      box(x+side*4.9,19,z,1.9,24,12.7,pearl);
      box(x,19,z+side*5.96,5.5,24,.68,slate);
      box(x+side*5.93,19,z,.7,24,6,steel);
    }
    for(const h of [10,14,18,22,26]){
      box(x,h,z,13.15,.77,13.15,steel);
      box(x,h+.57,z,13.32,.44,13.32,pearl);
    }
    for(const k of [-2,0,2]){
      box(x+k,18,z+j*6.32,.5,20,.28,pearl);
      box(x+i*6.32,18,z+k,.28,20,.5,pearl);
    }
    box(x,27.5,z,14,1.5,14,slate);
    for(let n=0;n<4;n++){
      const u=[1,0,-1,0][n],v=[0,1,0,-1][n];
      const pt=(f,t,off=0)=>[x+u*f+v*(5.95+17.25*t+off),28+23*t,z+v*f-u*(5.95+17.25*t+off)];
      const edge=(k,t)=>pt(k*(5.95+17.25*t),t);
      // Slight changes across the titanium faces and a large diagonal lattice.
      for(let k=0;k<4;k++){
        const a=k/4,b=(k+1)/4;
        face(edge(-1,a),edge(1,a),edge(1,b),[0xb3aaa0,0xd2c6af,0xdccfb9,0xe6dac5][k],edge(-1,b));
        const f=5.95+17.25*a;
        beam(pt(-f,a,.32),pt(f,a,.32),.32,0x8a8278);
      }
      for(const side of both){
        if(side===1)beam(edge(side,0),edge(side,1),.85,ivory);
        for(const k of [0,1,2,3]){
          const t=k/4;
          beam(pt(-side*(5.95+17.25*t),t,.42),pt(side*(11.3-34.5*t),1,.42),.43,0x8d8377);
        }
        beam(pt(0,0,.42),pt(side*17.25,1,.42),.43,0x8d8377);
      }
      beam(edge(-1,1),edge(1,1),1.25,ivory);
    }
    box(x,51.1,z,46.9,1.15,46.9,0x9b9d9c);
    box(x,52.15,z,39,1.2,38,ti);
    for(const h of [53.3,55,56.7,58.4])box(x,h,z,8.6,.6,8.6,steel);
    for(let k=0;k<4;k++){
      box(x+i*12,53.1,z+j*(11-6*k),9,.8,3.5,pearl);
      box(x+i*12,53.65,z+j*(11-6*k),8.5,.4,2.7,steel);
    }
    box(x,56.2,z,8.1,9,8.1,pearl);
    box(x,60.2,z,8.9,1,8.9,steel);
    box(x,61.2,z,8,1.1,8,ivory);
  }
  // Four triangular glazed pediments and diamond-shaped central roof.
  box(0,54,0,53.5,5.6,53.5,steel);
  box(0,57.1,0,30,3.3,30,pearl,Math.PI/4);
  for(let n=0;n<4;n++){
    const u=[1,0,-1,0][n],v=[0,1,0,-1][n];
    const a=[u*46,51.5,v*46],b=[u*27-v*18,52,v*27+u*18],c=[u*27+v*18,52,v*27-u*18],k=[u*27,56,v*27];
    face(a,b,k,sky);face(a,k,c,glass);
    for(const t of [.22,.44,.66]){
      const along=p=>p.map((v,i)=>v+(a[i]-v)*t);
      beam(along(b),along(k),.62,pearl);beam(along(c),along(k),.62,pearl);
    }
    beam(a,k,.88,ivory);beam(a,b,.92,pearl);beam(a,c,.92,pearl);
    beam(b,k,.76,pearl);beam(k,c,.76,pearl);
  }
}

function gallery({box},x,z,w,d,h,roof=pearl){
  box(x,h*.5,z,w,h,d,blue);
  box(x,h-.7,z,w+2,1.6,d+2,roof);
  box(x,h+.25,z,w-1,.52,d-1,steel);
  box(x,h+.62,z,w-3,.3,d-3,ti);
  box(x,4,z,w+1,8,d+1,stone);
  for(const i of both){
    for(let y=9;y<h-1;y+=4.5){
      box(x,y,z+i*d*.5,w,.76,1.7,steel);
      box(x+i*w*.5,y,z,1.7,.76,d,steel);
    }
    const n=Math.floor(w/10),m=Math.floor(d/10);
    for(let j=0;j<=n;j++)box(x-w/2+w*j/n,h*.5,z+i*d*.5,.76,h,1.4,ivory);
    for(let j=0;j<=m;j++)box(x+i*w*.5,h*.5,z-d/2+d*j/m,1.4,h,.76,ivory);
  }
}

// Recessed lower doors, grouped lights and exterior fins visible from the water.
function frontage({box},x,z,length,height,count){
  const width=length/count;
  for(let i=0;i<count;i++){
    const v=z-length/2+width*(i+.5);
    for(const j of [-1,0,1]){
      const pane=v+j*width/3;
      const tint=[0x5f8794,0x788e9a,0x5e8397,0x506e83,0x7996a1][(i*7+j+5)%5];
      box(x-.22,12.3,pane,.36,height-9.6,width/3-.31,tint);
      box(x-.51,12.3,pane,.36,.36,width/3,steel);
    }
    box(x-.36,5.45,v,.55,5.12,width-1.3,i%3===1?slate:glass);
    box(x-.89,6,v,.88,.4,width-.75,pearl);
    box(x-.71,5.6,v,.38,4.9,.43,ivory);
    box(x-1.3,9.4,v,2.8,.52,width-.42,pearl);
    box(x-1.3,8.8,v,2.8,.5,width-.76,slate);
    for(const side of both)box(x-1.15,height/2,v+side*(width/2-.4),1.7,height,.58,pearl);
  }
  box(x-1.35,height-1.9,z,1.8,1.35,length,ivory);
  box(x-1.4,height-2.7,z,1.56,.32,length,slate);
  box(x-1.8,1.9,z,5,2.2,length+2,stone);
}

// Capped hips repeat in different rhythms on the three blocks.
function hip({box,beam,face},x,z,width,depth,h,rise,glazed=false){
  const a=width/2,b=depth/2;
  const rim=[[x-a,h,z-b],[x+a,h,z-b],[x+a,h,z+b],[x-a,h,z+b]];
  const top=rim.map(([u,y,v])=>[x+.3*(u-x),y+rise,z+.3*(v-z)]);
  for(let k=0;k<4;k++){
    const j=(k+1)%4;
    face(rim[k],rim[j],top[j],glazed?[glass,sky,glass,sky][k]:[ti,pearl,ivory,0xc4cacb][k],top[k]);
    beam(rim[k],top[k],.87,glazed?ivory:steel);
    beam(rim[k],rim[j],.92,steel);
    for(let i=1;i<7;i++){
      const at=(p,q)=>p.map((v,j)=>v+(q[j]-v)*i/7+(j===1?.28:0));
      beam(at(rim[k],rim[j]),at(top[k],top[j]),.48,glazed?pearl:steel);
    }
  }
  box(x,h+rise,z,width*.32,.9,depth*.32,glazed?glass:pearl);
  for(let j=-2;j<=2;j++)box(x+j*width*.062,h+rise+.55,z,.46,.54,depth*.32,glazed?pearl:steel);
}
function walkway({box},x,z,x2,z2,w,top){
  const dx=x2-x,dz=z2-z,len=Math.hypot(dx,dz),a=-Math.atan2(dz,dx);
  const u=(x+x2)/2,v=(z+z2)/2;
  box(u,top-3.8,v,len,6.8,w,glass,a);
  box(u,top-7,v,len,1.6,w+1.7,steel,a);
  box(u,top-.45,v,len,.96,w+2.5,ivory,a);
  const count=Math.ceil(len/9);
  for(let i=1;i<count;i++){
    const x0=x+dx*i/count,z0=z+dz*i/count;
    box(x0,top-3.8,z0,.62,7,w+1.3,pearl,a);
    if(i%3===0)box(x0,(top-7)/2,z0,2,top-7,5,steel,a);
  }
}
function plaza(p){
  const {box,beam}=p;
  box(0,2.5,-80,94,9,73,stone);
  box(0,7.1,-80,94,.8,73,pearl);
  for(const i of both){
    box(i*43,8,-78,6,1.5,78,ivory);
    for(let j=0;j<5;j++){
      const z=-54-j*13.7;
      box(i*36,8,z,9,1.35,9,steel);
      box(i*36,8.6,z,7,1.1,7,0x546f4e);
    }
    beam([0,7.6,-51],[39*i,7.6,-90],1.8,steel);
    beam([0,7.6,-113],[32*i,7.6,-81],1.8,steel);
  }
  box(0,7.66,-82,19,.37,19,stone,Math.PI/4);
  box(0,7.95,-82,13,.36,13,steel,Math.PI/4);
  gallery(p,-67,0,40,24,20);
  frontage(p,-87,0,24,20,3);
  box(-66,21.3,0,38,1,13,sky);
  for(let j=0;j<10;j++)box(-85+4*j,21.95,0,.54,.73,14.2,pearl);
  // A covered landing and the pair of access flights to the plaza.
  box(-88,9.4,0,14,1.15,24,ivory);
  for(let k=0;k<12;k++)box(-94-k,8.57-.52*k,0,1.12,1.3,16,ti);
  for(const i of both){
    beam([-94,9.6,i*8],[-105,4.2,i*8],1.25,pearl);
    box(-88,12,i*8,1.62,10,1.67,steel);
    box(-88,14.2,i*7,8,.98,13,ivory);
    box(-90,13.6,i*7,4,.45,12,steel);
  }
  gallery(p,90,0,86,25,20);
  gallery(p,68,-48,40,46,14);
  walkway(p,101,-17,163,-83,28,15);
  walkway(p,157,-67,251,-10,15,13);
  walkway(p,242,-14,230,14,18,14);
  walkway(p,75,19,18,75,17,16);
  walkway(p,-17,36,-21,91,18,15);
  for(let i=-2;i<=2;i++)hip(p,126+13*i,-46-13*i,18,18,15,2,true);
}

function west(p){
  const {box}=p;
  // The western roof terrace wraps around an L of five skylights and the atrium.
  box(7,7.8,144,190,18,158,ti);
  gallery(p,-65,136,55,141,18,stone);
  frontage(p,-92.5,136,141,18,14);
  gallery(p,101,142,18,146,17);
  gallery(p,20,213,178,21,18);
  gallery(p,0,112,51,52,26);
  hip(p,0,112,54,54,26,2,true);
  for(const [x,z] of [[68,90],[68,135],[68,180],[23,180],[-22,180]]){
    box(x,21,z,49,15,49,pearl);
    hip(p,x,z,44,44,28.6,3.3,true);
  }
  box(20,22,149,48,14,17,pearl);
  box(34,22,110,18,14,80,pearl);
  box(-65,18.85,136,51,.3,137,stone);
  for(let i=-1;i<=1;i++)box(-65,19.2,135+i*40,50,.45,.64,pearl);
  for(let i=-7;i<=7;i++)box(-91.5,19.6,136+i*9.9,.62,2.2,.62,pearl);
  box(-91.5,20.7,136,.75,.54,140,pearl);
  for(let i=0;i<7;i++){
    const z=80+18*i;
    box(-41,20.2,z,5,3,12,pearl);
    box(-41,21.8,z,3.75,.54,10.8,steel);
    box(-42,23.1,z,1,1,8,pearl);
  }
  for(let i=-1;i<=1;i++){
    const z=136+50.35*i;
    box(-95.8,4.1,z,5.6,7.7,14.4,blue);
    box(-97.4,8.1,z,9.4,.99,15.6,ivory);
    box(-98.7,6.9,z,1,1.4,13,0x367283);
    box(-99.4,6.9,z-4,.4,.49,2,ivory);
    for(const j of both){
      box(-99,4.8,z+j*6.1,1.1,6,1.1,ivory);
      box(-99,2.2,z+j*18.4,4,1.35,11,stone);
      box(-99,3.4,z+j*18.4,3.3,1.6,10.4,0x536d47);
      for(let m=-1;m<=1;m++)box(-99,4.4+.36*j*m,z+j*18.4+m*3,2.9,1.1,2.9,m===1?0x486942:0x62854b,.16*m);
    }
  }
  walkway(p,-15,207,-15,255,13,14);
  walkway(p,-68,209,-68,265,19,15);
}

function south(p){
  const {box,beam}=p;
  // South halls. Recessed two-storey glazing behind the western colonnade.
  gallery(p,-58,333,79,146,35);
  gallery(p,-58,425,77,28,28);
  box(-12,9,334,11,18,171,ti);
  box(-58,11,330,76,20,151,stone);
  box(-58,24.1,330,75,12,145,ivory);
  for(let k=0;k<2;k++){
    const z=297.5+k*71.5;
    hip(p,-58,z,72,71,35,4.1);
    for(const i of both){
      const x=-58+i*39;
      box(x,23.5,z,1.5,13,69,0xe1e2dc);
      for(let m=-2;m<=2;m++)box(x,23.5,z+12*m,.54,13,1.1,steel);
      box(x,9,z,1.4,5,68,blue);
    }
  }
  box(-105,12.9,332,15,1.2,182,ivory);
  box(-105,23.7,332,15,1.2,174,pearl);
  for(let j=0;j<12;j++){
    const z=250+15*j;
    box(-109,12,z,1.6,24,1.65,ivory);
    beam([-109,22,z],[-109,14,z+13],1.2,steel);
  }
  box(-58,29.1,425,58,2.2,15,steel);
  for(const i of both)box(-58+i*14,30.8,425,19,1.4,9,pearl);
}

function east(p){
  const {box,face,beam}=p;
  gallery(p,397,0,282,28,21);
  for(const i of both){
    const z=i*67;
    for(let k=0;k<3;k++){
      const x=(i<0?325:280)+90*k;
      box(x,10,z,89.6,22,88,ti);
      hip(p,x,z,89,88,21.3,7);
      for(const j of both){
        box(x+j*22,7.8,z+49*i,35,15,11,pearl);
        box(x+j*22,6,z+55*i,17,11,1.1,slate);
      }
      box(x,17,z+44*i,88,3.7,1,blue);
      box(x,17,z+47*i,89,1,7,ivory);
    }
  }
  // The later East 7/8 annex ends in an oblique wall on the seaward side.
  const ring=[[578,-132],[700,-132],[700,-106],[588,75],[542,75],[578,-36]];
  const point=([x,z],y)=>[x,y,z];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    face(point(a,0),point(b,0),point(b,19),ti,point(a,19));
    face(point(a,19),point(b,19),[611,20,-45],pearl);
    beam(point(a,16),point(b,16),2.4,steel);
  }
  gallery(p,552,81,33,11,14);
}

// Shared metric plan for the Blender exporter and the offline fallback.
export function drawHallPlan(p){
  plaza(p);tower(p);west(p);south(p);east(p);
}
export function createAriakeHalls(scene,daylight){
  const group=new T.Group();
  group.name='東京ビッグサイト';
  group.position.set(center.x,2.2,center.z);group.rotation.y=yaw;
  const p=kit(group);
  drawHallPlan(p);p.finish();
  scene.add(group);
  if(typeof ARIAKE_GLB!=='undefined'){
    const [beams,panels]=group.children;
    installLandmark(scene,ARIAKE_GLB,[{key:'Halls',mesh:panels,drop:[beams]}]);
  }
  return group;
}
