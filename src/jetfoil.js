import {KNOT} from './units.js';

// Through-water speed, not engine order or speed over ground. The 15/25/35 kt
// endpoints are published. Interpolation, foil deployment, handling and
// actuator coefficients are simulation estimates (JETFOIL30.md).
function smooth(knots,lo,hi){
  const t=Math.min(1,Math.max(0,(knots-lo)/(hi-lo)));
  return t*t*(3-2*t);
}
export const foilExtension=knots=>smooth(knots,4,12);
export const foilLift=knots=>smooth(knots,15,25);
// The hull clears at 25 kt. Stable foilborne running follows at 35 kt.
export const foilStage=knots=>knots<=15?'hull':knots<35?'rising':'foil';
export const foilDraft=knots=>2.2+2.7*foilExtension(knots)-3.05*foilLift(knots);

// Two waterjets under a common command at sea. The harbour panel instead
// resolves the two reversing buckets and the bow tunnel independently.
export function stepJetfoil(b,dt,helm,waveDrag,gradient){
  const p=b.spec,v=b.speed,lift=foilLift(v/KNOT);
  const dir=Math.sign(b.throttle);
  if(b.shaft&&dir!==b.shaft)b.neutralTime+=dt;
  if(!b.shaft||dir===b.shaft||b.neutralTime>=p.shiftDelay){
    b.shaft=dir;b.neutralTime=0;
  }
  const target=b.shaft===dir?b.throttle*Math.abs(b.throttle):0;
  const lag=target<b.thrust?p.thrustLag*.4:p.thrustLag;
  b.thrust+=(target-b.thrust)*-Math.expm1(-dt/lag);
  const command=Math.sign(b.thrust)*Math.sqrt(Math.abs(b.thrust));
  const desired=command*(command<0?p.reverseKnots:p.maxKnots)*KNOT;
  // Hump resistance peaks during take-off. Once clear of the surface, less
  // hull is exposed to wave drag. Reverse jet deflection adds braking.
  const load=1+waveDrag*(1-.75*lift)+(.12-.08*lift)*helm*helm;
  const acceleration=(desired-v*load)/(3.8+2*lift);
  const ahead=.165-.015*lift-.06*lift*(1-lift);
  const brake=.28+.22*lift+Math.max(0,-command)*Math.min(1,Math.max(0,v)/(12*KNOT))*2.5;
  b.speed+=dt*Math.max(-brake,Math.min(ahead,acceleration));
  const mean=(v+b.speed)/2;
  // Deflected thrust acts aft while hullborne. In flight blend to a
  // coordinated, bank-limited turn rather than a submerged rudder.
  const side=-(1-lift)*command*Math.sin(helm*Math.PI/6)*.18;
  const jetSpeed=Math.sign(command)*Math.min(Math.abs(desired),Math.abs(v)+.1*Math.abs(desired));
  const hullTurn=helm*jetSpeed/(.5*p.turnRatio*p.length);
  const coordinated=9.80665*Math.tan(helm*p.bankDeg*Math.PI/180)/Math.max(1,mean);
  const yaw=b.yawRate;
  b.yawRate+=(hullTurn*(1-lift)+coordinated*lift+gradient-yaw)*-Math.expm1(-dt/p.yawLag);
  const sway=b.harbourSway||0;
  b.harbourSway=sway+(side*3-sway)*-Math.expm1(-dt/3);
  const turn=.5*(yaw+b.yawRate)*dt,track=b.heading+turn*.5;
  const across=.5*(b.harbourSway+sway);
  b.x+=(Math.sin(track)*mean+Math.cos(track)*across)*dt;
  b.z+=(-Math.cos(track)*mean+Math.sin(track)*across)*dt;
  b.heading+=turn;
}
