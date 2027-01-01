// SI units. Heading is clockwise from north, +x east and +z south.
import {shaftFit,propFlow,brakeForces,helmForce,maxRpm} from './shaft-flow.js';
import {ferryCpp,ferrySteerage,ferryKeys} from './ferry-cpp.js';
import {KNOT} from './units.js';
import {stepJetfoil} from './jetfoil.js';
import {screwProfile,walkFactor,washFactor} from './harbour-force.js';
export {KNOT};
// Existing yaw, resistance and turning-circle trials use 30° as their scale.
export const MAX_RUDDER = 30;
export const merchantGear=p=>p.rudderOrders==='merchant'&&isMerchant(p)&&!p.steam&&p.appearance!=='kurofune';
export function rudderRange(p){
  const hard=merchantGear(p)||p.mainRudder?35:MAX_RUDDER;
  return p.maxRudder>0?Math.min(hard,p.maxRudder):hard;
}
export const trialHelm=p=>p.mainRudder||p.cadet||p.guardType?rudderRange(p):Math.min(MAX_RUDDER,rudderRange(p));
export const isMerchant = spec => ['container','tanker','passenger','servicePatrol'].includes(spec.model);
const limit = x => Math.max(-1, Math.min(1, x));
const signedSquare = x => x * Math.abs(x);
// §3.2 uses a nominal 150 m for the escort sea trials. Preserve that
// calibration independently of the visible and collision hull dimensions.
const trialLength=p=>p.referenceLength??p.length;
const follow = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));

export function createBoat(spec, x = 0, z = 0, heading = 0) {
  return {
    spec, x, z, heading, speed: 0, yawRate: 0, harbourSway:0,
    throttle: 0, helm: 0, rudder: 0, actualRudder: 0, rudderVelocity: 0, counter: null,
    rudderTorqueKNm: 0, loadPressureBar: 0, thrust: 0, shaft: 0, neutralTime: 0, steady: null,
    pivot: 0, portThrust: 0, starboardThrust: 0, starboardShaft: 0, starboardNeutralTime: 0
  };
}

// Initialize a scenario (or sea trial) at steady straight-line speed.
export function setCruise(boat, knots) {
  const max = knots < 0 ? boat.spec.reverseKnots : boat.spec.maxKnots;
  boat.throttle = limit(knots / max);
  if(ferryCpp(boat.spec))for(const key of ferryKeys(boat.spec)){
    boat[key+'Pitch']=boat.throttle;
    delete boat[key+'RPM'];
  }
  if(shaftFit(boat.spec)){
    boat.portLocked=boat.starboardLocked=false;
    boat.portPitch=boat.starboardPitch=boat.throttle;
    boat.portRPM=boat.starboardRPM=Math.abs(boat.throttle)*maxRpm(boat.spec);
  }
  boat.speed = boat.throttle * max * KNOT;
  boat.harbourSway=0;
  if(boat.spec.steam){
    boat.steamRequest=boat.accepted=boat.throttle;boat.steamWait=0;
    boat.draught=knots>boat.spec.steam.naturalKt?1:0;
  }
  boat.thrust = signedSquare(boat.throttle);
  boat.shaft = Math.sign(boat.throttle);
  boat.pivot = boat.starboardNeutralTime = 0;
  boat.starboardShaft = boat.shaft;
  boat.portThrust = boat.starboardThrust = boat.thrust;
  boat.neutralTime = boat.rudder = boat.actualRudder = boat.yawRate = boat.helm = 0;
  boat.rudderVelocity = 0;
  boat.rudderTorqueKNm = boat.loadPressureBar = 0;
  boat.counter = null;
  boat.steady = null;
  boat.trial=boat.result=null;
  if(boat.spec.trialCircleM)boat.turnBuild=0;
  if(boat.spec.mainRudder){
    boat.turnDemand=boat.turnHeel=0;
    boat.shaftLoads=Array(boat.spec.shaftCount).fill(boat.thrust/boat.spec.shaftCount);
  }
  return boat;
}

