import {KNOT} from './units.js';
// Orthographic camera in normalized Web Mercator coordinates. Wrap x only.
export const rad=Math.PI/180;
export const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const wrap=x=>x-Math.floor(x);
export const dx=x=>x-Math.round(x);
export const mercator=(lon,lat)=>({x:lon/360+.5,y:.5-Math.asinh(Math.tan(clamp(lat,-85.05112878,85.05112878)*rad))/(2*Math.PI)});
export const longitude=x=>x*360-180;
export const latitude=y=>Math.atan(Math.sinh((.5-y)*2*Math.PI))/rad;
export const metres=lat=>40075016.686*Math.cos(lat*rad);

export function camera({x,y,zoom,bearing,tilt},width,height){
  const scale=512*2**zoom,co=Math.cos(bearing*rad),si=Math.sin(bearing*rad);
  const pitch=Math.cos(tilt*rad),up=Math.sin(tilt*rad);
  function project(u,v,h=0){
    const a=dx(u-x)*scale,b=(v-y)*scale;
    return [width/2+a*co+b*si,height/2+(b*co-a*si)*pitch-h*up];
  }
  function ground(i,j){
    const a=(i-width/2)/scale,b=(j-height/2)/scale/pitch;
    return {x:x+a*co-b*si,y:y+a*si+b*co};
  }
  const halfX=(width*Math.abs(co)+height*Math.abs(si)/pitch)/(2*scale);
  const halfY=(width*Math.abs(si)+height*Math.abs(co)/pitch)/(2*scale);
  const extent=[x-halfX,Math.max(0,y-halfY),x+halfX,Math.min(1,y+halfY)];
  const bounds=[longitude(extent[0]),latitude(extent[3]),longitude(extent[2]),latitude(extent[1])];
  return {x,y,zoom,bearing,tilt,width,height,scale,pitch,up,co,si,project,ground,extent,bounds};
}

// Keep edge tiles that intersect the rotated viewport. Overzoom at street level.
export function tilesFor(cam){
  const [l,t,r,b]=cam.extent;
  const z=clamp(Math.floor(cam.zoom),0,14),n=2**z,tiles=[];
  for(let j=Math.floor(t*n);j<Math.ceil(b*n);j++)for(let i=Math.floor(l*n);i<Math.ceil(r*n);i++){
    const half=cam.scale/n*(Math.abs(cam.co)+Math.abs(cam.si))/2;
    const [px,py]=cam.project((i+.5)/n,(j+.5)/n);
    if(Math.abs(px-cam.width/2)>cam.width/2+half||Math.abs(py-cam.height/2)>cam.height/2+half*cam.pitch)continue;
    const col=((i%n)+n)%n;
    tiles.push({i,j,z,n,key:z+'/'+col+'/'+j,rank:Math.hypot(px-cam.width/2,py-cam.height/2)});
  }
  return tiles.sort((a,b)=>a.rank-b.rank);
}

export function motion(ship,seconds){
  if([1,5,6].includes(ship.navStatus)||ship.observed&&ship.reportedCog==null)return ship.origin;
  const s=ship.sog*KNOT*seconds/metres(ship.lat),a=ship.cog*rad;
  return {x:ship.origin.x+Math.sin(a)*s,y:ship.origin.y-Math.cos(a)*s};
}
export function trackPoints(track,ship,credit){
  const p=track?.properties,g=track?.geometry,list=[];
  if(g?.type!=='LineString'||Number(p?.mmsi)!==ship.id||!Array.isArray(p.times)||
    !Array.isArray(g.coordinates)||p.times.length!==g.coordinates.length)return list;
  let prev=null;
  const breaks=new Set(Array.isArray(p.breaks)?p.breaks:[]);
  const attribution=track.attribution??p.attribution;
  const owners=attribution&&typeof attribution==='object'&&!Array.isArray(attribution)?Object.keys(attribution):[];
  const allCleared=owners.length>0&&owners.every(credit);
  g.coordinates.forEach((pair,i)=>{
    const source=Array.isArray(p.source)?p.source[i]:p.source;
    const time=Date.parse(p.times[i]);
    if(!Array.isArray(pair)||!Number.isFinite(pair[0])||!Number.isFinite(pair[1])||Math.abs(pair[0])>180||
      Math.abs(pair[1])>90||!Number.isFinite(time)||time<ship.seen-3600000||time>ship.seen||!(source?credit(source):allCleared)){
      prev=null;return;
    }
    const {x,y}=mercator(...pair),dt=prev?(time-prev.time)/1000:0;
    const start=!prev||breaks.has(i)||dt<=0||dt>300||
      Math.hypot(dx(x-prev.x),y-prev.y)*metres(pair[1])>100+dt*55;
    list.push(prev={x,y,time,start});
  });
  return list;
}
