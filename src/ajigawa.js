// GSI optimal_bvmap-v1, z16 water areas. Restore the Aji River inlet that
// N03 joins at its mouth. The upstream cut and short bank joins are inferred.
// Change the common ring once so navigation, map and 3D share the opening.
export const ajigawa=[
  [135.42869,34.655385],[135.42859,34.65547],[135.43252,34.65834],[135.43259,34.65827],
  [135.43173,34.65758],[135.43254,34.65815],[135.43326,34.65842],[135.43331,34.65836],
  [135.4344,34.65858],[135.438,34.6588],[135.43922,34.65976],[135.43908,34.66033],
  [135.44039,34.6607],[135.442,34.6625],[135.442,34.667],[135.44053,34.667],
  [135.43929,34.66581],[135.43855,34.66616],[135.43761,34.66486],[135.43834,34.66428],
  [135.43817,34.66395],[135.43568,34.66192],[135.43224,34.66032],[135.43113,34.66013],
  [135.42982,34.66245],[135.42953,34.66233],[135.43072,34.66015],[135.43065,34.65995],
  [135.42878,34.65934],[135.42889,34.65908]
];
export function restoreInlet(ring){
  if(ring.length<3000)return ring;
  const at=ring.findIndex(([x,y])=>Math.abs(x-135.42801)<.000014&&Math.abs(y-34.65489)<.000014);
  if(at<0)return ring;
  const next=ring[(at+1)%ring.length];
  if(Math.abs(next[0]-135.42354)>.000014||Math.abs(next[1]-34.65714)>.000014)return ring;
  return [...ring.slice(0,at+1),...ajigawa,...ring.slice(at+1)];
}

// Avoid duplicating the existing PLATEAU roofs at the observation wheel,
// aquarium, terminal and the tower on Sakishima. Preserve surrounding blocks.
export function outsideOsaka([,x,z]){
  if(x< -397000||x> -392000||z<63500||z>71000)return true;
  const a=x+393135,b=z-66000;
  return (Math.abs(a*.74-b*.673)>178||Math.abs(a*.673+b*.74)>52)&&
    Math.hypot(x+393068,z-65912)>45&&Math.hypot(x+394517,z-67921)>42;
}
