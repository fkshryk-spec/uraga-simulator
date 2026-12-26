import area from '../data/area.json' with {type:'json'};
const [lon0,lat0]=area.origin, [kx,kz]=area.metresPerDegree;
export const project=(lon,lat)=>({x:(lon-lon0)*kx,z:(lat0-lat)*kz});
export const unproject=({x,z})=>({lon:lon0+x/kx,lat:lat0-z/kz});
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
