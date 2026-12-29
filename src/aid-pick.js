import {Vector3} from '../vendor/three.module.min.js';

// Called on tap only. Use the rendered instance's base and focal plane,
// including tide and the camera's view offset. Keep targets in CSS pixels.
export function pickAid(scene,camera,rect,x,y){
  if(!(rect.width>0&&rect.height>0))return;
  const a=new Vector3(),b=new Vector3(),eye=camera.position;
  let best,score=Infinity,depth=Infinity;
  function test(item,px,z,lo,hi,radius){
    const distance=Math.hypot(px-eye.x,z-eye.z,hi-eye.y);
    if(distance>camera.far)return;
    b.set(px,hi,z).project(camera);
    if(b.z>1||b.z< -1)return;
    a.set(px,lo,z).project(camera);
    if(a.z>1||a.z< -1)a.copy(b);
    const dx=(a.x-b.x)*rect.width*.5,dy=(b.y-a.y)*rect.height*.5;
    const u=x-rect.left-(1+b.x)*rect.width*.5,v=y-rect.top-(1-b.y)*rect.height*.5;
    const t=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
    const w=radius*camera.projectionMatrix.elements[5]*rect.height*.5/Math.max(1,distance);
    const d=Math.max(0,Math.hypot(u-t*dx,v-t*dy)-w);
    if(d<=12&&(d<score||d===score&&distance<depth)){
      best=item;score=d;depth=distance;
    }
  }
  scene.traverseVisible(obj=>{
    const {aidTargets,signalTargets}=obj.userData;
    if(aidTargets){
      const offset=obj.matrixWorld.elements[13];
      for(const p of aidTargets)test(p.item,p.x,p.z,p.base+offset,p.top+offset,p.radius);
    }
    // A light may still be visible when the tower is too far to render.
    if(signalTargets){
      const {position,tint}=obj.geometry.attributes;
      for(let i=0;i<signalTargets.length;i++){
        if(!tint.getX(i)&&!tint.getY(i)&&!tint.getZ(i))continue;
        test(signalTargets[i],position.getX(i),position.getZ(i),position.getY(i),position.getY(i),0);
      }
    }
  });
  return best;
}
