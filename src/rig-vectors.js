// Read-only sailing instruments. World coordinates and SI units follow
// dynamics.js (+x east, +z south). deg points downstream, from is its reciprocal.
import {KNOT} from './units.js';

const rad=Math.PI/180;
const finite=n=>Number.isFinite(n)?n:0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const bearing=n=>((n%360)+360)%360;
const relative=n=>bearing(n+180)-180;
function vector(x,z){
  const mag=Math.hypot(x,z);
  if(mag<1e-9)return {x:0,z:0,mag:0,deg:null,from:null};
  const deg=bearing(Math.atan2(x,-z)/rad);
  return {x,z,mag,deg,from:bearing(deg+180)};
}

// Estimate relative turn response per unit helm at the current water speed.
// Match cadetFlow in dynamics.js without writing RPM/pitch to the boat.
function steerage(b){
  const p=b.spec,speed=Math.abs(finite(b.speed)),top=finite(p.maxKnots)*KNOT;
  if(top<=0||!speed)return 0;
  const wash=Math.sqrt(Math.max(0,finite(b.thrust)))*top;
  const base=p.pitch==='CPP'?.12:.44;
  const flow=p.cadet&&!b.windDrive?.disengaged?
    base+(1-base)*Math.min(1,wash/Math.max(.55,speed)):1;
  const minimum=finite(p.telegraph?.steerageKt)*KNOT;
  return Math.min(1,speed/top)*flow*(minimum>0?Math.min(1,speed/minimum):1);
}

// q A C, in newtons. CL, CD and luff thresholds estimate one equivalent
// sail, not measured coefficients. wind-rig.js uses a bounded correction
// derived from the force direction and luffing, not an additional engine.
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/
function loads(wind,area,awa,yard,stalled){
  // Yard angle is measured from athwartships. A square sail has the same
  // chord line at angles alpha and alpha+180°, including on the other tack.
  const alpha=((awa??0)+yard-90)*rad;
  const sin=Math.sin(alpha);
  const luffing=area>0&&wind.mag>.05&&(stalled||Math.abs(sin)<Math.sin(4*rad));
  const cl=luffing?0:.98*Math.sin(2*alpha);
  const cd=luffing?.04:.065+1.06*sin*sin;
  // Multiplying by the wind vector itself supplies the second speed factor.
  const scale=.5*1.225*area*wind.mag;
  const lift=vector(-wind.z*scale*cl,wind.x*scale*cl);
  const drag=vector(wind.x*scale*cd,wind.z*scale*cd);
  const force=vector(lift.x+drag.x,lift.z+drag.z);
  return {lift,drag,force,luffing};
}

// Null suppresses the chart in power/rowing modes. All velocity vectors
// use m/s, areas m², angles degrees (positive relative angles to starboard).
export function rigVectors(sim){
  const b=sim?.own,r=sim?.bakumatsu?.rig??b?.rig;
  if(!b?.spec||!r||!['sail','mix'].includes(r.mode)||r.assist||r.inPort)return null;
  const p=b.spec,h=finite(b.heading),heading=bearing(h/rad);
  const sin=Math.sin(h),cos=Math.cos(h);
  const from=bearing(finite(r.from)),ms=Math.max(0,finite(r.ms));
  const trueWind=vector(-ms*Math.sin(from*rad),ms*Math.cos(from*rad));
  const current=vector(finite(sim.current?.vx),finite(sim.current?.vz));
  // Use the simulation's actual displacement, including rudder drift and
  // docking forces. Fall back to instantaneous motion before the first tick.
  const side=finite(b.harbourSway)+finite(b.windDrive?.sway);
  const speed=finite(b.speed);
  const ground=Number.isFinite(sim.groundVx)&&Number.isFinite(sim.groundVz)?
    vector(sim.groundVx,sim.groundVz):
    vector(sin*speed+cos*side+current.x,-cos*speed+sin*side+current.z);
  const water=vector(ground.x-current.x,ground.z-current.z);
  const across=water.x*cos+water.z*sin;
  const leeway=vector(cos*across,sin*across);
  const apparentWind=vector(trueWind.x-ground.x,trueWind.z-ground.z);
  const awa=apparentWind.from==null?null:relative(apparentWind.from-heading);
  const canvas=clamp(finite(r.canvas),0,1);
  // Published totals in ships.json (36 sails, 2760 m²)
  // https://www.jstage.jst.go.jp/article/jime1966/22/1/22_1_2/_pdf#page=2
  // https://macf.jp/kaiwomaru/
  // Other rigs without recorded area use a geometric similarity estimate.
  const supplied=finite(p.sailArea)>0;
  const estimatedArea=!supplied||!!p.sailAreaEstimate;
  const fullArea=supplied?p.sailArea:2760*(Math.max(0,finite(p.length))/110.09)**2;
  const area=fullArea*canvas,yard=finite(r.yard),heel=finite(b.sailHeel)/rad;
  // The existing polar stops driving at 45° true. A failed tack can back
  // the sails through the slightly wider sector used by sailStep().
  const angle=Math.abs(relative(from-heading));
  const stalled=area>0&&ms>0&&(angle<=45||
    (r.maneuver==='failed'&&r.mode==='sail'&&angle<51));
  return {heading,canvas,area,fullArea,estimatedArea,yard,heel,awa,stalled,
    rudderFactor:steerage(b),trueWind,apparentWind,ground,water,current,leeway,
    ...loads(apparentWind,area,awa,yard,stalled)};
}
