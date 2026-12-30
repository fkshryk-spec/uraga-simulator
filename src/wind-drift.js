import {gear} from './anchor.js';
import {seaConditions} from './weather.js';

// Body axes. The wind direction points upwind. Simplified lateral air load,
// quadratic water resistance and speed-dependent damping. Wind heel is omitted.
// Store sway on the hull so that a rewind restores its inertia as well.
export function windStep(b,w,dt){
  if(!w){b.windSway=0;return 0;}
  const p=b.spec,{side,mass,small}=gear(p);
  const cs=Math.cos(b.heading),sn=Math.sin(b.heading);
  const air=Number.isFinite(w.from)?w.wind*Math.sin(b.heading-w.from*Math.PI/180):0;
  const v=b.windSway||0,a=air-v;
  const area=Math.max(1,p.length*(p.draft||p.beam*.25));
  const force=.5*1.225*1.05*side*a*Math.abs(a)
    -.5*1025*area*v*(.9*Math.abs(v)+.075*Math.abs(b.speed));
  b.windSway=v+dt*force/(1.4*mass);
  // Estimated centre of wind pressure for this configuration. Uniform current
  // translates the vessel; a spatial velocity gradient enters the yaw balance.
  if(p.model==='escort'){
    const pressure=.5*1.225*1.05*side*a*Math.abs(a);
    b.yawRate+=dt*pressure*(.032*p.length)/(mass*(.25*p.length)**2);
  }
  const d=(v+b.windSway)*.5*dt;
  b.x+=cs*d;b.z+=sn*d;
  if(!small)return 0;
  const wave=seaConditions(w).wave,from=w.waveFrom??w.from;
  const facing=Number.isFinite(from)?Math.cos(from*Math.PI/180-b.heading)*Math.sign(b.speed):0;
  return Math.min(1.6,.25*wave*wave*(1+.6*facing));
}
