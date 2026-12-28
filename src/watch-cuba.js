import {mercator,latitude} from './watch-geo.js';

// Same coverage as the circumnavigation pack. A null zoom fits the coastline
// on the actual display, including portrait and ultrawide screens.
const west=-85.45,south=19.33,east=-73.64,north=23.65;
const nw=mercator(west,north),se=mercator(east,south);
export const cubaStops=[
  ['キューバ全周','Cuba panorama',(west+east)/2,latitude((nw.y+se.y)/2),null],
  ['ハバナ','Havana',-82.364,23.150,14.65],
  ['サンティアゴ・デ・クーバ','Santiago de Cuba',-75.877,19.960,14.55],
  ['青年島','Isla de la Juventud',-82.805,21.944,13.4]
];
export function cubaFit(width,height){
  return Math.log2(Math.min(width*.91/(se.x-nw.x),height*.68/(se.y-nw.y))/512);
}
export const inCuba=(lon,lat)=>lon>=west&&lon<=east&&lat>=south&&lat<=north;
// Guantánamo Bay is represented by the general shoreline and relief only.
export const cubaTerrainOnly=(lon,lat)=>lon>=-75.36&&lon<=-74.94&&lat>=19.77&&lat<=20.23;
export const nearCuba=([w,s,e,n])=>w<east&&e>west&&s<north&&n>south&&e-w<38;
// Clip broad views to the Cuban coast to stay within the provider's 100 deg²
// area cap without subdividing a single refresh into a series of requests.
export function cubaBounds(bounds){
  const [w,s,e,n]=bounds;
  return nearCuba(bounds)&&inCuba((w+e)/2,(s+n)/2)
    ?[Math.max(w,west),Math.max(s,south),Math.min(e,east),Math.min(n,north)]
    :bounds;
}

// The simulated hull has no berth information. Keep bow, centre, stern and
// beam on known water and test between animation frames at high time rates.
export function cubaClear(water,lon,lat,length,beam,course,fromLon=lon,fromLat=lat){
  const k=111320*Math.cos(lat*Math.PI/180),a=course*Math.PI/180;
  const d=Math.hypot((lon-fromLon)*k,(lat-fromLat)*111320);
  const steps=Math.max(1,Math.ceil(d/20));
  const x=Math.sin(a),y=Math.cos(a);
  if(!d&&length>40){
    // Initial placement: both ends can be afloat while a cay lies between.
    for(let q=20-length/2;q<length/2;q+=20)
      if(water?.(lon+x*q/k,lat+y*q/111320)!==true)return false;
  }
  for(let step=1;step<=steps;step++){
    const u=fromLon+(lon-fromLon)*step/steps,v=fromLat+(lat-fromLat)*step/steps;
    if(water?.(u,v)!==true)return false;
    for(const sign of [-.5,.5]){
      if(water(u+x*length*sign/k,v+y*length*sign/111320)!==true||
        water(u-y*beam*sign/k,v+x*beam*sign/111320)!==true)return false;
    }
  }
  return true;
}

// Keep the detailed local shoreline available when vector tiles are late,
// missing, or too generalised to distinguish cays. Index edges by latitude
// so a water probe does not scan the whole island for every moving vessel.
export function cubaCoast(polygons){
  if(!polygons?.length)return null;
  const rows=new Map(),bands=y=>Math.floor(y*100);
  for(const ring of polygons){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if(a[1]===b[1])continue;
      const first=bands(Math.min(a[1],b[1])),last=bands(Math.max(a[1],b[1]));
      for(let row=first;row<=last;row++){
        if(!rows.has(row))rows.set(row,[]);
        rows.get(row).push(a,b);
      }
    }
  }
  function water(lon,lat){
    if(!inCuba(lon,lat))return;
    const edges=rows.get(bands(lat))||[];
    let wet=true;
    for(let i=0;i<edges.length;i+=2){
      const [x1,y1]=edges[i],[x2,y2]=edges[i+1];
      if((y1>lat)!==(y2>lat)&&lon<x1+(lat-y1)*(x2-x1)/(y2-y1))wet=!wet;
    }
    return wet;
  }
  let outline;
  function path(){
    if(outline)return outline;
    outline=new Path2D();
    for(const ring of polygons){
      for(let i=0;i<ring.length;i++){
        const {x,y}=mercator(...ring[i]);
        if(i)outline.lineTo(x*1e6,y*1e6);
        else outline.moveTo(x*1e6,y*1e6);
      }
      outline.closePath();
    }
    return outline;
  }
  return {path,water};
}
