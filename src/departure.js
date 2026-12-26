// The exhibit stays on land. The dissolve conceals a cut to a moving
// exercise vessel in the harbour. This timeline must never advance physics.
export const filmLength=13;
const cut=4.6,span=filmLength-cut;
const ease=q=>q*q*(3-2*q);
export function departure(seconds,own,site){
  const clock=Math.min(filmLength,Math.max(0,seconds));
  const park=clock<cut,q=park?clock/cut:(clock-cut)/span,u=ease(q);
  const fade=Math.max(0,1-Math.abs(clock-cut)/.57);
  if(park)return {park,clock,fade,ship:{...own,...site,speed:0},
    yaw:137-40*u,elevation:.32-.17*u,range:153-31*u,aim:14,fov:44-2*u};
  // Smooth spin-up in the second shot. Integral of speed gives remaining
  // advance. End exactly at the live vessel's position and through speed.
  const distance=own.speed*span*(.5-q*q*q+.5*q**4);
  const ship={...own,x:own.x-Math.sin(own.heading)*distance,
    z:own.z+Math.cos(own.heading)*distance,speed:own.speed*u};
  return {park,clock,fade,ship,yaw:-114+97*u,elevation:.08+.168*u,
    range:121+(19.4+1.425*own.spec.length-121)*u,aim:10.5-6*u,fov:42+5*u};
}
