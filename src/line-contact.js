import {hullGap} from './hull-gap.js';
import {fenderLift} from './fender-contact.js';

// Project the displacement proposed by all taut lines and tugs onto the
// fixed fenders. In the winch model a yaw increment has the same mobility
// as a translation at R = L/2. The reaction is a speed equivalent, not kN.
// There is no wall friction or adhesion. Along-quay travel is unchanged.
export function resolveLineContact(next,face,dt){
  const {side,edge:e}=face;
  const pads={aft:Infinity,fore:-Infinity};
  const gap=hullGap(next,side,[e],true,pads).fender;
  if(!(gap<0&&dt>0))return {normal:0,yaw:0};

  // At a fixed pad abeam of station f the change of gap is
  //     incidence * dNormal - side * f * dHeading.
  // All pads on this edge have the same projection. On the conservative
  // straight side the constraints are affine in f, so only the two extreme
  // supported stations matter. A short quay need not span the whole ship.
  const R=next.spec.length/2;
  const incidence=-side*(Math.cos(next.heading)*e.nx+Math.sin(next.heading)*e.nz);
  const a=-side*pads.aft/(R*incidence),b=-side*pads.fore/(R*incidence);
  const da=-pads.aftGap/incidence,db=-pads.foreGap/incidence;
  // A single loaded pad suffices if its reaction clears the opposite end.
  // Otherwise both bear. Reactions are unilateral: no pad can pull.
  const aft=da/(1+a*a),fore=db/(1+b*b);
  let normal,turn;
  if(aft>0&&aft*(1+a*b)>=db-1e-10){
    normal=aft;turn=a*aft;
  }else if(fore>0&&fore*(1+a*b)>=da-1e-10){
    normal=fore;turn=b*fore;
  }else{
    turn=(db-da)/(b-a);
    normal=da-a*turn;
  }
  const yaw=turn/R;
  next.heading+=yaw;
  next.x+=normal*e.nx;next.z+=normal*e.nz;
  // Rotation can bring the end of a different strip into the hull span.
  // Recheck the actual pose and remove any remaining geometric overlap.
  // Leave 10 nm for roundoff at large projected map coordinates.
  const residual=fenderLift(next,face)+1e-8;
  next.x+=residual*e.nx;next.z+=residual*e.nz;
  return {normal:(normal+residual)/dt,yaw:yaw/dt};
}
