import {KNOT} from './units.js';
import {helmForce} from './shaft-flow.js';

// Two generic ferry fits. Each rudder sees only its own ahead race.
// Pitch, RPM, effective area and velocities are game estimates, not trials.
export const ferryCpp=p=>p.appearance==='ferry145'||p.appearance==='ferry144';
export const ferryKeys=p=>p.appearance==='ferry145'?['main']:['port','starboard'];
export function ferryBlade(b,key,dt,pitch,angle){
  const p=b.spec,rated=p.appearance==='ferry145'?145:150;
  const demand=rated*(.72+.28*Math.abs(pitch));
  const rpm=b[key+'RPM']=demand+((b[key+'RPM']??demand)-demand)*Math.exp(-dt/1.8);
  b[key+'Pitch']=pitch;
  const ahead=Math.max(0,pitch)*Math.sqrt(rpm/rated);
  // A turning CPP at flat pitch shadows most of the rudder. Running
  // astern does not put the ahead race back on this blade.
  const exposed=.085+.915*Math.min(1,ahead/.26);
  const water=Math.abs(b.speed)*exposed;
  const race=ahead*7.5;
  const flow=b[key+'Flow']=Math.hypot(water,race);
  const force=b[key+'Blade']=helmForce(p,flow,angle,0)*(b.speed<0&&pitch<=0?-1:1);
  return force;
}

// Normalize each blade against the old steady-ahead turning trial. A
// residual when coasting is allowed. Neither heading nor yaw is reset.
export function ferrySteerage(b,dt,angle){
  const p=b.spec,keys=ferryKeys(p);
  let force=0;
  for(const key of keys){
    const delivered=key==='main'?b.thrust:b[key+'Thrust'];
    const target=Math.sign(delivered)*Math.sqrt(Math.abs(delivered));
    const idle=!b.throttle&&!b.pivot;
    const previous=b[key+'Pitch']??target;
    let pitch=idle?previous*Math.exp(-dt/.67):target+(previous-target)*Math.exp(-dt/.65);
    if(Math.abs(pitch)<.0005)pitch=0;
    force+=ferryBlade(b,key,dt,pitch,angle);
  }
  b.helmMoment=force*p.length*.42/keys.length;
  const speed=Math.max(.25,Math.abs(b.speed)),ratio=Math.min(1,speed/(p.maxKnots*KNOT));
  // The calibration uses nominal area and mass so a specified rudder
  // area or displacement still changes delivered turning authority.
  const nominal={length:p.length,beam:p.beam,draft:p.draft};
  const reference=helmForce(nominal,Math.hypot(speed,7.5*ratio*Math.sqrt(.72+.28*ratio)),angle,0);
  return reference?Math.min(1.35,Math.abs(force/reference)/keys.length):0;
}
