// Match the existing west-land 256 m cell boundaries in the Ryukyu local plane.
export const extent={x0:91.478297-3474*256,z0:74.370223+6210*256,nx:56*16+1,nz:43*16+1,cell:16};

// Visual landing anchors, +X starboard on departure, -Z seaward.
export const sakuraSites=[
  {name:'Kagoshima',lon:130.56340,lat:31.59696,heading:52},
  {name:'Sakurajima',lon:130.59851,lat:31.59217,heading:318}
];
export function sakuraDistrict(chart){
  if(!chart?.sakuraRoads||!chart.toLocal)return null;
  const sites=sakuraSites.map(({lon,lat})=>chart.toLocal(lon,lat));
  return (x,z)=>sites.some(p=>Math.abs(x-p.x)<601&&Math.hypot(x-p.x,z-p.z)<600.1);
}
