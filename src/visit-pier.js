// Omit overlapping visual shoreline only while the optional GLB is in view.
// Collision, depth and berth data remain the original coast.
const dx=89.82,dz=156.50,len=Math.hypot(dx,dz),c=dz/len,s=dx/len;
export function onVisitPier(x,z){
 const u=x+9049.63,v=z+4434.66,across=u*c+v*s,along=u*s-v*c;
 return across>-2&&across<20&&along>0&&along<len+2;
}
export const pierMask=`
uniform bool showVisitPier;
bool coveredByFinger(vec2 xz){
 vec2 q=xz+vec2(9049.63,4434.66);
 float u=dot(q,vec2(${c},${s}));
 float d=dot(q,vec2(${s},-${c}));
 return u>-2.&&u<20.&&d>0.&&d<${len+2};
}`;
