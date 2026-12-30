// Meshopt and glTF may remap vertices. Index templates by their metric
// coordinates, and preserve the established height-sampler triangle diagonal.
function gridIndices(geometry,n){
  const p=geometry.attributes.position;
  const indices=geometry.index.array;
  const ret=new Uint32Array(indices.length);
  if(p.count!==(n+1)**2||indices.length!==6*n*n)throw Error('Unexpected land grid');
  for(let i=0;i<indices.length;i++){
    const k=indices[i];
    ret[i]=Math.round(p.getZ(k))*(n+1)+Math.round(p.getX(k));
  }
  return ret;
}
function coastIndices(geometry){
  const p=geometry.attributes.position;
  const index=Array.from(geometry.index.array,i=>p.getY(i)>.5?(p.getX(i)>.5?1:0):(p.getX(i)>.5?2:3));
  if(index.length!==6)throw Error('Expected coast quad');
  return index;
}
function reliefTexture(T,meshes){
  // Blender relief tiles encode four independent, repeatable height fields.
  // Project them in metres. The texture neither flattens DEMs nor changes
  // grades used for berth alignment. Alpha carries snow, never transparency.
  const data=new Uint8Array(32*32*4);
  for(const [j,key] of ['Grass','Asphalt','Concrete','Snow'].entries()){
    const p=meshes[key].attributes.position;
    for(let i=0;i<p.count;i++){
      const x=Math.round(p.getX(i))%32,z=Math.round(p.getZ(i))%32;
      data[(z*32+x)*4+j]=Math.round(Math.min(255,Math.max(0,128+113*p.getY(i))));
    }
  }
  const atlas=new T.DataTexture(data,32,32);
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.generateMipmaps=true;
  atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
  atlas.anisotropy=4;atlas.needsUpdate=true;
  return atlas;
}
export function surfaceLibrary(T,scene,kind){
  const meshes=Object.create(null);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    // Repeated navigation profiles share the source mesh. Restore each
    // variant's day colour from its lossless linear palette before display.
    const palette=o.userData.paint;
    const geometry=(palette?o.geometry.clone():o.geometry).applyMatrix4(o.matrixWorld);
    if(palette){
      const attr=geometry.attributes.color;
      if(attr.itemSize!==4)throw Error('Missing aid colour map');
      for(let i=0;i<attr.count;i++){
        const index=254-Math.round(attr.getW(i)*255);
        if(index<0)continue;
        if(index*3+2>=palette.length)throw Error('Invalid aid colour slot');
        attr.setXYZW(i,palette[index*3],palette[index*3+1],palette[index*3+2],1);
      }
    }
    meshes[o.userData.navKey??o.name]=geometry;
    if(o.userData.lamp)geometry.userData.lamp=o.userData.lamp;
    if(o.userData.gallery)geometry.userData.gallery=o.userData.gallery;
    o.material.dispose();
  });
  const kit={meshes,dispose(){
    kit.atlas?.dispose();
    for(const geometry of Object.values(meshes))geometry.dispose();
  }};
  if(kind.startsWith('navigation'))return kit;
  if(kind==='ice'){
    for(const prefix of ['Berg','Floe']){
      for(let i=0;i<(prefix==='Berg'?5:7);i++)if(!meshes[prefix+i]?.attributes.color)throw Error('Missing ice '+i);
    }
    if(!meshes.Brash||!meshes.FastIce)throw Error('Missing Antarctic meshes');
    return kit;
  }
  const seed=gridIndices(meshes.Relief,12);
  const patterns=new Map([[12,seed]]);
  kit.indices=n=>{
    if(!patterns.has(n)){
      if(n%12)throw Error('Unrecognised terrain detail');
      const indices=new Uint32Array(n*n*6);
      for(let z=0;z<n;z+=12)for(let x=0;x<n;x+=12){
        for(let i=0;i<seed.length;i++){
          const v=seed[i],cell=Math.floor(i/6);
          const first=((z+Math.floor(cell/12))*n+x+cell%12)*6;
          indices[first+i%6]=(z+Math.floor(v/13))*(n+1)+x+v%13;
        }
      }
      patterns.set(n,indices);
    }
    return patterns.get(n);
  };
  kit.shore=coastIndices(meshes.CoastFace);
  kit.atlas=reliefTexture(T,meshes);
  return kit;
}
