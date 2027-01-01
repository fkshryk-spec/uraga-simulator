// Offshore dead reckoning for the separate historical voyage. All directions
// in the API are true degrees, clockwise from north. Wind comes FROM, tidal
// and displacement components point TO. Neither coast nor route is moved here.
import {KNOT} from './units.js';
import {adjustCanvas,rigDefaults,sailStep,windLeg} from './wind-rig.js';
import {rigVectors} from './rig-vectors.js';

// Game reference lengths in m, speed limits in kt, drive and sail plan.
// The final three speeds, oar power and all sail areas are estimates. "screw"
// does not imply a lifting mechanism. Preserve the common rig's lifting
// propeller model on the 48.8 m screw auxiliary.
const hulls={
  powhatan:[77.32,11,'paddle'],kanrin:[48.8,6,'lift'],kaiyo:[72.8,10,'screw'],
  roanoke:[80.4,8.8,'screw'],niagara:[100.23,14.5,'screw'],
  // Japan Hydrographic Association, Suiro 161, p. 23, table 1.
  // https://www.jha.or.jp/jp/shop/products/suiro/pdf/suiro161.pdf#page=23
  susquehanna:[78.3336,8,'paddle'],mississippi:[69.7992,8,'paddle'],
  benten:[32,7,'oars'],wasen:[11.7,5,'oars'],kobune:[3.6,3,'oars']
};
const spec=Object.fromEntries(Object.entries(hulls).map(([id,[length,maxKnots,drive]])=>
  [id,{length,maxKnots,drive,aheadGain:1}]));
const D=Math.PI/180;
const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const wrap=deg=>((deg%360)+360)%360;
const signed=deg=>wrap(deg+180)-180;
function profile(id){
  if(!Object.hasOwn(spec,id))throw new Error('Unknown voyage hull');
  return spec[id];
}

// Only JSON data in this object. x and z are the local, continuous metre
// coordinates used for tack selection, independent of longitude wrapping.
export function embassyRig(id,headingDeg=0){
  profile(id);
  return {...rigDefaults(),id,heading:wrap(finite(headingDeg)),speed:0,heel:0,
    x:0,z:0,thrust:0,sway:0,requested:'steam',engine:1};
}

