import {portRound} from './pier-parts.js';
import * as T from 'three';
import {portPaint} from './paint.js';
import {project} from './coordinates.js';
import {fittingAt} from './equipment-points.js';

// Only public civilian cargo equipment. Dimensions and arrangement are
// illustrative. Headings for cranes point towards the water.
export function commercialQuays(equipment,group,frame,land,coast){
  const ivory=0xe5e0cd,steel=0x526675,blue=0x20678b,orange=0xc65b36,cement=0xbba390;
  const parts=[],vesselUpdates=[];
  function attach(item,reach){
    item.layers.enable(12);
    group.add(item);parts.push({item,reach});
  }
  function yard(p){
    const at=project(p.lon,p.lat);
    const rad=p.heading*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
    const onLand=(x,z)=>coast.inland(at.x+x*s+z*c,at.z-x*c+z*s);
    const crane=frame(at,p.heading,beam=>{
      if(p.kind==='container'){
        for(const z of [-9,9]){
          for(const x of [-15,15]){
            beam([x,-1,z],[x*.76,44,z],3,2.3,blue);
            beam([x-4,1,z],[x+4,1,z],3,3,steel);
          }
          beam([-12,44,z],[7,76,z],2,2,blue);
          beam([12,44,z],[7,76,z],2,2,ivory);
          beam([7,76,z],[69,45,z],.75,.75,ivory);
          beam([7,76,z],[-39,45,z],.75,.75,ivory);
          beam([-48,44,z],[75,44,z],3,2,blue);
          beam([-13,18,z],[12,18,z],2.3,2.3,blue);
          beam([-14,17,z],[12,43,z],1.5,1.5,blue);
        }
        beam([7,76,-10],[7,76,10],3,2,orange);
        beam([-31,48,-9],[-31,48,9],7,11,ivory);
        beam([29,42,-9],[29,42,9],3,4,ivory);
        for(const z of [-4,4])beam([29,42,z],[29,29,z],.28,.28,steel);
        beam([29,29,-5],[29,29,5],1,2,orange);
      }else{
        beam([0,-1,0],[0,14,0],6,7,steel);
        beam([-7,15,0],[4,15,0],5,7,orange);
        beam([-3,15,0],[0,34,0],2,2,ivory);
        beam([1,15,0],[34,32,0],2,2,orange);
        beam([0,34,0],[34,32,0],.6,.6,steel);
        beam([34,32,0],[34,16,0],.24,.24,steel);
      }
      if(p.kind==='container'){
        const colors=[0x944a3e,0x395e76,0x497675,0xd8c5ad,0x985538];
        for(let row=0;row<4;row++)for(let i=0;i<6;i++){
          const x=-47-18*row,z=13*(i-2.5);
          if(![-7,7].every(u=>[-6,6].every(v=>onLand(x+u,z+v))))continue;
          const h=4+2.5*((i*7+row)%4);
          beam([x,0,z],[x,h,z],12,10,colors[(i+row*2)%colors.length]);
        }
      }
    });
    crane.position.y=land.ground(at.x,at.z);
    if(p.kind==='container')fittingAt(crane,'CraneCab',29,39.25,6.35,Math.PI/2,.73,.81,.74);
    else fittingAt(crane,'CraneCab',2.6,17.94,1.63,Math.PI/2,.62,.62,.62);
    attach(crane,6000);
  }
  for(const p of equipment.cranes)yard(p);
  // Local coordinates keep circular walls smooth when the chart origin is
  // far from the simulator's first projection.
  function vessels(rows,grain){
    if(!rows.length)return;
    const origin=project(rows[0].lon,rows[0].lat);
    const forms=[],caps=[],centres=[];
    const reach=grain?7200:5200;
    const visible=new Uint8Array(rows.length).fill(1),batches=[];
    for(const p of rows){
      const {x,z}=project(p.lon,p.lat),ground=land.ground(x,z);
      centres.push({x,z});
      const dx=x-origin.x,dz=z-origin.z,r=p.diameter/2,h=p.height;
      forms.push([dx,ground+h/2-1,dz,r,h+2,grain?0xd5c5a4:ivory]);
      forms.push([dx,ground+h-.5,dz,r+.2,1,grain?steel:cement]);
      caps.push([dx,ground+h,dz,r,grain?5:1.2,grain?0x8a928f:0xeae4d7]);
      if(grain)forms.push([dx,ground+h+6,dz,3,5,steel]);
    }
    for(const items of [forms,caps]){
      const geom=portRound(T,'Reservoir',items===caps?.13:1,1,1);
      const mesh=new T.InstancedMesh(geom,new T.MeshLambertMaterial(),items.length);
      items.forEach(([x,y,z,r,h,c],i)=>{
        mesh.setMatrixAt(i,new T.Matrix4().makeScale(r,h,r).setPosition(x,y+(items===caps?h/2:0),z));
        mesh.setColorAt(i,portPaint(new T.Color(c)));
      });
      mesh.position.set(origin.x,0,origin.z);
      if(!grain&&items===caps)for(const [dx,y,dz,r] of caps){
        fittingAt(mesh,'TankRail',dx,y+.04,dz,0,r/9.3,1,r/9.3);
      }
      mesh.layers.enable(12);
      group.add(mesh);
      batches.push({mesh,stride:items.length/rows.length,rails:mesh.userData.portFittings,
        matrices:mesh.instanceMatrix.clone(),colors:mesh.instanceColor.clone()});
    }
    // The local origin is only for precision. A port can have several tank
    // farms kilometres apart. Test their own centres, keeping two draw calls
    // and uploading new instance buffers only on a visibility change.
    vesselUpdates.push((x,z)=>{
      let changed=false;
      for(let i=0;i<centres.length;i++){
        const p=centres[i],show=Math.hypot(x-p.x,z-p.z)<reach?1:0;
        if(visible[i]!==show){visible[i]=show;changed=true;}
      }
      if(!changed)return;
      for(const {mesh,stride,matrices,colors,rails} of batches){
        let count=0;
        for(let i=0;i<visible.length;i++)if(visible[i]){
          for(let j=0;j<stride;j++){
            mesh.instanceMatrix.copyAt(count,matrices,i*stride+j);
            mesh.instanceColor.copyAt(count,colors,i*stride+j);
            count++;
          }
        }
        if(rails)mesh.userData.portFittings=rails.filter((_,i)=>visible[i]);
        mesh.count=count;
        mesh.visible=count>0;
        mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
        mesh.boundingBox=mesh.boundingSphere=null;
      }
    });
  }
  vessels(equipment.silos,true);
  vessels(equipment.tanks,false);
  if(equipment.jetty)addPier(equipment.jetty);
  function addPier(pier){
    const at=project(pier.lon,pier.lat);
    const local=([lon,lat],y)=>{const p=project(lon,lat);return [p.x-at.x,y,p.z-at.z];};
    attach(frame(at,90,beam=>{
      for(const seq of [pier.access,pier.axis])for(let i=1;i<seq.length;i++){
        const a=local(seq[i-1],4),b=local(seq[i],4);
        beam(a,b,2.5,8,steel);
        beam([a[0],6,a[2]],[b[0],6,b[2]],1.1,1.1,ivory);
        for(let j=0;j<=4;j++){
          const x=a[0]+(b[0]-a[0])*j/4,z=a[2]+(b[2]-a[2])*j/4;
          beam([x,pier.toe??-2,z],[x,4,z],1.6,1.6,cement);
        }
      }
      for(const x of [-8,0,8]){
        beam([x,4,0],[x,19,0],1.5,1.5,orange);
        beam([x,19,0],[x,13,-7],1.1,1.1,ivory);
      }
    }),4800);
  }
  return ({x,z})=>{
    for(const update of vesselUpdates)update(x,z);
    for(const {item,reach} of parts)item.visible=Math.hypot(x-item.position.x,z-item.position.z)<reach;
  };
}
