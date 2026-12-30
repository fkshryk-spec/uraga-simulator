import {BufferAttribute} from 'three';
import {foilExtension,foilLift} from './jetfoil.js';

// _HINGE comes from scripts/jetfoil30.py. Two relative shape targets span
// the exact rigid rotation about each bearing, with opposite signs fore and
// aft. The vertex buffer is shared, the two weights belong to each instance.
function rotations(g){
  const hinge=g.getAttribute('_hinge');
  if(!hinge||g.morphAttributes.position)return;
  for(const name of ['position','normal']){
    const src=g.getAttribute(name),n=src.count;
    const radial=new BufferAttribute(new Float32Array(n*3),3);
    const tangent=new BufferAttribute(new Float32Array(n*3),3);
    for(let i=0;i<n;i++){
      const sign=hinge.getX(i);
      if(!sign)continue;
      const y=src.getY(i)-(name==='normal'?0:sign>0?.6:.45);
      const z=src.getZ(i)-(name==='normal'?0:sign>0?-10.6:9.8);
      radial.setXYZ(i,0,-y,-z);
      tangent.setXYZ(i,0,-sign*z,sign*y);
    }
    g.morphAttributes[name]=[radial,tangent];
  }
  g.morphTargetsRelative=true;
  // Include the swept volume in camera/shadow culling.
  g.boundingSphere.radius+=2;
}

export function hydrofoilMotion(mesh){
  let last;
  return knots=>{
    const lift=foilLift(knots),g=mesh.geometry;
    mesh.position.y=3.05*lift*mesh.scale.y;
    if(g!==last){
      last=g;
      if(g.hasAttribute('_hinge')){
        rotations(g);
        mesh.updateMorphTargets();
      }else mesh.morphTargetInfluences=undefined;
    }
    if(mesh.morphTargetInfluences){
      const angle=(1-foilExtension(knots))*Math.PI/2;
      mesh.morphTargetInfluences[0]=1-Math.cos(angle);
      mesh.morphTargetInfluences[1]=Math.sin(angle);
    }
    return lift;
  };
}
