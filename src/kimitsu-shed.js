// GSI roof footprint and references in KISARAZU.md. Scenery only.
// Local x points inland. The boat slot runs the length of the shed along z.
import * as T from '../vendor/three.module.min.js';
import {project} from './coordinates.js';
import {wharfRoof} from './kisarazu.js';
import {portPaint} from './paint.js';

const corners=wharfRoof.map(p=>project(...p)),[a,b,c,d]=corners;
const x0=(a.x+b.x+c.x+d.x)/4,z0=(a.z+b.z+c.z+d.z)/4;
const angle=Math.atan2(b.z-a.z+c.z-d.z,b.x-a.x+c.x-d.x);
const cs=Math.cos(angle),sn=Math.sin(angle);
const halfWidth=Math.hypot(b.x-a.x+c.x-d.x,b.z-a.z+c.z-d.z)/4;
const halfLength=Math.hypot(d.x-a.x+c.x-b.x,d.z-a.z+c.z-b.z)/4;
export function shedOccupied(x,z){
  const dx=x-x0,dz=z-z0;
  if(Math.abs(dx)>110||Math.abs(dz)>110)return false;
  return Math.abs(dx*cs+dz*sn)<halfWidth+25&&Math.abs(dz*cs-dx*sn)<halfLength+24;
}