// -1 turns the bow to port, +1 to starboard. Zero orders both shafts to stop
// without clearing actual thrust, way or angular momentum. The entry limit
// and split-power parameters are simulation choices, not operational data.
export function setPivot(boat, direction) {
  const pair = boat.spec.twinShaft;
  if (!pair || ![-1, 0, 1].includes(direction)) return false;
  if (direction && !(Math.abs(boat.speed) <= pair.maxEntryKt * KNOT)) return false;
  boat.throttle = 0;
  boat.pivot = direction;
  return true;
}

// Dwell in neutral before reversing pitch/thrust. On twin-shaft vessels
// the original shaft state records port, with a separate starboard timer.
// All state stays scalar so helm predictor copies cannot affect the boat.
function engineOrder(boat, dt, demand, shaft='shaft', neutral='neutralTime') {
  const direction = Math.sign(demand);
  if (boat[shaft] && boat[shaft] !== direction) {
    boat[neutral] += dt;
    if (boat[neutral] < boat.spec.shiftDelay) return 0;
  }
  boat[shaft] = direction;
  boat[neutral] = 0;
  return demand;
}

function driveGain(p, thrust, ahead) {
  return thrust >= 0
    ? p.aheadGain * thrust
    : p.asternGain * thrust / (1 + p.washout * Math.max(0, ahead) ** 4);
}

// Practical-speed response from the supplied uraga-realism model.
// Keep trial scaling separate from the mechanical stops and the speed interlock.
export function fastHelm(p,speed){
  return p.model==='escort' && Math.abs(speed)>=20*KNOT;
}
export function helmLimit(p,speed){
  return Math.min(rudderRange(p),fastHelm(p,speed)?20:Infinity);
}
export function turningRadius(p,speed){
  const factor=p.turnSpeedRefKt?
    (Math.min(30,Math.max(6,Math.abs(speed)/KNOT))/p.turnSpeedRefKt)**p.turnSpeedExponent:1;
  return trialLength(p)*p.turnRatio*factor/2;
}
export function helmResponse(p,helm){
  // A fractional exponent by itself would give infinite gain at midships.
  const linear=(p.smallHelmDeg||0)/trialHelm(p);
  if(linear && Math.abs(helm)<linear)return helm*linear**(p.rudderExponent-1);
  return Math.sign(helm)*Math.abs(helm)**(p.rudderExponent??1);
}

// First-order yaw response. Scale the time constant with ship length / STW.
// Bound the scaling at low speeds so a stopped ship sheds residual rotation.
export function yawTime(p,speed){
  return p.yawTimeRatio ? p.yawTimeRatio*trialLength(p)/Math.max(6*KNOT,Math.abs(speed)) : p.yawLag;
}

// One equivalent blade and actuator. Pump delivery limits speed, while
// hydrodynamic torque sets the pressure difference across the actuator.
function loadedRate(boat,orderError){
  const {steeringGear:g,rudderRate:freeRate=2.5}=boat.spec;
  if(!g)return freeRate;
  const angle=boat.actualRudder*Math.PI/180;
  const cn=6.13*g.aspectRatio/(g.aspectRatio+2.25)*Math.sin(angle);
  const normalN=.5*1025*g.areaM2*(boat.speed*g.inflowRatio)**2*cn;
  boat.rudderTorqueKNm=normalN*g.leverM/1000;
  const load=Math.abs(boat.rudderTorqueKNm)/g.ratedTorqueKNm;
  boat.loadPressureBar=load*g.ratedPressureBar;
  // Moving towards centre is metered too. The resisting load reduces
  // deliverable flow on the outward stroke only; relief limits overloads.
  if(orderError*angle<=0)return freeRate;
  return load>=1 ? 0 : freeRate*(1-g.fullLoadSlip*load);
}

