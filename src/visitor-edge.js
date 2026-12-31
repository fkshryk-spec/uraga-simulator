// Existing coastline, in scene metres. Match either vertex order and no
// adjacent edges. The photo-based pier only replaces the visual dressing.
export function visitorEdge(x,z,u,v){
  const a=(s,t)=>Math.hypot(s+8093.5,t+3676.2)<.25;
  const b=(s,t)=>Math.hypot(s+8029.2,t+3716.3)<.25;
  return (a(x,z)&&b(u,v))||(a(u,v)&&b(x,z));
}
