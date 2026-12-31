// Separating-axis test on oriented rectangles in the local east/south plane.
export function touch(a,b) {
  const x=a.x-b.x, z=a.z-b.z;
  const reach=(a.spec.length+a.spec.beam+b.spec.length+b.spec.beam)/2;
  if(x*x+z*z>reach*reach) return false;
  const c=Math.abs(Math.cos(a.heading-b.heading)), s=Math.abs(Math.sin(a.heading-b.heading));
  function separated(h,p,q) {
    const ch=Math.cos(h), sh=Math.sin(h);
    return 2*Math.abs(x*ch+z*sh)>p.beam+c*q.beam+s*q.length ||
           2*Math.abs(x*sh-z*ch)>p.length+c*q.length+s*q.beam;
  }
  return !separated(a.heading,a.spec,b.spec) && !separated(b.heading,b.spec,a.spec);
}