// Follow-up steering with modulated hydraulic flow. A large error demands
// full flow. Near the target the servo closes down. Flow itself takes time
// to change sign, so a reversal does not instantly reverse blade velocity.
function stepSteering(boat, dt, target, max) {
  const {followLag=.5, flowLag=.11}=boat.spec;
  const error=target-boat.actualRudder;
  const available=loadedRate(boat,error);
  // MID is a metered automatic manoeuvre. A new explicit helm order
  // takes back full pump authority immediately, with normal flow lag.
  const rate=boat.counter||target===0 ? Math.min(available,boat.spec.returnRate??available) : available;
  const old=boat.rudderVelocity;
  if(!error && !old)return;
  const demand=rate ? rate*limit(error/(rate*followLag)) : 0;
  const velocity=follow(old,demand,dt,flowLag);
  // Exact integral of first-order flow for demand held over this time step.
  const travel=demand*dt+(old-velocity)*flowLag;
  const angle=boat.actualRudder+travel;
  if(Math.abs(error)<=Math.min(.005,rate*dt) && Math.abs(velocity)<.03){
    boat.actualRudder=target;
    boat.rudderVelocity=0;
  }else{
    boat.actualRudder=Math.max(-max,Math.min(max,angle));
    boat.rudderVelocity=Math.abs(angle)>=max?0:velocity;
  }
}

// Interpret the telegraph separately from delivered steam. A reduction
// shuts the inlet faster than the boilers can build up more steam.
function steamControl(b,dt){
  const {maxKnots,steam:g}=b.spec;
  if(b.accepted==null){b.steamRequest=b.accepted=b.draught=b.steamWait=0;}
  if(b.throttle!==b.steamRequest){
    b.steamRequest=b.throttle;b.steamWait=g.orderDelay;
  }
  b.steamWait=Math.max(0,b.steamWait-dt);
  if(b.steamWait<1e-8){b.steamWait=0;b.accepted=b.steamRequest;}
  const boost=b.accepted*maxKnots>g.naturalKt;
  b.draught=follow(b.draught,boost?1:0,dt,g.fanTime);
  const available=(g.naturalKt+(maxKnots-g.naturalKt)*b.draught)/maxKnots;
  return Math.min(available,b.accepted);
}

