import {KNOT,trialHelm,fastHelm,helmLimit,helmResponse,turningRadius,yawTime} from './dynamics.js';

const rad=Math.PI/180;
const wrap=degrees=>((degrees%360)+360)%360;
const canSteer=b=>!b.pivot&&b.speed>=KNOT && b.throttle>=0;

// Use the same whole-degree heading the helmsman sees on the compass.
// While steering, repeat inputs step from the last order, even during a turn.
export function plannedHeading(b,deltaDeg){
  return wrap((b.steady?.target??Math.round(wrap(b.heading/rad)))+deltaDeg);
}
export function changeHeading(b,deltaDeg){
  if(!Number.isInteger(deltaDeg)||!deltaDeg||Math.abs(deltaDeg)>10||!canSteer(b))return false;
  const target=plannedHeading(b,deltaDeg);
  b.steady={target,holding:false};
  b.helm=b.rudder=0;
  b.counter=b.trial=b.result=null;
  return true;
}

// Invert the model's yaw gain, including the linear range near midships.
function bladeOrder(p,demand){
  const max=trialHelm(p);
  const edge=(p.smallHelmDeg||0)/max;
  const gain=helmResponse(p,edge);
  const value=Math.abs(demand);
  const fraction=value<gain ? edge*value/gain : value**(1/(p.rudderExponent??1));
  return Math.sign(demand)*fraction*max;
}

export function stepHeading(b,dt){
  const state=b.steady;
  if(!state)return;
  if(!canSteer(b)){
    b.steady=null;
    b.rudder=0;
    return;
  }
  const p=b.spec, tau=yawTime(p,b.speed);
  const error=(wrap(state.target-b.heading/rad+180)-180)*rad;
  // With a centred rudder, yaw decays exponentially and adds about tau*r.
  // Keep the blade centred once that remaining swing is inside tolerance.
  const coast=error-tau*b.yawRate;
  const tolerance=state.holding ? .03 : .008;
  if(Math.abs(error)<.04*rad && Math.abs(coast)<tolerance*rad &&
      Math.abs(b.actualRudder)<.03 && Math.abs(b.rudderVelocity)<.04){
    b.rudder=0;
    state.holding=!b.actualRudder && Math.abs(b.yawRate)<.002*rad;
    return;
  }
  state.holding=false;
  // Rate feedback requests opposite helm before the bow reaches the mark.
  // The bandwidth is bounded for the finite hydraulic response. Only the
  // requested angle changes here. stepBoat integrates all actual motions.
  const omega=Math.min(p.model==='pleasure'?2.2:.35,2.6/tau);
  const yaw=tau*omega**2*(error-.5*dt*b.yawRate)-Math.max(0,1.9*omega*tau-1)*b.yawRate;
  const angle=bladeOrder(p,yaw*turningRadius(p,b.speed)/b.speed);
  const limit=Math.min(helmLimit(p,b.speed),fastHelm(p,b.speed)?5:7);
  b.rudder=Math.max(-limit,Math.min(limit,angle));
}
