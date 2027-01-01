// Pixels in the current render target. The projection already includes the
// binocular angle and any view offset. Navigation never receives this score.
export function contactProjection(out, m, width, height, ship){
  const {x,z,heading=0,spec}=ship;
  const e=m.elements;
  const a=Math.sin(heading),b=Math.cos(heading);
  const l=spec.length*.5,w=(spec.beam||spec.length*.16)*.5;
  const X=x*e[0]+z*e[8]+e[12],Y=x*e[1]+z*e[9]+e[13],W=x*e[3]+z*e[11]+e[15];
  // Project endpoints rather than treating end-on ships as broadside.
  // At the near plane clip w before the divide, even with the eye alongside.
  function length(u,v,r){
    const dx=u*e[0]+v*e[4]+r*e[8],dy=u*e[1]+v*e[5]+r*e[9],dw=u*e[3]+v*e[7]+r*e[11];
    const p=1/Math.max(.01,W+dw),q=1/Math.max(.01,W-dw);
    return .5*Math.hypot(width*((X+dx)*p-(X-dx)*q),height*((Y+dy)*p-(Y-dy)*q));
  }
  const px=Math.max(length(a*l,0,-b*l),length(b*w,0,a*w),length(0,w*.65,0));
  out.pixels=px;
  out.rank=Math.hypot(X,Y)/Math.max(.1,W)-Math.min(.28,px/3500);
  return out;
}

export function contactTier(px,previous){
  if(px>=(previous==='near'?358:420))return 'near';
  return px>=(previous==='mid'||previous==='near'?102:120)?'mid':'far';
}
