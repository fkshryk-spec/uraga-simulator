import {KNOT} from './units.js';
// Reduced manoeuvring model. Per-shaft state is scalar so a trial copy of
// a vessel never changes the live brakes or the RPM decay.
export const coupled=p=>p.model==='escort'||p.appearance==='escort190'||p.model==='escort190'||p.appearance==='usCruiser';
export const shaftFit=p=>coupled(p)&&p.appearance!=='usCruiser'&&p.model!=='usCruiser';
export const maxRpm=p=>p.length>=200?135:p.length>=160?165:180;
export function shaftState(b,key){
  const locked=!!b[key+'Locked'],pitch=b.docking?.actual[key]??b[key+'Pitch']??Math.sign(b[key+'Thrust']||0)*Math.sqrt(Math.abs(b[key+'Thrust']||0));
  const idle=Math.abs(b.docking?.order[key]??(b.pivot||b.throttle||0))<1e-5;
  const rpm=locked?0:b[key+'RPM']??Math.abs(pitch)*maxRpm(b.spec);
  const free=idle&&Math.abs(pitch)<.005;
  return {rpm,locked,pitch:locked||free?0:pitch,idle,free,can:locked||free&&rpm<75&&Math.abs(b.speed)<=12*KNOT};
}
export function shaftBrake(b,key){
  if(!shaftFit(b.spec)||!['port','starboard'].includes(key))return false;
  const state=shaftState(b,key);
  if(!state.can)return false;
  b[key+'Locked']=!state.locked;b[key+'RPM']=0;
  if(b.docking)b.docking.actual[key]=0;
  b[key+'Thrust']=0;
  return true;
}
// At zero pitch the disrupted flow supplies little normal force even
// while making way. Residual windmilling and fixed drag are separate.
export function propFlow(b,key,dt,pitch){
  const p=b.spec,speed=Math.abs(b.speed),rated=maxRpm(p),fixed=b[key+'Locked'];
  const target=Math.min(1,Math.abs(pitch)*3);
  const rpmFree=Math.min(.46,speed*.044);
  const demand=rated*(target*(.43+.57*Math.abs(pitch))+(1-target)*rpmFree);
  const old=b[key+'RPM']??demand;
  const rpm=b[key+'RPM']=fixed?0:demand+(old-demand)*Math.exp(-dt/(old>demand?2.6:1.25));
  const wash=Math.sqrt(Math.abs(pitch)*rpm/rated)*p.maxKnots*KNOT;
  const axial=fixed?.035*speed:pitch>0?Math.min(speed*1.04+.28*wash,.08*speed+1.15*wash):.09*speed+.16*wash;
  b[key+'Flow']=axial;
  return axial;
}
export function brakeForces(b){
  const drag=b.speed*Math.abs(b.speed)*.00056;
  const left=b.portLocked?drag:0,right=b.starboardLocked?drag:0;
  return {surge:-left-right,moment:(right-left)*(b.spec.twinShaft?.spacingM??b.spec.beam*.44)*.5};
}
export function helmForce(p,flow,deg,side){
  const a=deg*Math.PI/180,area=p.steeringGear?.areaM2??p.length*(p.draft||4)*.014;
  const inflow=a+Math.atan2(side,Math.max(.1,flow))*.14;
  const mass=(p.displacementTons??p.length*p.beam*(p.draft||4)*.43)*1000;
  return .5*1025*area*flow*flow*1.45*Math.sin(inflow)*Math.cos(a)/mass;
}
