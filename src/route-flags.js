import {portForm} from './pier-parts.js';
import {selfIntent,contactIntent} from './route-signal-plan.js';
import {paintHoist} from './route-flag-paint.js';
import {drawOwnDress} from './full-dress.js';

// Body geometry and signal textures are reused across contacts. No render
// objects or live AIS references are retained on the replay state.
const rigs=new WeakMap(),pilots=new WeakMap(),tops=new WeakMap(),materials=new Map();
let cloth,pilotCloth,rod,aluminium;
// Estimated cloth width in world metres. Both near and distant meshes use
// actual ship dimensions. The small HUD symbols provide legibility at range.
export function signalWidth({length,beam}){
  const breadth=beam>0?beam:8;
  const loa=length>0?length:breadth*6;
  return Math.max(.28,Math.min(1.5,.24+.0045*loa,.12*breadth));
}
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
  if(flags==='H'&&!pilotCloth){
    // The CPU fallback cannot sample a canvas. Give the two halves their
    // own vertices so it also shows the white hoist and red fly in one draw.
    pilotCloth=new T.PlaneGeometry(1,1,2,1).toNonIndexed();
    const red=new T.Color(0xed1935),rgb=[];
    for(let i=0;i<6;i++)rgb.push(1,1,1);
    for(let i=0;i<6;i++)rgb.push(red.r,red.g,red.b);
    pilotCloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    materials.set(flags,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  }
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
  const width=signalWidth(body.userData);
  const rig=new T.Group();
  rig.name=store===pilots?'pilotHoist':'routeHoist';
  rig.position.set(x,y,z);
  rig.scale.setScalar(width);
  rod??=portForm(T,'Steel');
  aluminium??=new T.MeshStandardMaterial({color:0xb9c5cb});
  const yard=new T.Mesh(rod,aluminium);
  yard.scale.set(1.35,.025,.025);
  yard.position.set(.48,-.13,0);
  const line=new T.Mesh(rod,aluminium);
  line.scale.set(.012,1,.012);
  line.position.x=1.12;
  rig.add(yard,line);
  cloth??=new T.PlaneGeometry();
  if(store===pilots)rig.rotation.y=Math.PI;
  body.add(rig);store.set(body,rig);
  return rig;
}
function hoist(T,body,row,time,day,store=rigs,drop=0){
  let rig=store.get(body);
  if(!row){if(rig)rig.visible=false;return;}
  if(!rig)rig=makeRig(T,body,store);
  rig.visible=true;
  const flags=row.flags;
  if(rig.userData.flags!==flags||rig.userData.drop!==drop){
    rig.userData.flags=flags;
    rig.userData.drop=drop;
    const material=textile(T,flags);
    if(!rig.children[2])rig.add(new T.Mesh(store===pilots?pilotCloth:cloth,material));
    const fabric=rig.children[2],height=flags.length*.75;
    fabric.material=material;
    const line=rig.children[1];
    line.scale.y=drop+height+.1;
    line.position.y=-.13-line.scale.y/2;
    fabric.position.y=-.17-drop-height/2;
    fabric.scale.set(1,height,1);
  }
  // Stream both hoists aft. Opposed yards and a staggered drop keep the
  // white/red halves of H readable broadside without a camera-facing sprite.
  const angle=(store===pilots?1:-1)*(1.03+.09*Math.sin(2.8*time)+.06*Math.sin(5.2*time));
  const clothPanel=rig.children[2];
  // Basic materials preserve the signal colours but must not glow at night.
  clothPanel.material.color.setScalar(.035+.84*day);
  clothPanel.rotation.y=angle;
  clothPanel.position.x=1.12+.5*Math.cos(angle);
  clothPanel.position.z=-.5*Math.sin(angle);
}

export function drawRouteFlags(T,sim,groups,day,bow,near=sim.traffic){
  const b=sim.own;
  const own=groups.get('own-'+b.spec.model);
  if(own?.visible){
    drawOwnDress(T,own,sim,day,bow);
    const intent=sim.showIntentFlag?(sim.portHoist??selfIntent(sim).row):null;
    hoist(T,own,day>=.5&&!bow&&!sim.cover?intent:null,sim.time,day,rigs,sim.pilotStation ? .9 : 0);
    // H is a separate hoist. Appending H to a route signal changes its meaning.
    hoist(T,own,sim.pilotStation&&!bow&&!sim.cover?{flags:'H'}:null,sim.time,day,pilots);
  }
  for(const t of near){
    const body=groups.get(t.id);
    if(!body?.visible)continue;
    const close=(t.x-b.x)**2+(t.z-b.z)**2<2500**2;
    hoist(T,body,day>=.5&&close&&!sim.cover?contactIntent(t):null,sim.time,day);
  }
}

