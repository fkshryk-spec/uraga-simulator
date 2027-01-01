// Broad-phase per segment. Only clipped coastal polygons are available.
// The test concerns the point under the ship, not hull clearance or depth.
export function makeBoundary(rings){
  const edges=[];
  for(const ring of rings){
    for(let i=1;i<ring.length;i++){
      const [x,y]=ring[i-1],[u,v]=ring[i];
      edges.push({x,y,dx:u-x,dy:v-y,minX:Math.min(x,u),minY:Math.min(y,v),
        maxX:Math.max(x,u),maxY:Math.max(y,v)});
    }
  }
  return function crossing(lat,lon,nextLat,nextLon){
    if(Math.abs(nextLon-lon)>180)return false;
    const west=Math.min(lon,nextLon),south=Math.min(lat,nextLat);
    const east=Math.max(lon,nextLon),north=Math.max(lat,nextLat);
    const dx=nextLon-lon,dy=nextLat-lat;
    for(const e of edges){
      if(e.maxX<west||e.minX>east||e.maxY<south||e.minY>north)continue;
      const den=dx*e.dy-dy*e.dx;if(!den)continue;
      const t=((e.x-lon)*e.dy-(e.y-lat)*e.dx)/den;
      const s=((e.x-lon)*dy-(e.y-lat)*dx)/den;
      if(t>=0&&t<=1&&s>=0&&s<=1)return true;
    }
    return false;
  };
}
