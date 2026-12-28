import {KNOT} from './units.js';

// NOAA, US Coast Pilot 5, ch. 3 §§129, 135–137
// https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C03_WEB.pdf#page=9
// Offshore passage averages: Havana 1 kt ENE, Fowey Rocks 2.5 kt N.
// The bend, blending distances and harbour fade are illustrative, not observations.
function smooth(x){
  const u=Math.max(0,Math.min(1,x));
  return u*u*(3-2*u);
}
export function floridaCurrent(station,time){
  const {lon,lat}=station;
  const bend=smooth((lat-23.65)/1.9);
  const cuba=smooth((lat-23.20)/.30);
  const coast=smooth((lat-25.28)/.35)*(1-smooth((lon+80.086)/.095));
  const speed=(1+1.5*bend)*KNOT*cuba*(1-coast);
  const direction=67.5*(1-bend),rad=direction*Math.PI/180;
  return {speed,direction:speed?direction:null,vx:speed*Math.sin(rad),vz:-speed*Math.cos(rad),
    time,station,source:'フロリダ海流・推定 / Florida Current estimate · NOAA US Coast Pilot 5, Ch. 3 §§135–137'};
}
