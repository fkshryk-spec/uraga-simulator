import {installSites,portForm} from './pier-parts.js';

// Local footprint of a simulated island pier. Use the same projected shoreline
// for the Blender pieces and for excluding unrelated streamed scenery.
export function islandFrame(chart,port){
  const [a,b]=port.taneQuay.map(p=>chart.toLocal(...p));
  const angle=Math.atan2(b.z-a.z,b.x-a.x);
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,tx=Math.cos(angle),tz=Math.sin(angle);
  const point=(u,v)=>({x:x+tx*u-tz*v,z:z+tz*u+tx*v});
  return {x,z,angle,point,inside(px,pz){
    const d=(px-x)*tx+(pz-z)*tz,r=(pz-z)*tx-(px-x)*tz;
    return Math.abs(d)<112&&r>=-3&&r<70;
  }};
}
// The rotations bring each source GLB's quay into an east-facing local frame.
// Offsets and scale are illustrative. The real berth layout is unverified.
export const islandModels={
  kagoshimaSouth:{asset:'kametoku',rotation:1.82450,x:-10,scale:1,apron:59,store:-68},
  nishinoomote:{asset:'wadomari',rotation:3.75867,x:9,scale:1,apron:-52,store:67},
  miyanouraYaku:{asset:'yoron',rotation:1.56052,x:-6,scale:1.08,apron:56,store:-62},
  anbo:{asset:'kametoku',rotation:1.82450,x:5,scale:.76,apron:-56,store:62},
  nishiFreight:{asset:'kametoku',rotation:1.82450,x:-5,scale:.86,apron:55,store:-67}
};
export function fitIslandPort(T,group,key,frame,land,material){
  const {rotation,x,scale,apron,store}=islandModels[key];
  const at=(u,v)=>{
    const p=frame.point(u,v);
    return Math.max(2.92,land?.ground(p.x,p.z)??2.1);
  };
  // Extract three components. The source port's other warehouses are elsewhere
  // and must never be placed on the water at the new site.
  const parts={Terminal:[x,35,scale],Quay:[0,7,.99],Store1:[store,38,.88]};
  for(const o of [...group.children]){
    const entry=parts[o.name];
    if(!entry){o.geometry?.dispose();group.remove(o);continue;}
    const [u,v,k]=entry,g=o.geometry;
    g.rotateY(rotation);
    g.computeBoundingBox();
    const p=g.boundingBox.getCenter(new T.Vector3());
    g.translate(-p.x,0,-p.z);
    o.scale.setScalar(k);
    o.position.set(u,o.name==='Quay'?2.92:at(u,v),v);
    o.receiveShadow=o.castShadow=true;
  }
  // The shared pier library provides the terminal canopy and waiting vehicles.
  const y=at(apron,37)+.16;
  const matrix=new T.Matrix4().makeRotationY(apron>0?0:Math.PI).setPosition(apron,y,37);
  installSites(group,new Map([[apron>0?'ferryApron0':'ferryApron1',[[matrix,0,0,0,0]]]]),T);
  const slab=new T.Mesh(portForm(T,'Plate',56,1,33),material);
  slab.position.set(apron,y-.51,37);
  slab.layers.enable(12);slab.receiveShadow=true;
  group.add(slab);
  group.rotation.y=-frame.angle;
}
