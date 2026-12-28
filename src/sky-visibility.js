import {airportAxes} from './airport-axes.js';
import {portAreas} from './ports.js';
// Local skyglow estimates for rendering, not measured light pollution.
// Explicit urban centres bridge the gaps between neighbouring port charts.
// Arguments: east longitude, latitude, e-folding scale (km), peak strength.
const lights=[
  [139.78,35.55,17,1],[139.76,35.68,26,1],[139.65,35.45,15,.96],[139.74,35.30,10,.72],
  [140.08,35.59,16,.84],[139.91,35.36,11,.68],[139.77,35.19,10,.46],
  [135.45,34.66,23,1],[135.16,34.66,16,.92],[132.47,34.38,14,.82],[130.94,33.95,14,.79],
  [140.72,40.84,10,.74],[140.72,41.78,9,.72],[103.83,1.29,22,.99],[101.36,3,15,.87],
  ...Object.values(portAreas).filter(p=>p.lon!=null).map(p=>[p.lon,p.lat,14,.77]),
  ...airportAxes.map(([, ,x,y,u,v])=>[(x+u)/2,(y+v)/2,10,.95])
];
export function skyGlow({lon,lat}){
  const scale=111.32*Math.cos(lat*Math.PI/180);
  let glow=0;
  for(const [x,y,km,strength] of lights){
    const dy=(lat-y)*111.13;
    if(Math.abs(dy)>3*km)continue;
    const dx=((lon-x+540)%360-180)*scale;
    if(Math.abs(dx)>3*km)continue;
    glow=Math.max(glow,strength*Math.exp(-(dx*dx+dy*dy)/(km*km)));
  }
  return glow;
}
function smooth(a,b,x){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
// A continuous visual threshold. Brighter sky lowers the limiting magnitude.
// Elevation-dependent extinction and local lunar glare are applied per star.
export function nightVisibility({moon,phase,sun},glow){
  const altitude=Math.asin(sun[1])*180/Math.PI;
  const dark=smooth(1,7,-altitude),late=smooth(6,17,-altitude);
  const moonlight=phase**2*Math.sqrt(Math.max(0,moon[1]));
  const limit=-3.6+dark*5.1+late*4.95-glow*(.9*dark+3.45*late)-moonlight*2.4;
  return {limit,moonlight,galaxy:late*(1-glow)**3*(1-moonlight)**2};
}

