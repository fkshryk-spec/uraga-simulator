import * as T from 'three';

// All three renderers consume these same black solids, including depth tests.
// The small staff below a stack moves with the model's pitch and roll.
export function dayShapeGeometries(){
  const lathe=coords=>new T.LatheGeometry(coords.map(([x,y])=>new T.Vector2(x,y)),10);
  return {
    B:new T.SphereGeometry(.5,10,7),
    D:lathe([[0,-1],[.5,0],[0,1]]),
    C:new T.CylinderGeometry(.5,.5,2,12),
    H:lathe([[0,-1],[.5,-1],[.01,0],[.5,1],[0,1]]),
    V:new T.ConeGeometry(.5,1,12).rotateZ(Math.PI),
    staff:new T.CylinderGeometry(.5,.5,1,5)
  };
}

export function makeDayShapes(scene){
  const shapes=dayShapeGeometries();
  const black=new T.MeshBasicMaterial({color:0x090b0d});
  const batches={},matrix=new T.Matrix4(),size=new T.Vector3(),position=new T.Vector3();
  scene.userData.bindDayShapes=kit=>{
    for(const code of Object.keys(shapes)){
      const solid=kit.meshes['day-'+code];
      if(!solid)continue;
      shapes[code].dispose();shapes[code]=solid;
      if(batches[code])batches[code].geometry=solid;
    }
  };
  if(scene.userData.navForms)scene.userData.bindDayShapes(scene.userData.navForms);
  function put(code,body,z,height,width,length=width){
    let batch=batches[code];
    if(!batch||batch.count===batch.instanceMatrix.count){
      const next=new T.InstancedMesh(shapes[code],black,batch?batch.count*2:32);
      next.count=batch?.count??0;
      next.instanceMatrix.setUsage(T.DynamicDrawUsage);
      next.name='Day shape '+code;
      if(batch){
        next.instanceMatrix.array.set(batch.instanceMatrix.array);
        scene.remove(batch);batch.dispose();
      }
      scene.add(next);batch=batches[code]=next;
    }
    position.set(0,height,z).applyQuaternion(body.quaternion).add(body.position);
    matrix.compose(position,body.quaternion,size.set(width,length,width));
    batch.setMatrixAt(batch.count++,matrix);
  }
  function stack(codes,body,z,top,range,length){
    const diameter=Math.max(length<20?.45:.6,Math.min(range*.006,length*.04,4.2));
    const gap=Math.max(length<20?1.1:2.1,diameter*2);
    const base=top+gap;
    const height=gap*codes.length;
    put('staff',body,z,top+height*.5-1,Math.max(.065,diameter*.042),height+2);
    for(let i=0;i<codes.length;i++)put(codes[i],body,z,base+gap*(codes.length-1-i),diameter);
  }
  return {
    begin(){
      for(const b of Object.values(batches)){b.count=0;b.visible=false;}
    },
    stack,
    staff(body,z,base,height){
      put('staff',body,z,base+height*.5-1,.095,height+2);
    },
    end(){
      for(const b of Object.values(batches))if(b.count){
        b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();b.visible=true;
      }
    }
  };
}
