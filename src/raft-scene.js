import * as T from 'three';
import {raftPositions,nearRafts} from './rafts.js';

import {daylight} from './marks.js';


// Illustrative bamboo rafts and warning lights inside concessions only.
// The published polygons cannot locate a particular raft or lamp today.
export function oysterScene(root){
  const rafts=new T.Group();
  root.add(rafts);
  let lamps=null,points=[];
  function build(coast){
    const tmp=new T.Object3D(),parts=[];
    for(const {x:cx,z:cz,theta,ux,uz,id,light} of raftPositions(coast)){
        const local=(i,j)=>({x:cx+ux*i-uz*j,z:cz+uz*i+ux*j});
        const add=(x,z,y,w,h,d,c)=>{
          const pt=local(x,z);
          tmp.position.set(pt.x,y,pt.z);tmp.rotation.y=theta;tmp.scale.set(w,h,d);tmp.updateMatrix();
          parts.push([tmp.matrix.clone(),new T.Color(c)]);
        };
        for(let k=-2;k<=2;k++)add(0,2.45*k,1.15,25,.29,.28,0x998363);
        for(let k=-2;k<=2;k++){
          add(k*5.9,0,1.04,.31,.23,10,0x74634d);
          for(const side of [-4.25,4.25])add(k*5.9,side,.54,1.55,.91,1.0,0x394249);
        }
        if(light){
          add(-12,0,1.65,.36,3.3,.36,0xf7b643);
          add(-12,0,3.45,.68,.66,.68,0xe9c369);
          points.push([local(-12,0),id]);
        }
    }
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length);
    parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    lamps=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshBasicMaterial({color:0xffdf35}),points.length);
    lamps.frustumCulled=false;rafts.add(mesh,lamps);
  }
  const m=new T.Matrix4();
  return (sim,camera)=>{
    rafts.visible=nearRafts(sim.own);
    if(!rafts.visible)return;
    if(!lamps)build(sim.coast);
    lamps.visible=!daylight(sim.epoch+sim.time*1000,camera.position);
    if(!lamps.visible)return;
    let i=0;
    for(const [p,id] of points){
      const d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
      if(d>4000||(sim.time+id*.729)%4>.48)continue;
      const s=Math.max(.48,d*.0012);
      lamps.setMatrixAt(i++,m.makeScale(s,s,s).setPosition(p.x,3.7,p.z));
    }
    lamps.count=i;lamps.instanceMatrix.needsUpdate=true;
  };
}
