// Kimitsu west product quay. See KISARAZU.md. Exercise points only.
export const kisarazuPart=126;
export const kisarazuApproach=[
  [139.85068134,35.35764449],[139.85381616,35.35332406]
];

// Approximate roof corners traced from GSI seamlessphoto, in clockwise
// order from the western end of the NW gable. Not a charted coast.
export const wharfRoof=[
  [139.85450327,35.35404739],[139.85500753,35.35428802],
  [139.85539377,35.35374988],[139.85489488,35.35350924]
];

// Area of doubtful interpolation, not a dredging area or a berth limit.
// Mask the inner basin behind its entrance. Never convert a masked cell
// to a deep sounding. The coast and the hull intersection remain intact.
const uncertainty=[
  [139.8400,35.3654],[139.8520,35.3586],[139.8610,35.3461],
  [139.8470,35.3462],[139.8400,35.3554]
];
export function kimitsuBasin(p){
  if(!p||p.lon<139.84||p.lon>139.861||p.lat<35.3461||p.lat>35.3654)return false;
  let a=uncertainty.at(-1),inside=false;
  for(const b of uncertainty){
    if((a[1]>p.lat)!==(b[1]>p.lat)&&p.lon<a[0]+(p.lat-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside;
    a=b;
  }
  return inside;
}
