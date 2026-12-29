// Game estimates for autonomous contacts. Integrate with metres actually
// travelled, never wall-clock seconds. Heading changes stop when held.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function handling(spec){
  const l=spec.length, type=spec.model;
  const small=['pleasure','utility','fishing','patrolSmall'].includes(type);
  const heavy=type==='tanker'||l>270;
  const factor=heavy?2.6:small?1.8:type==='passenger'||type==='ferry'?2.05:2.3;
  const radius=Math.max(small?42:140,l*factor,l*(spec.turnRatio||0)/2);
  const lag=spec.yawLag??(heavy?16:small?2.5:Math.min(13,3+l*.038));
  return {radius,lag};
}
export function helmStep(t,travel,delta) {
  const {radius,lag}=t.contactHandling??=handling(t.spec);
  const max=1/radius;
  if(!(travel>0)){t.curvature=0;return;}
  const distance=Math.max(1,t.speed*lag);
  const desired=Math.max(-max,Math.min(max,delta/travel));
  const fraction=-Math.expm1(-travel/distance);
  t.curvature=(t.curvature||0)*(1-fraction)+desired*fraction;
  t.heading+=travel*t.curvature;
}
// A stale merge point can end up astern while giving way. A ship cannot
// circle back to a missed waypoint. Look ahead on the same directed route.
export function forwardAim(t,p,leg,look){
  const x=p.x-t.x,z=p.z-t.z;
  const fx=Math.sin(t.heading),fz=-Math.cos(t.heading);
  const alignment=fx*leg.ux+fz*leg.uz;
  if(x*fx+z*fz>0&&alignment>0)return p;
  if(alignment<=0)return {x:t.x+fx*look,z:t.z+fz*look};
  return {x:t.x+leg.ux*look,z:t.z+leg.uz*look};
}
export function limitedOrder(t,order,travel){
  const {radius,lag}=t.contactHandling??=handling(t.spec);
  const error=wrap(order-t.heading);
  // Dampen the last part of a turn before returning to the base course.
  const response=Math.max(1,lag*t.speed);
  const target=error/Math.max(travel,.18*radius,response*1.4)-(t.curvature||0)*.42;
  return travel*Math.min(1/radius,Math.max(-1/radius,target));
}
