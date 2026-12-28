import {selfIntent,contactIntent} from './route-signal-plan.js';
import {paintHoist} from './route-flag-paint.js';

// Body geometry and signal textures are reused across contacts. No render
// objects or live AIS references are retained on the replay state.
const rigs=new WeakMap(),pilots=new WeakMap(),tops=new WeakMap(),materials=new Map();
let cloth,rod,aluminium;
function peak(mesh){
  const g=mesh.geometry;
  let p=tops.get(g);
  if(!p){
    const a=g.getAttribute('position');
    let k=0;
    for(let i=1;i<a.count;i++)if(a.getY(i)>a.getY(k))k=i;
    p={x:a.getX(k),y:a.getY(k),z:a.getZ(k)};
    tops.set(g,p);
  }
  return [p.x*mesh.scale.x,p.y*mesh.scale.y,p.z*mesh.scale.z];
}
function textile(T,flags){
  if(!materials.has(flags)){
    const canvas=document.createElement('canvas');
    paintHoist(canvas,flags);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    materials.set(flags,new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,alphaTest:.33}));
  }
  return materials.get(flags);
}
function makeRig(T,body,store){
  const [x,y,z]=peak(body.children[0]);
  const width=Math.max(1.2,Math.min(5.7,body.userData.beam*.19));
  const rig=new T.Group();
  rig.name=store===pilots?'pilotHoist':'routeHoist';
  rig.position.set(x,y,z);
  rig.scale.setScalar(width);
  rod??=new T.BoxGeometry();
  aluminium??=new T.MeshStandardMaterial({color:0xb9c5cb});
  const yard=new T.Mesh(rod,aluminium);
  yard.scale.set(1.35,.025,.025);
  yard.position.set(.48,-.13,0);
  const line=new T.Mesh(rod,aluminium);
  line.scale.set(.012,2.42,.012);
  line.position.set(1.12,-1.34,0);
  rig.add(yard,line);
  cloth??=new T.PlaneGeometry();
  if(store===pilots){rig.rotation.y=Math.PI;rig.position.y+=width*.8;}
  body.add(rig);store.set(body,rig);
  return rig;
}
function hoist(T,body,row,time,store=rigs){
  let rig=store.get(body);
  if(!row){if(rig)rig.visible=false;return;}
  if(!rig)rig=makeRig(T,body,store);
  rig.visible=true;
  const flags=row.flags;
  if(rig.userData.flags!==flags){
    rig.userData.flags=flags;
    if(!rig.children[2])rig.add(new T.Mesh(cloth,textile(T,flags)));
    const fabric=rig.children[2],height=flags.length*.75;
    fabric.material=textile(T,flags);
    fabric.position.set(1.62,-.17-height/2,0);
    fabric.scale.set(1,height,1);
  }
  // Slight movement about the hoist. Its staff remains attached to the yard.
  const angle=-.45+.115*Math.sin(2.8*time)+.08*Math.sin(5.2*time);
  const clothPanel=rig.children[2];
  clothPanel.rotation.y=angle;
  clothPanel.position.x=1.12+.5*Math.cos(angle);
  clothPanel.position.z=-.5*Math.sin(angle);
}

export function drawRouteFlags(T,sim,groups,day,bow,near=sim.traffic){
  const b=sim.own;
  const own=groups.get('own-'+b.spec.model);
  if(own?.visible){
    hoist(T,own,day>=.5&&!bow&&!sim.cover?selfIntent(sim).row:null,sim.time);
    // H is a separate hoist. Appending H to a route signal changes its meaning.
    hoist(T,own,sim.pilotStation&&!bow&&!sim.cover?{flags:'H'}:null,sim.time,pilots);
  }
  for(const t of near){
    const body=groups.get(t.id);
    if(!body?.visible)continue;
    const close=(t.x-b.x)**2+(t.z-b.z)**2<2500**2;
    hoist(T,body,day>=.5&&close&&!sim.cover?contactIntent(t):null,sim.time);
  }
}

