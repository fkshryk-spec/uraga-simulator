import {mercator,longitude,latitude,rad,clamp,wrap} from './watch-geo.js';

export const smooth=x=>{const v=clamp(x,0,1);return v*v*(3-2*v);};
export const earthZoom=(w,h)=>Math.log2(Math.min(h*.80,w*.89)*Math.PI/512);
const omissions=[[123.3,25.64,124.7,26.1],[131.77,37.18,131.98,37.31]];
export const restricted=(lo,la)=>omissions.some(([w,s,e,n])=>lo>=w&&lo<=e&&la>=s&&la<=n);
// Project once for both the flat chart and 3D tile queues. Suppress even
// partially intersecting terrain tiles, regardless of the camera centre.
export const omittedRects=omissions.map(([w,s,e,n])=>{
  const a=mercator(w,n),b=mercator(e,s);
  return [a.x,a.y,b.x,b.y];
});
export const omitTerrain=(i,j,n)=>omittedRects.some(([l,t,r,b])=>i<r*n&&i+1>l*n&&j<b*n&&j+1>t*n);
// Approximate subsolar point for illumination, including equation of time.
export function sunPosition(ms){
  const days=ms/86400000-10957.5;
  const g=(357.529+.98560028*days)*rad;
  const lambda=(280.459+.98564736*days+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad;
  const e=(23.439-.00000036*days)*rad;
  const dec=Math.asin(Math.sin(e)*Math.sin(lambda));
  const ra=Math.atan2(Math.cos(e)*Math.sin(lambda),Math.cos(lambda));
  const lo=ra-(280.46061837+360.98564736629*days)*rad;
  return [Math.cos(dec)*Math.sin(lo),Math.sin(dec),Math.cos(dec)*Math.cos(lo)];
}
// Camera basis in ECEF. Inverse picking rejects sky and back hemisphere.
export function globeProjection(cam){
  const lo=longitude(cam.x)*rad,la=latitude(cam.y)*rad;
  const A=Math.sin(lo),B=Math.cos(lo),C=Math.sin(la),D=Math.cos(la);
  const up=[-A*C,D,-B*C],right=[B,0,-A],front=[A*D,C,B*D];
  const r=cam.scale/(2*Math.PI*Math.pow(D,smooth((cam.zoom-3)/4)));
  const {co,si,width:w,height:h}=cam;
  const east=right.map((v,i)=>v*co-up[i]*si),north=right.map((v,i)=>v*si+up[i]*co);
  function project(lon,lat){
    const x=lon*rad-lo,y=lat*rad,b=Math.cos(y),a=Math.sin(y);
    const v=b*Math.cos(x);
    if(D*v+C*a<=0)return null;
    const u=Math.sin(x)*b,n=D*a-C*v;
    return [w*.5+r*(u*co-n*si),h*.5-r*(n*co+u*si)];
  }
  function pick(i,j){
    const a=(i-w*.5)/r,b=(h*.5-j)/r,t=1-a*a-b*b;
    if(t<0)return null;
    const p=front.map((v,k)=>v*Math.sqrt(t)+east[k]*a+north[k]*b);
    return mercator(Math.atan2(p[0],p[2])/rad,Math.asin(clamp(p[1],-1,1))/rad);
  }
  return {r,front,east,north,project,pick};
}
export function nearestArea(areas,lon,lat){
  let best,score=Infinity;
  for(const a of areas){
    if(!a.id)continue;
    const km=111.32*Math.hypot((wrap((a.lon-lon)/360+.5)-.5)*360*Math.cos(lat*rad),a.lat-lat);
    if(km<(a.kind==='port'?8:14)&&km<score){score=km;best=a;}
  }
  return best;
}
export function flight(from,to,z,f){
  const delta=wrap(to.x-from.x+.5)-.5;
  const span=Math.hypot(delta,to.y-from.y);
  const top=Math.max(1.9,Math.log2(2.1/Math.max(.00001,span)));
  const apex=Math.min(z,from.zoom,top);
  const between=apex<Math.min(z,from.zoom)-.35;
  const q=smooth(between?(f-.2)/.6:z>from.zoom+3?f*1.65:f);
  const zoom=between?(f<.5?from.zoom+(apex-from.zoom)*smooth(f*2):apex+(z-apex)*smooth(f*2-1)):from.zoom+(z-from.zoom)*smooth(f);
  return {x:wrap(from.x+delta*q),y:from.y+(to.y-from.y)*q,zoom};
}
