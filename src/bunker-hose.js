import {supplyStatus} from './bunker-service.js';
// Geometry only. Do not infer fuel compatibility or a real transfer rate.
export function hoseView(T,root,load){
  let closed=false,job,mesh,rest,inlet;
  const start=new T.Vector3(),end=new T.Vector3(),delta=new T.Vector3(),along=new T.Vector3();
  const normal=new T.Vector3(),binormal=new T.Vector3(),up=new T.Vector3(0,1,0);
  function update(sim,own,host){
    if(mesh)mesh.visible=false;
    if(inlet)inlet.visible=false;
    const s=supplyStatus(sim);
    if(!s||!own||!host)return;
    job??=load().then(model=>{
      model.traverse(part=>{
        if(!part.isMesh)return;
        part.material.dispose();
        if(closed){part.geometry.dispose();return;}
        const g=part.geometry;
        g.applyMatrix4(part.matrixWorld);
        if(part.name==='inlet'){
          inlet=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}));
          inlet.visible=false;inlet.name='Receiver';root.add(inlet);return;
        }
        rest=g.attributes.position.clone();
        mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:18}));
        mesh.name='Bunker hose';mesh.castShadow=true;mesh.frustumCulled=false;
        mesh.visible=false;root.add(mesh);
      });
    }).catch(err=>console.warn('Bunker hose',err));
    if(!mesh||!inlet)return;
    inlet.visible=true;
    inlet.position.set(11.91,7.65,-4.8).applyQuaternion(host.quaternion).add(host.position);
    inlet.quaternion.copy(host.quaternion);
    if(!(s.reach>0))return;
    // Two independent moving reference frames. Use local metres so that
    // the short couplings do not vibrate at long world coordinates.
    const side=sim.mooring.side;
    start.set(side*7.72,4.7,0).applyQuaternion(own.quaternion).add(own.position);
    end.set(12.25,7.65,-4.8).applyQuaternion(host.quaternion).add(host.position);
    delta.subVectors(end,start);
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=rest.getX(i)*s.reach,y=rest.getY(i),z=rest.getZ(i);
      // Straight runs at the two flanges, then an easing bend. Tangents
      // are normal to both shell plates so the couplings seat squarely.
      const k=Math.min(1,Math.max(0,(t-.06)/.88));
      const ease=k*k*(3-2*k),slope=6*k*(1-k)/.88;
      const lift=2.25*ease*(1-ease);
      along.set(delta.x,(delta.y+2.25*(1-2*ease))*slope,delta.z*slope);
      along.normalize();normal.crossVectors(up,along).normalize();binormal.crossVectors(along,normal);
      p.setXYZ(i,t*delta.x+y*normal.x+z*binormal.x,
        ease*delta.y+lift+y*normal.y+z*binormal.y,ease*delta.z+y*normal.z+z*binormal.z);
    }
    p.needsUpdate=true;mesh.geometry.computeVertexNormals();
    mesh.position.copy(start);mesh.visible=true;
  }
  return {update,dispose(){closed=true;for(const m of [mesh,inlet])if(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}};
}
