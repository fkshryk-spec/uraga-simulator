// CC BY 4.0, modified Open-Meteo / Copernicus Marine SMOC model data.
// Six fitted spectral lines, not JCG predictions or observed currents.
// See STRAIT-ESTIMATES.md and scripts/fit-nearby-streams.mjs.
import data from '../data/nearby-streams.json' with {type:'json'};

const start=Date.parse('2026-12-01T00:00:00+09:00');
const end=Date.parse('2027-01-07T23:00:00+09:00');
export const estimateWindow='2026/12/1 00:00 – 2027/1/7 23:00 JST';
export const nearbyStation=name=>Object.hasOwn(data.stations,name)?data.stations[name]:null;

export function nearbyStream(name,ms){
  const cell=nearbyStation(name);
  if(!cell||!Number.isFinite(ms)||ms<start||ms>end)return null;
  const phase=(ms-data.epoch)/3600000*Math.PI/180;
  let v=0;
  for(let i=0;i<data.frequency.length;i++){
    const a=phase*data.frequency[i];
    v+=cell.coeff[i*2]*Math.cos(a)+cell.coeff[i*2+1]*Math.sin(a);
  }
  // Positive component follows either the northbound or westbound half-axis.
  const west=cell.axis>=225&&cell.axis<315;
  const flow=west?(v<0?'E':'W'):(v<0?'S':'N');
  return {v,bearing:(cell.axis+(v<0?180:0))%360,flow,forecast:false,model:'SMOC'};
}
