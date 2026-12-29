// Removable Blender detail, one draw call per visible hardware family.
// The world and individual port tiles have independent local origins.
const limits={
  Bollard:[185,18],CellPad:[245,16],VPad:[245,16],Suspension:[200,14],Ladder:[180,10],
  GalleryStruts:[950,8],LanternCrown:[950,8],BeaconBraces:[560,8],BuoyBraces:[490,12],
  TankRail:[1150,14],CraneCab:[1350,12],TerminalRoof:[700,8],PierLedge:[740,10],PassengerLink:[850,8]
};

export async function equipmentModel(T,{scene,readPack,decode}){
  const model=await decode(EQUIPMENT_GLB,readPack);
  return equipmentLayer(T,scene,model);
}

export function equipmentLayer(T,scene,model){
  const geometries=new Map(),materials=new Set();
  model.updateMatrixWorld(true);
  model.traverse(node=>{
    if(!node.isMesh)return;
    materials.add(node.material);
    const g=node.geometry;
    // KHR_mesh_quantization can store the positions in signed 16-bit
    // normalized units. Expand before baking node scales to avoid clipping.
    for(const field of ['position','normal']){
      const a=g.getAttribute(field);
      if(!a||!a.normalized)continue;
      const f=new T.Float32BufferAttribute(new Float32Array(3*a.count),3);
      for(let j=0;j<a.count;j++)f.setXYZ(j,a.getX(j),a.getY(j),a.getZ(j));
      g.setAttribute(field,f);
    }
    g.applyMatrix4(node.matrixWorld);
    g.computeBoundingSphere();
    geometries.set(node.name,g);
  });
  for(const m of materials)m.dispose();
  for(const id in limits)if(!geometries.has(id)){
    for(const g of geometries.values())g.dispose();
    throw Error('Equipment model missing '+id);
  }
  const root=new T.Group(),paint=new T.MeshLambertMaterial({vertexColors:true});
  root.name='港湾設備の近景（推定）';
  const position=new T.Vector3(),basis=new T.Object3D(),local=new T.Matrix4();
  const batches=new Map();
  scene.add(root);
  let previous,ox=0,oz=0,checked=0;
  function update(mode,camera){
    root.visible=!!mode;
    if(!mode){previous=null;return;}
    const {x,z}=camera.position,now=performance.now();
    if(mode===previous && now-checked<290 && Math.hypot(x-ox,z-oz)<30)return;
    previous=mode;ox=x;oz=z;checked=now;
    const nearest=new Map();
    scene.traverseVisible(owner=>{
      const sockets=owner.userData.portFittings;
      if(!sockets?.length)return;
      owner.updateWorldMatrix(true,false);
      for(const ref of sockets){
        const cap=limits[ref.name];
        if(!cap)continue;
        position.set(ref.x,ref.y,ref.z).applyMatrix4(owner.matrixWorld);
        const r=position.distanceToSquared(camera.position);
        if(r>cap[0]*cap[0])continue;
        if(!nearest.has(ref.name))nearest.set(ref.name,[]);
        nearest.get(ref.name).push({owner,ref,r});
      }
    });
    // Keep per-instance positions local to this camera cell. At the false
    // eastings of transoceanic routes sub-metre fittings would otherwise jump.
    const cx=Math.floor(x/250)*250,cz=Math.floor(z/250)*250;
    root.position.set(cx,0,cz);
    for(const [name,batch] of batches)batch.visible=nearest.has(name);
    for(const [name,objects] of nearest){
      const cap=limits[name][1];
      if(objects.length>cap){objects.sort((a,b)=>a.r-b.r);objects.length=cap;}
      let batch=batches.get(name);
      if(!batch){
        batch=new T.InstancedMesh(geometries.get(name),paint,cap);
        batch.name='Equipment · '+name;batch.layers.enable(12);
        batch.receiveShadow=true;
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        batches.set(name,batch);root.add(batch);
      }
      batch.count=objects.length;
      objects.forEach(({owner,ref},index)=>{
        basis.position.set(ref.x,ref.y,ref.z);
        basis.rotation.set(0,ref.yaw,0);basis.scale.set(ref.sx,ref.sy,ref.sz);basis.updateMatrix();
        local.multiplyMatrices(owner.matrixWorld,basis.matrix);
        local.elements[12]-=cx;local.elements[14]-=cz;
        batch.setMatrixAt(index,local);
      });
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingSphere();
    }
  }
  function dispose(){
    root.removeFromParent();
    for(const mesh of batches.values())mesh.dispose();
    for(const g of geometries.values())g.dispose();
    paint.dispose();
  }
  return {update,dispose};
}