// Trim the list of draw calls to two instanced batches. All parts are
// opaque and have physical thickness, including the ribs and window frames.
function build(group){
  const batches=[[],[]],pose=new T.Object3D(),colour=new T.Color();
  const pale=0xc9beaa,green=0x79a992,trim=0xd6cfb9,steel=0x616f70;
  const concrete=0x898983,shadow=0x384144,coal=0x292e30,ochre=0xd99339;
  function box(x,y,z,w,h,l,color,tilt=0,yaw=0,round=false){
    pose.position.set(x,y,z);
    pose.scale.set(w,h,l);
    pose.rotation.set(0,-yaw,tilt,'YXZ');
    pose.updateMatrix();
    batches[+round].push([pose.matrix.clone(),color]);
  }
  function post(x,y,z,w,h,color){box(x,y,z,w,h,w,color,0,0,true);}
  function beam(x1,y1,x2,y2,z,t,color,depth=t){
    box((x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),t,depth,color,Math.atan2(y2-y1,x2-x1));
  }
  const w=halfWidth,l=halfLength;
  const roof=x=>30.6-Math.abs(x)*.125;
  // Low gabled roof. The pale upper sheet over the loading lane is raised
  // clear of the main sheet. Offset the ridge trim and rain gutters, too.
  for(const side of [-1,1]){
    beam(0,roof(0),side*w,roof(w),0,.62,0x86867c,2*l);
    for(let k=-4;k<=4;k++){
      const z=k*(l-.52)/4;
      beam(0,roof(0)-.95,side*(w-.55),roof(w)-.98,z,1.46,steel,.48);
      box(side*(w-1.05),14.7,z,.75,24.6,.78,0x626963);
      box(side*(w-1.05),4.05,z,.93,3.05,1.12,shadow);
    }
    box(side*w,roof(w)-.38,0,.54,.75,2*l+.8,steel);
  }
  box(0,30.91,0,.7,.45,2*l+.26,0x99988a);
  beam(-w+2,roof(w-2)+.65,-4,roof(4)+.65,1.6,.56,0xdddcd4,40);
  // Seaward cladding, cream below the green fascia. The opposite wall
  // overlooks the land-side apron. Both ship entrances stay open.
  for(const side of [-1,1]){
    const x=(w-.46)*side;
    box(x,9.03,0,.72,12.94,2*l-.12,pale);
    box(x,21.13,0,.74,11.26,2*l-.12,green);
    box(side*(w+.03),23.3,0,.37,1.78,2*l,0xbec1b8);
    for(let i=-15;i<=15;i++){
      const z=(l-1)*i/15;
      box(side*(w+.045),14.42,z,.23,23.4,.145,i%4?0xafa997:trim);
    }
    box(side*(w+.05),2.92,0,.36,.77,2*l,steel);
    // Loading-side gables follow the roof pitch. The steel portal header
    // bridges the ship lane; the overland section has an open service bay.
    const z=side*(l-.54);
    box(-14.2,22.77,z,23.6,7.8,.81,green);
    box(11.8,21.08,z,28.4,11.18,.81,green);
    box(11.8,11.82,z,28.3,7.3,.82,pale);
    for(let i=0;i<24;i++){
      const u=(i-11.5)*(w-.3)/12,h=roof(u)-26.4;
      box(u,26.59+h/2,z,(w-.3)/12,h,.79,green);
    }
    for(const x of [-22.6,-14.3,-6]){
      box(x,24.8,side*l,2.16,1.96,.5,trim);
      box(x,24.8,side*(l+.24),1.88,1.72,.28,0x293d45);
      box(x,24.8,side*(l+.4),.17,1.82,.18,0x97a59e);
    }
    box(-14.15,18.93,z,23.55,.72,1.46,shadow);
    box(11.8,8.26,z,28.1,.6,1.15,steel);
    for(const x of [-25.55,-2.56,25.57]){
      box(x,10.67,z,1.14,16.5,1.51,0x918d79);
      for(let k=0;k<4;k++)box(x,3.42+1.12*k,side*(l+.23),1.19,.54,.28,ochre);
    }
    for(const x of [4.4,11.6,18.8])box(x,5.48,z,.57,5.8,.74,steel);
  }
  // Interior crane runway, bracing, bridge and trolley. Clear below the
  // headers. Avoid a false solid wall across the water.
  for(const x of [-23.55,-3.95]){
    box(x,19.93,0,1.06,1.4,2*l-.8,shadow);
    box(x,20.7,0,.72,.28,2*l-.55,steel);
  }
  for(let k=-3;k<=3;k++){
    const z=(l-.52)*k/4;
    box(0,23.45,z,51.6,.52,.4,steel);
    for(let j=-6;j<6;j++){
      const x=j*4.18;
      beam(x,j%2?23.45:roof(x)-1.57,x+4.18,j%2?roof(x+4.18)-1.57:23.45,z,.31,steel);
    }
    box(-2.56,12.97,z,.85,21.02,.82,steel);
  }
  for(const z of [-10,-6.5])box(-13.8,21.64,z,21.3,1.58,.87,ochre);
  box(-9,22.84,-8.25,5.3,1.12,5.4,0x896435);
  box(-5.6,19.28,-8.25,2.56,2.45,3.09,ochre);
  box(-5.6,19.7,-8.25,2.67,1.1,3.24,0x32454e);
  // Outer wall on piles, with a narrow walk instead of a solid platform.
  box(-w+.77,2.24,0,2.93,1.03,2*l+18,concrete);
  for(let k=-5;k<=5;k++){
    const z=(l+7)*k/5;
    post(-w+.77,-.72,z,1.63,5.63,shadow);
    box(-w-.78,1.24,z,.52,2.29,1.65,coal);
  }
  for(const s of [-1,1])post(-w+.77,.11,s*(l+10),3.77,5.24,concrete);
  // Straight segments of the simulator shoreline, with the slight bend
  // just north of the shed preserved. Keep the coping against the land.
  function apron(x1,z1,x2,z2){
    const len=Math.hypot(x2-x1,z2-z1),yaw=Math.atan2(x1-x2,z2-z1);
    const at=(u,v)=>[x1+u*Math.cos(yaw)-v*Math.sin(yaw),z1+u*Math.sin(yaw)+v*Math.cos(yaw)];
    function block(u,v,y,w,h,d,col){
      const [x,z]=at(u,v);
      box(x,y,z,w,h,d,col,0,yaw);
    }
    block(5.78,len/2,1.12,11.88,3.44,len-.12,concrete);
    block(.33,len/2,2.72,1.2,.48,len-.08,0xb4ac98);
    block(-.19,len/2,.21,.23,.86,len,0x50605b);
    const n=Math.ceil(len/14);
    for(let i=0;i<n;i++){
      const v=len*(i+.5)/n;
      block(-.5,v,1.17,.76,2.64,1.95,coal);
      block(-.91,v,1.26,.29,1.81,1.28,shadow);
      for(const d of [-1,1])block(-.58,v+d*1.4,2.47,.66,.4,.85,0xefbe55);
      if(i%3===1){
        for(const dir of [-1,1])block(-.44,v+5+dir*.38,1.73,.2,3.71,.14,ochre);
        for(let j=0;j<7;j++)block(-.44,v+5,.18+j*.47,.18,.13,.8,steel);
      }
      if(i%2)continue;
      const [x,z]=at(1.46,v);
      block(1.46,v,2.95,1.4,.34,1.84,steel);
      post(x,3.41,z,.8,.79,coal);
      post(x,3.86,z,1.16,.27,coal);
    }
  }
  apron(-5.3,-567.9,-3.2,-52.2);
  apron(-3.2,-52.2,-.7,155);
  // A few dark stacks are visible through the landside service opening.
  for(let i=0;i<4;i++)box(13,3.48+i*.64,7.65,8.62,.53,22.6,0x66534b);
  const material=new T.MeshLambertMaterial();
  batches.forEach((rows,i)=>{
    const geometry=i?new T.CylinderGeometry(.5,.5,1,12):new T.BoxGeometry();
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([matrix,color],j)=>{
      mesh.setMatrixAt(j,matrix);
      mesh.setColorAt(j,portPaint(colour.setHex(color)));
    });
    mesh.name=group.name;
    mesh.layers.enable(12);
    group.add(mesh);
  });
}

export function kimitsuShed(scene){
  const root=new T.Group();
  root.name='木更津港・君津地区 全天候岸壁（概略）';
  root.rotation.y=-angle;
  root.position.set(x0,0,z0);
  root.visible=false;
  scene.add(root);
  return (sim,camera,day,offset,plan,low=false)=>{
    const near=Math.hypot(camera.position.x-x0,camera.position.z-z0)<(low?2600:4200);
    root.visible=near&&!plan&&!sim.cover&&(!sim.west||sim.west.geography?.mode==='bay');
    if(!root.visible)return;
    if(!root.children.length)build(root);
    root.position.y=-offset;
  };
}
