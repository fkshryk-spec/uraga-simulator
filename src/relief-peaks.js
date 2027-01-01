// GSI mountain elevation points, DD MM SS converted at load time.
// https://maps.gsi.go.jp/3d/mountain/mountain.html
const izu={
  oshima:[139+23/60+40/3600,34+43/60+28/3600,758],
  miyake:[139+31/60+34/3600,34+5/60+37/3600,775],
  mikura:[139+36/60+7/3600,33+52/60+28/3600,851]
};

// A coarser rendering grid can miss the highest DEM cell. Keep one anchor
// per source grid, replacing that anchor only when a surveyed point exists.
export function reliefPeaks(geo,local){
  const points=[];
  for(const grid of geo.elevation?.grids??[geo.elevation]){
    if(!grid?.h?.length||!grid.lon?.length||!grid.lat?.length)continue;
    const {h,lon,lat}=grid;
    let k=-1;
    for(let i=0;i<h.length;i++)if(h[i]>12&&h[i]<=8900&&(k<0||h[i]>h[k]))k=i;
    if(k<0)continue;
    const fixed=izu[grid.island];
    const [u,v,y]=fixed||[lon[k%lon.length],lat[Math.floor(k/lon.length)],h[k]];
    if(u<lon[0]||u>lon.at(-1)||v>lat[0]||v<lat.at(-1))continue;
    points.push({...local(u,v),y,surveyed:!!fixed,island:grid.island});
  }
  return points;
}

// Blend the GSI point with the surrounding sampled surface instead of
// creating a solitary tall vertex over the rim. This interpolation is an
// estimate. The DEM and other islands remain unchanged.
export function rimHeight(points,x,z,value){
  for(const p of points??[]){
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<305){
      if(p.island==='miyake'){
        // Oyama is a rim, not a dome. The grid falls sharply towards
        // the southern crater floor. Only adjust the high northern lip;
        // retain the measured inner wall instead of filling in the pit.
        const dx=x-p.x,dz=z-p.z;
        const lip=Math.exp(-((dx/200)**2+(dz/88)**2));
        const fall=Math.max(0,Math.min(1,(value-630)/90));
        const edge=Math.min(1,(305-d)/75);
        const uplift=Math.max(0,p.y-(p.base??740));
        value+=Math.max(0,Math.min(p.y-.105*d-value,uplift*lip*fall*edge));
        continue;
      }
      const u=d/305;
      const rim=p.y-.19*d;
      value+=Math.max(0,rim-value)*(1-u*u*(3-2*u));
    }
  }
  return value;
}

// Subdivide one interior triangle. The coastline, tile edges, collision
// shapes and source heights are untouched. Never draw an offshore spike.
export function keepPeaks(points,xyz,indices){
  for(const {x,y,z} of points){
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const X=xyz[a*3],Z=xyz[a*3+2];
      if(Math.abs(x-X)>257||Math.abs(z-Z)>257)continue;
      const u=xyz[b*3]-X,v=xyz[b*3+2]-Z,s=xyz[c*3]-X,t=xyz[c*3+2]-Z;
      const det=u*t-v*s;
      if(!det)continue;
      const m=((x-X)*t-(z-Z)*s)/det,n=((z-Z)*u-(x-X)*v)/det;
      if(m<=0||n<=0||m+n>=1)continue;
      if(Math.min(xyz[3*a+1],xyz[3*b+1],xyz[3*c+1])<0)continue;
      const id=xyz.length/3;
      xyz.push(x,y,z);
      indices[i+2]=id;
      indices.push(b,c,id,c,a,id);
      break;
    }
  }
}
