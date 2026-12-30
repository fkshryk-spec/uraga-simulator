// Dynamic fittings between floating hulls. Both vessels follow the same tide.
// Their gap, relative fore/aft position and freeboard difference set the span.
import * as T from 'three';
import {fenderLayout,fixedPads} from './hull-gap.js';
import {deckLevel} from './alongside.js';
import {workTime} from './mooring-work.js';

export function raftFittings(root){
  const kit=new T.Group(),temp=new T.Object3D(),axis=new T.Vector3(0,1,0);
  const tint=new T.Color(),delta=new T.Vector3();
  kit.name='目差し係留 · 舷梯・防舷材';root.add(kit);
  let rods,plates;
  function make(geometry){
    const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),320);
    mesh.frustumCulled=false;mesh.count=0;kit.add(mesh);
    return mesh;
  }
  function beam(mesh,color,from,to,d){
    if(mesh.count>=320)return;
    delta.subVectors(to,from);
    temp.scale.set(d,delta.length(),d);
    temp.position.copy(from).lerp(to,.5);
    delta.normalize();
    if(mesh===plates){
      const across=new T.Vector3(delta.z,0,-delta.x).normalize();
      temp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,delta,across.clone().cross(delta)));
    }else temp.quaternion.setFromUnitVectors(axis,delta);
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count,temp.matrix);
    mesh.setColorAt(mesh.count++,tint.setHex(color));
  }
  function update(sim){
    const face=sim.mooring??sim.berthFace,e=face?.edge;
    kit.visible=e?.raftId!=null&&(!!sim.mooring||face.gap<100);
    if(!kit.visible)return;
    rods??=make(new T.CylinderGeometry(.5,.5,1,10));
    plates??=make(new T.BoxGeometry());
    rods.count=plates.count=0;
    const own=sim.own,L=own.spec.length,span=Math.hypot(e.u-e.x,e.v-e.z);
    const ux=(e.u-e.x)/span,uz=(e.v-e.z)/span;
    const at=(fore,y,out)=>new T.Vector3(ux*fore+e.nx*out,y,uz*fore+e.nz*out);
    kit.position.set(e.x,0,e.z);
    const p=fenderLayout(e,L);
    const size=fixedPads[p.form][0][2],line=0xdec396;
    for(let i=0;i<p.count;i++){
      const d=(i+.5)*p.spacing;
      beam(rods,0x222c35,at(d,.32,size/2),at(d,2.27,size/2),size);
      for(const y of [.48,1.88])beam(rods,0x43515a,at(d,y,size/2),at(d,y+.15,size/2),size+.02);
      beam(rods,line,at(d,2.25,size/2),at(d,e.height+.07,-.25),.035);
    }
    const count=Math.max(2,Math.round(span/17));
    for(let i=0;i<count;i++){
      const d=(i+.5)*span/count;
      beam(rods,0x354453,at(d,e.height,-1),at(d,e.height+.54,-1),.38);
      beam(rods,0xe2a344,at(d,e.height+.48,-1),at(d,e.height+.58,-1),.48);
    }
    if(sim.mooring&&sim.mooring.work?.release==null&&workTime(sim)>=32){
      const y=deckLevel(own.spec)+.14;
      const distance=(own.x-e.x)*ux+(own.z-e.z)*uz;
      const h=own.heading,ferry=own.spec.appearance==='ferry';
      const same=ux*Math.sin(h)-uz*Math.cos(h)>0;
      // The 79 m passenger ferry has an enclosed midships saloon.
      // Lead the walkway to the open after deck, clear of its walls.
      const aft=ferry?.437*L:e.hostFerry?Math.min(.22*L,.34*span)*(same?1:-1):0;
      const side=face.side*(own.spec.beam/2-(ferry?.85:.6));
      const shipX=own.x-e.x+Math.cos(h)*side-Math.sin(h)*aft;
      const shipZ=own.z-e.z+Math.sin(h)*side+Math.cos(h)*aft;
      const a=new T.Vector3(shipX,y,shipZ);
      const origin=distance+(same?-aft:aft);
      const lead=Math.max(1.8,Math.abs(y-e.height)*1.65);
      const target=ferry&&e.hostFerry&&!same?.96*span:e.hostFerry?.045*span:
        Math.max(span*.05,Math.min(span*.95,origin+(origin>span/2?-lead:lead)));
      const b=at(target,e.height+.14,-.96);
      const across=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();
      const end=(t,side,up)=>a.clone().lerp(b,t).addScaledVector(across,side).add(new T.Vector3(0,up,0));
      const n=Math.max(5,Math.ceil(a.distanceTo(b)/.17));
      for(let i=0;i<=n;i++)beam(plates,i===0||i===n?0xe8ae34:0xb0bec6,end(i/n,-.55,0),end(i/n,.55,0),.147);
      for(const side of [-.54,.54]){
        beam(plates,0x465c6c,end(0,side,-.04),end(1,side,-.04),.16);
        for(let i=0;i<=4;i++)beam(rods,0xeff0d4,end(i/4,side,0),end(i/4,side,1.07),.052);
        for(const up of [.53,1.07])beam(rods,up>1?0xecab2b:0xa2b2b7,end(0,side,up),end(1,side,up),.062);
      }
    }
    for(const batch of [rods,plates]){
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
    }
  }
  return {update,dispose(){
    kit.removeFromParent();
    for(const mesh of kit.children){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  }};
}