// Advances a saved rig, returning the integral displacement (metres) plus
// instantaneous heading, STW, COG, SOG and the instrument vectors at the end.
// engine 0..1 is a normalized order, not a measured horsepower curve.
export function stepEmbassy(r,dtSeconds,input={}){
  const p=profile(r.id),oars=p.drive==='oars';
  const want=wrap(finite(input.target,r.heading));
  const port=!!input.port;
  const request=['steam','mix','sail'].includes(input.mode)?input.mode:r.requested;
  const reef=['auto','low','half','full','off'].includes(input.reef)?input.reef:r.reef;
  const power=clamp(finite(input.engine,r.engine),0,1);
  const canAssist=power>0;
  const upwind=(input.upwind??r.upwind)==='engine'?'engine':'tack';
  const mode=port||r.id==='kobune'?'steam':request;
  const route=input.auto!==false;
  if(mode!==r.mode||upwind!==r.upwind||reef!==r.reef||!route||port){
    r.assist=false;r.leg=null;r.tack=0;
  }
  r.from=wrap(finite(input.from,r.from));
  r.ms=clamp(finite(input.ms,r.ms),0,25);
  if(input.brace!=null)r.brace=input.brace==='auto'?'auto':clamp(finite(input.brace),-65,65);
  Object.assign(r,{engine:power,mode,requested:request,upwind,reef,inPort:port});
  const b={spec:p,x:r.x,z:r.z,heading:r.heading*D,speed:r.speed*KNOT,rig:r,
    thrust:r.thrust,sailHeel:r.heel*D,windDrive:{sway:r.sway}};
  const current={vx:finite(input.currentEast),vz:-finite(input.currentNorth)};
  const sim={own:b,current,automatic:{mode:'hold'}};
  // Project the supplied signed distance to the active great circle onto
  // this local leg. windLeg updates the side as the vessel moves within dt.
  const track=Number.isFinite(input.crossTrack)?{
    heading:want*D,x:r.x-input.crossTrack*Math.cos(want*D),
    z:r.z-input.crossTrack*Math.sin(want*D)
  }:null;
  // Use the existing lifting-screw logic in sailStep. The voyage, rather
  // than the modern port atlas, supplies the harbour boundary.
  const historical={world:true,key:r.id==='kanrin'?'bark488':r.id,rig:r,complete:port};
  const speedLimit=oars?Math.min(p.maxKnots,3):p.maxKnots;
  let remaining=Math.max(0,finite(dtSeconds)),helm=want,vx=0,vz=0;
  let east=0,north=0,shaft=0,sail=0;
  do{
    // Correct the ground track on a steady leg, but never edit the
    // displacement to force a fix on the desired line. In manual mode the
    // request is a heading. A large current may defeat the available speed.
    const cross=current.vx*Math.cos(want*D)+current.vz*Math.sin(want*D);
    const drift=cross+(b.windDrive?.sway??0)*Math.cos(b.heading-want*D);
    const correction=route&&!r.tack&&b.speed>.5?
      Math.asin(clamp(drift/b.speed,-.42,.42))/D:0;
    const aim=wrap(want-correction);
    // An auxiliary can start with its sails alone. Bypass the low-speed
    // motor kick of harbour manoeuvring, not the shared no-go sector or
    // the option to use the engine for a headwind.
    if(route&&mode!=='steam'){
      const v=b.speed;
      b.speed=Math.max(v,1.21);
      // When approaching a waypoint or confined waters, do not send a
      // square-rigger on a long cross-channel tack. Leave the saved choice
      // untouched, so it applies again once the track opens out.
      r.upwind=canAssist?(input.confined?'engine':upwind):'tack';
      if(!canAssist)r.assist=false;
      if(r.ms<.5&&!canAssist){
        r.tack=0;r.leg=null;helm=want;
      }else{
        helm=wrap(windLeg(sim,aim*D,track,v)/D);
        if(!canAssist)r.assist=false;
      }
      b.speed=v;r.upwind=upwind;
    }else{r.tack=0;r.assist=false;r.leg=null;helm=aim;}
    const previous=b.heading,error=signed(helm-previous/D);
    // Shorter steps at changes of tack and during sail handling. The
    // closed-form speed relaxation is stable even on a 60 s ocean step.
    const moving=Math.abs(error)>.5||Math.abs((r.goal??r.canvas)-r.canvas)>.001||r.lift>0&&r.lift<1;
    const dt=Math.min(remaining,moving?3:10);
    const rate=clamp(125/p.length,1.25,7);
    b.heading=wrap(previous/D+clamp(error,-rate*dt,rate*dt))*D;
    const engineLimit=adjustCanvas(sim,p.maxKnots);
    sim.bakumatsu=historical;
    sailStep(sim,dt);
    sim.bakumatsu=null;
    const raised=r.lift>1e-8;
    shaft=raised||mode==='sail'&&!r.assist?0:Math.min(speedLimit*power,engineLimit);
    b.thrust=(shaft/p.maxKnots)**2;
    // The polar, actual canvas, stalled sails and trim correction are
    // already included in load. Do not apply lift or drag a second time.
    sail=mode==='steam'||r.assist?0:p.maxKnots*Math.sqrt(Math.max(0,b.windDrive?.load??0));
    const goal=KNOT*Math.min(p.maxKnots,Math.hypot(shaft,sail));
    const tau=Math.max(5,p.length*(goal>=b.speed ? .43 : .68));
    const change=-Math.expm1(-dt/tau);
    const advance=goal*dt+(b.speed-goal)*tau*change;
    b.speed+=(goal-b.speed)*change;
    if(!goal&&b.speed<1e-6)b.speed=0;
    const mid=previous+signed((b.heading-previous)/D)*D/2;
    const side=b.windDrive?.sway??0;
    const dx=advance*Math.sin(mid)+(side*Math.cos(mid)+current.vx)*dt;
    const dz=-advance*Math.cos(mid)+(side*Math.sin(mid)+current.vz)*dt;
    east+=dx;north-=dz;b.x+=dx;b.z+=dz;
    remaining-=dt;
  }while(remaining>1e-8);
  r.speed=b.speed/KNOT;r.heading=wrap(b.heading/D);r.heel=b.sailHeel/D;
  r.thrust=b.thrust;r.sway=b.windDrive?.sway??0;r.x=b.x;r.z=b.z;
  vx=b.speed*Math.sin(b.heading)+r.sway*Math.cos(b.heading)+current.vx;
  vz=-b.speed*Math.cos(b.heading)+r.sway*Math.sin(b.heading)+current.vz;
  const sog=Math.hypot(vx,vz)/KNOT;
  const course=sog>1e-7?wrap(Math.atan2(vx,-vz)/D):r.heading;
  return {heading:r.heading,course,speed:r.speed,sog,east,north,helm,
    mode:r.assist?'steam':mode,tack:r.tack,assist:r.assist,oars,
    canvas:r.canvas,yard:r.yard,heel:r.heel,lift:r.lift,shaft,sail,
    vectors:rigVectors(sim)};
}