// One fixed simulation step. Apply time scaling by stepping more often.
function cadetFlow(b,v,top){
  const rotational=b.spec.pitch==='CPP';
  const load=Math.sign(b.thrust)*Math.sqrt(Math.abs(b.thrust));
  b.pitchRatio=rotational?load:Math.sign(load);
  b.rpmRatio=rotational?1:Math.abs(load);
  const wash=Math.max(0,load)*top;
  const sailing=b.windDrive?.disengaged;
  const inflow=sailing?1:rotational?.12:.44;
  return inflow+(1-inflow)*Math.min(1,wash/Math.max(.55,Math.abs(v)));
}
import {strokeDrive} from './cutter-stroke.js';
export function stepBoat(boat, dt, waveDrag=0, currentGradient=0) {
  const p = boat.spec;
  const top = p.maxKnots * KNOT;
  const v = boat.speed;
  // helm is the operator's order, rudder the steering gear's target (possibly
  // counter-rudder), and actualRudder the blade angle in degrees.
  const max = rudderRange(p);
  const cap=helmLimit(p,v);
  const target = Math.max(-cap,Math.min(cap,boat.rudder));
  const previous = boat.actualRudder;
  stepSteering(boat,dt,target,max);
  const helm = (previous + boat.actualRudder) / (2*trialHelm(p));
  if(p.model==='jetfoil30')return stepJetfoil(boat,dt,helm,waveDrag,currentGradient);
  // Force per unit mass, scaled by the characteristic braking acceleration.
  // Ahead motion can reduce the effectiveness of astern thrust.
  const accel = top ** 2 / (2 * trialLength(p) * p.stopRatio);
  const ahead = v / top;
  const reverse = v / (p.reverseKnots * KNOT);
  const demand=p.steam?steamControl(boat,dt):boat.throttle;
  const common = signedSquare(limit(demand));
  const close=Math.max(0,1-Math.abs(v)/(3*KNOT));
  const gear=close?screwProfile(p):null;
  // A short bell from rest does not need the time constant for reaching
  // ocean service power. Limit this correction to small delivered thrust.
  const starting=gear&&!p.steam?close*Math.max(0,1-Math.abs(boat.thrust)/.22):0;
  const lagSeconds=p.thrustLag-starting*Math.max(0,p.thrustLag-(1.7+p.length*.018));
  const cpp=shaftFit(p);
  const pair = p.twinShaft||(cpp&&{spacingM:p.beam*.44,yawRadiusRatio:.25});
  let drive, angularAccel = 0;
  if (pair) {
    if (boat.throttle) boat.pivot = 0;
    // Balance the opposing forces at zero way. Retain actual shaft thrust
    // on changes of order, including a return to coupled ahead/astern.
    const forward = pair.pivotAheadThrust;
    const back = -forward * p.aheadGain / p.asternGain;
    const left = boat.pivot ? (boat.pivot > 0 ? forward : back) : common;
    const right = boat.pivot ? (boat.pivot > 0 ? back : forward) : common;
    const port = engineOrder(boat, dt, left);
    const starboard = engineOrder(boat, dt, right, 'starboardShaft', 'starboardNeutralTime');
    const lag=(from,to)=>p.steam&&(from*to<0||Math.abs(to)<Math.abs(from))?p.steam.cutoff:boat.pivot?p.thrustLag:lagSeconds;
    boat.portThrust = follow(boat.portThrust, port, dt, lag(boat.portThrust,port));
    boat.starboardThrust = follow(boat.starboardThrust, starboard, dt, lag(boat.starboardThrust,starboard));
    boat.thrust = (boat.portThrust + boat.starboardThrust) / 2;
    if(boat.portLocked)boat.portThrust=0;
    if(boat.starboardLocked)boat.starboardThrust=0;
    const fp = driveGain(p, boat.portThrust, ahead);
    const fs = driveGain(p, boat.starboardThrust, ahead);
    drive = (fp + fs) / 2;
    // Each shaft supplies half the rated ship thrust at half the spacing
    // from the centreline. Izz = mass * radiusOfGyration², so mass cancels.
    angularAccel = accel * (fp - fs) * pair.spacingM / (4 * (p.length * pair.yawRadiusRatio) ** 2);
  } else {
    boat.thrust = follow(boat.thrust, engineOrder(boat, dt, common), dt, lagSeconds);
    if(p.mainRudder){
      // Four mechanically separate screws on a common telegraph. The
      // inboard and outboard pairs build thrust at slightly different rates.
      const previousLoads=boat.shaftLoads??[0,0,0,0];
      const load=boat.shaftLoads=previousLoads.map((old,i)=>follow(old,boat.thrust/p.shaftCount,dt,i===0||i===3?2.9:2.4));
      drive=driveGain(p,load[0]+load[1]+load[2]+load[3],ahead);
    }else drive = driveGain(p, boat.thrust, ahead);
  }
  if(p.cutter)drive=strokeDrive(boat,dt,drive);
  if(boat.windDrive){
    const w=boat.windDrive;
    drive=(w.disengaged?0:drive)+w.load;
    waveDrag+=w.resistance;
  }
  const drag = v >= 0 ? p.aheadGain * ahead ** 2 : -p.asternGain * reverse ** 2;
  // Boost the response to small lever changes at low speeds. Scaling
  // both terms preserves the equilibrium speed at each lever setting.
  const hullFactor = 1 + p.lowSpeedGain * (1 - Math.abs(boat.thrust)) ** 3
    * Math.max(0, 1 - Math.abs(ahead)) ** 2;
  // Resolve forces at the stern, including the kick of ahead wash with
  // hard helm while nearly stopped. Preserve both sway and yaw on STOP.
  const low=gear&&!boat.pivot?close:0;
  const angle=(previous+boat.actualRudder)*Math.PI/360;
  // Patrol jet steering follows the pump load, including coast-down.
  // Multiple waterjets are reduced to port and starboard groups.
  const authority=p.guardType&&p.pitch==='jet'
    ? Math.min(1,Math.sqrt(Math.abs(boat.thrust))*top/Math.max(.5,Math.abs(v)))
    :p.cadet?cadetFlow(boat,v,top):ferryCpp(p)?ferrySteerage(boat,dt,angle*180/Math.PI):1;
  const sin=Math.sin(angle);
  const wash=cpp?0:authority*low*washFactor(gear)*(gear?.pitch==='outboard'||gear?.pitch==='pod'?drive:Math.max(0,drive));
  const factor=accel*hullFactor*(1+2*starting*(1-Math.abs(common)));
  // Cruise starts are already trimmed for steady ahead thrust. Walk on
  // starting ahead follows the excess thrust above that equilibrium.
  const unbalanced=drive<0?drive:Math.max(0,drive-Math.max(0,drag));
  let lateral=factor*(low*unbalanced*walkFactor(gear,drive<0)-wash*sin*Math.cos(angle));
  angularAccel-=.42*p.length*lateral/(.25*p.length)**2;
  let helmLoad=.65*helm**2;
  if(cpp){
    const arm=p.length*.42,inertia=(p.length*.25)**2;
    const brake=brakeForces(boat);
    const slip=boat.harbourSway||0;
    let normal=0;
    for(const key of ['port','starboard']){
      const f=boat[key+'Thrust'],pitch=Math.sign(f)*Math.sqrt(Math.abs(f));
      // The blade pitch can be flattened faster than residual hull thrust decays.
      const neutral=!boat.pivot&&!boat.throttle;
      const actual=neutral?(boat[key+'Pitch']??pitch)*Math.exp(-dt/.67):pitch;
      boat[key+'Pitch']=actual;
      const flow=propFlow(boat,key,dt,actual);
      normal+=(v<0&&f<0?-1:1)*helmForce(p,flow,angle*180/Math.PI,slip);
    }
    const torque=normal*arm;
    boat.helmMoment=torque;
    const reference=helmForce(p,Math.abs(v),30,0)*2;
    const targetRate=v/turningRadius(p,v);
    const calibration=reference>0?Math.min(1.9,Math.abs(targetRate)*inertia/(reference*arm*yawTime(p,v))):1;
    const scale=calibration*Math.max(.6,Math.min(2.25,Math.abs(helmResponse(p,helm)/(Math.sin(2*angle)||1))*.866));
    angularAccel+=(torque*scale+brake.moment)/inertia;
    lateral-=normal*scale*.32;
    boat.speed+=brake.surge*dt;
    helmLoad=.39*helm**2*Math.min(1,Math.abs(normal)/(reference||1));
  }else if(p.cadet){
    const loss=p.turnDrag*(helm<0?(p.portDrag??1):1);
    // The sails lose drive in irons. At reduced speed under canvas
    // the rudder remains in the free stream without the propeller jet.
    helmLoad=loss*Math.abs(helm)**1.6*(boat.windDrive?.disengaged ? .36 : 1);
  }else if(merchantGear(p)&&!p.trialCircleM){
    const loss=p.model==='passenger'?.12:Math.max(.36,p.stopRatio/p.aheadGain*.172-.53);
    helmLoad+=loss*Math.min(1,Math.max(0,Math.abs(helm)-1)*6)**2;
  }
  let surge=factor*(drive-wash*sin*sin-drag*(1+helmLoad*authority+waveDrag));
  if(p.appearance==='cadetSeiun'){
    // Report 101, figs. 3 and 7. Estimate deceleration, not a prescribed
    // position or stopping clock. Intermediate pitch settings are inferred.
    if(demand<0 && v>0){
      const astern=boat.cppAstern??={entry:Math.max(v,3*KNOT),elapsed:0};
      const high=Math.max(0,Math.min(1,(astern.entry/KNOT-8)/12.5));
      const rise=Math.min(1,(astern.elapsed+=dt)/(16.2+28.9*high));
      const decel=(.04113+.02033*high)*rise*(1+(-.224+.821*high)*v/astern.entry);
      surge+=(surge+decel+factor*drag*(helmLoad*authority+waveDrag))*common;
    }else delete boat.cppAstern;
  }
  boat.speed+=surge*dt;
  if(p.cutter)boat.speed=Math.max(-p.reverseKnots*KNOT,Math.min(p.maxKnots*KNOT,boat.speed));

  const midSpeed = (v + boat.speed) / 2;
  let radius = turningRadius(p,midSpeed);
  if(p.cadet&&helm<0)radius*=p.portRadius??1;
  if(p.trialCircleM){
    // The 1902 report gives a circle, but no rudder/time series. Blend
    // towards it only after sustained hard helm, never at helm application.
    const hard=Math.max(0,(Math.abs(helm)-.75)*4);
    boat.turnBuild=follow(boat.turnBuild||0,hard,dt,hard>.5?75:12);
    const settle=boat.turnBuild*hard;
    radius+=settle*(p.trialCircleM*.5-radius);
  }
  const oldYaw = boat.yawRate;
  let tau = yawTime(p,midSpeed);
  const steerage=p.telegraph?.steerageKt;
  const gain=steerage?Math.min(1,Math.abs(midSpeed)/(steerage*KNOT)):1;
  const response=helmResponse(p,helm);
  let rudderTurn=cpp?0:authority*gain*response*midSpeed/radius;
  if(p.mainRudder){
    const main=p.mainRudder;
    // Cascaded helm / yaw response, not a prescribed track. The auxiliary
    // blade stays amidships. Weak neutral damping prolongs yaw after MID.
    boat.turnDemand=follow(boat.turnDemand||0,rudderTurn,dt,main.responseSeconds);
    rudderTurn=boat.turnDemand;
    tau*=1+(main.coastRatio-1)*(1-Math.min(1,Math.abs(helm)*6));
  }
  // The local water rotation drives the same first-order response as the
  // rudder. Keep the helm order and actual blade angle independent.
  boat.yawRate = follow(oldYaw, rudderTurn + angularAccel*tau + currentGradient, dt, tau);
  const yaw = (oldYaw + boat.yawRate) / 2;
  if(p.mainRudder){
    // Outward heel follows lateral acceleration, starboard turn = port down.
    const angle=limit(yaw*midSpeed/.36)*p.mainRudder.heelDegrees*Math.PI/180;
    boat.turnHeel=follow(boat.turnHeel||0,angle,dt,4);
  }
  if(p.cadet){
    const outward=Math.atan(yaw*midSpeed/9.81)*1.45;
    boat.turnHeel=follow(boat.turnHeel||0,outward,dt,3.5);
  }
  const drift = -0.07 * limit(yaw * radius / top);
  const course = boat.heading + yaw * dt / 2 + drift;
  boat.heading += yaw * dt;
  const prev=boat.harbourSway||0;
  const swayTime=Math.max(1.5,Math.min(18,10*Math.sqrt(p.length/145)));
  boat.harbourSway=prev||lateral?follow(prev,lateral*swayTime,dt,swayTime):0;
  const side=.5*(prev+boat.harbourSway)+(boat.windDrive?.sway||0);
  boat.x += (Math.sin(course)*midSpeed+Math.cos(course)*side)*dt;
  boat.z += (-Math.cos(course)*midSpeed+Math.sin(course)*side)*dt;
}
