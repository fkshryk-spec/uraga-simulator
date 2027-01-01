import {fabric,flatPanel} from './flag-fabric.js';
import {dressKind,flagMaterial} from './full-dress.js';
import {foreign} from './passage-rules.js';

const runs=new WeakMap(),trimmed=new WeakMap(),shapes=new Map();
const native={
  escort:[10.22,75.36,1.12,1.41,72*48],
  escort161:[10.31,79.84,1.67,.67,48*32]
};

// Two original models carry a folded signal in the hull draw call. Filter
// the known cloth triangles only, never the staff, name, or other fittings.
// Share the original attributes; keep the source draw index immutable.
export function bareStaff(T,g,key){
  if(trimmed.has(g))return trimmed.get(g);
  const [top,z0,w,d,quads]=native[key];
  const p=g.attributes.position,index=g.index?.array,keep=[];
  const within=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
    const q=-p.getX(i)/w;
    // The binary model has millimetre-rounded positions.
    if(q<-.003||q>1.003)continue;
    const v=(top-.2*q-p.getY(i))/1.2;
    if(v<-.003||v>1.003)continue;
    const z=z0+d*q+.15*Math.sin(8*q+(key==='escort'?.74:.8)*v)*q;
    if(Math.abs(p.getZ(i)-z)<.004)within[i]=1;
  }
  const count=index?.length??p.count;
  for(let i=0;i<count;i+=3){
    const a=index?.[i]??i,b=index?.[i+1]??i+1,c=index?.[i+2]??i+2;
    if(!within[a]||!within[b]||!within[c])keep.push(a,b,c);
  }
  if(count-keep.length!==6*quads){trimmed.set(g,null);return null;}
  const out=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(g.attributes))out.setAttribute(name,attr);
  out.setIndex(keep);
  out.boundingSphere=g.boundingSphere;out.boundingBox=g.boundingBox;
  trimmed.set(g,out);trimmed.set(out,out);
  return out;
}

function panel(T,navy,close){
  const id=2*Number(navy)+Number(close);
  if(shapes.has(id))return shapes.get(id);
  const g=flatPanel(T,new T.PlaneGeometry(1,1,close?9:1,close?3:1));
  const uv=g.attributes.uv;
  // National and naval slots on the shared full-dress atlas.
  for(let i=0;i<uv.count;i++)uv.setXY(i,
    ((navy?6:5)+(3.5+121*uv.getX(i))/128)/8,(3.5+121*uv.getY(i))/640);
  shapes.set(id,g);
  return g;
}
function aftHeight(body,length){
  const mesh=body.children[0],p=mesh.geometry?.attributes.position;
  let deck=0;
  for(let i=0;p&&i<p.count;i++){
    if(p.getZ(i)*mesh.scale.z<length*.483||Math.abs(p.getX(i)*mesh.scale.x)>length*.052)continue;
    const y=p.getY(i)*mesh.scale.y;
    if(y<length*.115)deck=Math.max(deck,y);
  }
  return deck||Math.min(length*.044,9);
}
let pole,grey;
export function sternColours(T,body,sim,air,day,solid=true){
  const spec=sim.own.spec;
  let run=runs.get(body);
  const domestic=!foreign(sim.mode)&&!foreign(sim.own.chartKey)&&sim.mode!=='world';
  const kind=domestic&&dressKind(spec,true);
  // A representative domestic ensign, never infer nationality for AIS
  // contacts, overseas or historic ships, or the visitor's old launch.
  const key=spec.appearance??spec.model,navy=kind==='navy';
  if(!solid||!kind||spec.length<20||key==='liner1912'||!Number.isFinite(spec.length)){
    if(run)run.root.visible=false;
    return;
  }
  const mesh=body.children[0];
  if(!mesh)return;
  if(!run){
    const material=flagMaterial(T);
    if(!material)return;
    const motion=fabric(T,material),root=new T.Group();
    const cloth=new T.Mesh(panel(T,navy,false),motion.mat);
    root.name='sternColours';cloth.name='sternCloth';
    const staff=new T.Mesh(pole??=new T.CylinderGeometry(1,1,1,6),grey??=new T.MeshLambertMaterial({color:0xc0c6cc}));
    root.add(staff,cloth);body.add(root);
    run={motion,root,staff,cloth};runs.set(body,run);
  }
  const {motion,root,staff,cloth}=run;
  if(run.hull!==mesh.geometry||run.key!==key||!run.ready){
    run.ready=true;run.key=key;
    const flag=native[key];
    let y,z,width;
    if(flag){
      const filtered=bareStaff(T,mesh.geometry,key);
      if(!filtered){root.visible=false;run.hull=mesh.geometry;run.ready=false;return;}
      mesh.geometry=filtered;
      y=flag[0]*mesh.scale.y;z=flag[1]*mesh.scale.z;width=1.8;
    }else{
      width=Math.max(.5,Math.min(2.25,spec.length*.012));
      const deck=sim.visit?5:aftHeight(body,spec.length);
      y=deck+width*2.45;z=spec.length*.496;
      const base=deck*.63;
      staff.scale.set(.025*width,y+.1-base,.025*width);
      staff.position.set(0,(base+y+.1)/2,z);
    }
    staff.visible=!flag;
    cloth.scale.set(width,width/1.5,width);
    cloth.position.set(width/2,y-width/3,z);
    run.hull=mesh.geometry;
  }
  root.visible=!sim.cover&&air.range<2600;
  if(!root.visible)return;
  cloth.geometry=panel(T,navy,!!air.detail);
  motion.mat.color.setScalar(.035+.84*day);
  motion.update(air,1,1.5);
}
