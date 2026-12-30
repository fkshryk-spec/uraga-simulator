// PLATEAU 3D Tiles, decimetres from the original LOD1 row centre.
// Keep original slopes, roof setbacks, wall planes and triangle winding.
// Only vertices at the foot of the building extend to the simplified ground.
export function addPlateauMesh(row,base,bottom,seed,pos,indices,vertex){
  const [points,faces]=row.lod2;
  if(!points.length||!faces.length)return false;
  const [,x,z]=row;
  const coords=[];
  let height=0;
  for(let i=0;i<points.length;i+=3){
    const y=points[i+1]*.1;
    height=Math.max(height,y);
    coords.push([points[i]*.1,y,.1*points[i+2]]);
  }
  const start=indices.length;
  for(let i=0;i<faces.length;i+=3){
    const a=coords[faces[i]],b=coords[faces[i+1]],c=coords[faces[i+2]];
    if(!a[1]&&!b[1]&&!c[1])continue;
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
    const p=c[0]-a[0],q=c[1]-a[1],r=c[2]-a[2];
    let nx=v*r-w*q,ny=w*p-u*r,nz=u*q-v*p;
    const norm=Math.hypot(nx,ny,nz);
    if(norm<.001)continue;
    nx/=norm;ny/=norm;nz/=norm;
    const wall=Math.abs(ny)<.38;
    const k=pos.length/3;
    for(const [dx,h,dz] of [a,b,c]){
      const y=h===0?bottom-.65:base+h;
      vertex(x+dx,y,z+dz,nx,ny,nz,wall?nx*dz-nz*dx:dx,wall?y-base:dz,seed,height);
    }
    indices.push(k,k+1,k+2);
  }
  return indices.length>start;
}