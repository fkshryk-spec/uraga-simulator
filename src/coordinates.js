import {offshorePosition} from './offshore.js';
import area from '../data/area.json' with {type:'json'};
const [lon0,lat0]=area.origin, [kx,kz]=area.metresPerDegree;
// Separate local planes keep sub-metre precision in the renderer. Their X
// intervals never touch, including the margin around each playable chart.
import {planeAt,planes} from './world.js';
export function project(lon,lat){
  const p=planeAt(lon,lat);
  return p?{x:p.x+(lon-p.lon)*p.kx,z:(p.lat-lat)*p.kz}:{x:(lon-lon0)*kx,z:(lat0-lat)*kz};
}
export function unproject({x,z}){
  if(z< -800000||z>800000&&z<6700000)return offshorePosition({x,z});
  const p=planes.find(p=>Math.abs(x-p.x)<p.kx*(p.span??1.1)&&Math.abs(z)<p.kz*(p.latSpan??1.5));
  return p?{lon:p.lon+(x-p.x)/p.kx,lat:p.lat-z/p.kz}:{lon:lon0+x/kx,lat:lat0-z/kz};
}
function dm(n,latitude){
  const value=Math.round(Math.abs(n)*60000);
  const degrees=Math.floor(value/60000);
  const minutes=((value%60000)/1000).toFixed(3).padStart(6,'0');
  return String(degrees).padStart(latitude?2:3,'0')+'°'+minutes+'′'+(latitude?(n<0?'S':'N'):(n<0?'W':'E'));
}
export function positionText(point){
  const {lon,lat}=unproject(point);
  return dm(lat,true)+'  '+dm(lon,false);
}
export const fixedEpoch=Date.parse(area.fixedJst);
export const timeFmt=new Intl.DateTimeFormat('en-GB',{timeZone:area.timeZone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:area.timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
