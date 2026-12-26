// Graphic lengths are display extents, not certified sectors or running distances.
const extents={shimonoseki:4600,hikoshima:5050,'oseto-no-1':6500,'oseto-no-2':3400,'oseto-no-3':3400};
export function axisEnd(r){
  const d=extents[r.id]??3500;
  return {x:r.front.x-r.ux*d,z:r.front.z-r.uz*d};
}
