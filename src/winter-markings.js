// The Blender packs contain raised lettering in the same mesh as the ship.
// Only filter the draw indices of the private, decoded winter scene. Keep the
// original files, vertex buffers, draft marks and deck markings intact.
// Each patch identifies paint (before Blender's 2.2 conversion) and the
// fore/aft limits in metres in that mesh's coordinates, with the bow at -Z.
// The sister models carry identical copied transom glyphs, unsuitable
// for either visitor. Retain the two other ships' own aft paint.
const sister = [[0x9ca7af,-66,-54],[0x646c72,75,76]];
const patches = {
  visitor01:[[0xadb2b5,-53,-45]], visitor08:[[0xadb2b5,-53,-45]],
  visitor02:[[0xb5bcc1,-64,-56]], visitor04:[[0x9ca7af,-57,-50,7.1]],
  visitor03:[[0x697883,-56,-45]],
  visitor05:[[0x63707e,-65,-48]],
  visitor06:sister, visitor09:sister,
  visitor07:[[0x29313b,-33,-27],[0x222931,33,40]],
  visitor10:[[0x9ca7af,-56,-49]], visitor11:[[0xb4bdc4,-24,-19]],
  visitor12:[[0xc0c5c8,-41,-34]], visitor16:[[0xb8bdc1,-44,-37]],
  visitor13:[[0xb4bdc4,-27,-21]], visitor15:[[0xb4bdc4,-27,-21]],
  visitor17:[[0xdde0e0,-53,-45]],
};

export function applyWinterMarkings(T,mesh){
  // Keep the arrival model’s original white bow and transom lettering.
  const zones=patches[mesh.name];
  if(!zones)return true;
  const g=mesh.geometry,{color,position}=g.attributes,index=g.index.array;
  const excluded=new Uint8Array(position.count);
  for(const [paint,lo,hi,top=8.6] of zones){
    const [r,g,b]=[16,8,0].map(shift=>(((paint>>shift)&255)/255)**2.2);
    for(let i=0;i<position.count;i++){
      const z=position.getZ(i),y=position.getY(i);
      if(z<lo||z>hi||y<1.8||y>top)continue;
      if(Math.abs(color.getX(i)-r)<.0012&&Math.abs(color.getY(i)-g)<.0012&&
         Math.abs(color.getZ(i)-b)<.0012)excluded[i]=1;
    }
  }
  const keep=new index.constructor(index.length);
  let count=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    if(excluded[a]&&excluded[b]&&excluded[c])continue;
    keep[count++]=a;keep[count++]=b;keep[count++]=c;
  }
  g.setIndex(new T.BufferAttribute(keep.subarray(0,count),1));
  return true;
}
