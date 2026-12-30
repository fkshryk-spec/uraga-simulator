import coverage from '../data/watch-regions.json' with {type:'json'};
import {decodeLand} from './north-land.js';
import {mercator} from './watch-geo.js';
import {restricted} from './globe-geo.js';

// The sailing modes have already bundled detailed GSHHG stretches. The
// observer borrows one compressed region only after a local map failure.
// This availability index never makes an uncovered cell into open water.
const masks=coverage.map(([id,x,y,w,h,bits])=>({id,x,y,w,h,bits:atob(bits)}));
function covering(lon,lat){
  for(const {id,x,y,w,h,bits} of masks){
    const i=Math.floor(lon)-x,j=Math.floor(lat)-y;
    if(i<0||i>=w||j<0||j>=h)continue;
    const n=i+j*w;
    if(bits.charCodeAt(n>>3)&(1<<(n&7)))return id;
  }
}
export function regionAt(lon,lat){
  if(restricted(lon,lat))return;
  return covering(lon,lat)||covering(lon-.17,lat)||covering(lon+.17,lat)||covering(lon,lat-.17)||covering(lon,lat+.17);
}

const wrap=lon=>lon-360*Math.floor((lon+180)/360);
const coasts=new WeakMap();
export const shoreStroke=path=>coasts.get(path)??path;
export function regionChart(data,lon,lat){
  const cx=Math.floor(lon),cy=Math.floor(lat);
  const rings=[];
  for(let j=cy-1;j<=cy+1;j++)for(let i=cx-2;i<=cx+2;i++){
    const t=data.tiles.get(j*360+wrap(i));
    if(!t)continue;
    for(const r of t.rings){
      if(restricted(r.minX,r.minY)||restricted(r.maxX,r.maxY))continue;
      rings.push(r.xy);
    }
  }
  if(!rings.length)return;
  let outline;
  function path(){
    if(outline)return outline;
    outline=new Path2D();
    // Keep cell boundaries in the fill, but never paint an artificial
    // shoreline across continuous land where two 1° cells meet.
    const coast=new Path2D();
    for(const ring of rings){
      let previous=ring.length-2;
      const start=mercator(ring[previous],ring[previous+1]);
      coast.moveTo(start.x*1e6,start.y*1e6);
      for(let i=0;i<ring.length;i+=2){
        const {x,y}=mercator(ring[i],ring[i+1]);
        if(i)outline.lineTo(x*1e6,y*1e6);
        else outline.moveTo(x*1e6,y*1e6);
        const cut=(ring[i]===ring[previous]&&Number.isInteger(ring[i]))||
          (ring[i+1]===ring[previous+1]&&Number.isInteger(ring[i+1]));
        if(cut)coast.moveTo(x*1e6,y*1e6);
        else coast.lineTo(x*1e6,y*1e6);
        previous=i;
      }
      outline.closePath();
    }
    coasts.set(outline,coast);
    return outline;
  }
  function height(x,y){
    const i=Math.floor(x/30),j=Math.floor(y/30);
    const v=data.tiles.get(j*360+wrap(i))?.heights[(29-y+j*30)*30+x-i*30]??0;
    return v*v/16;
  }
  function relief(x,y){
    const i=x*30-.5,j=y*30-.5,a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b;
    return (height(a,b)*(1-u)+height(a+1,b)*u)*(1-v)+(height(a,b+1)*(1-u)+height(a+1,b+1)*u)*v;
  }
  return {key:'regional-'+data.region,cx,cy,path,relief,w:cx-2,e:cx+3,s:cy-1,n:cy+2};
}

// A separate decoder avoids switching a simultaneous sailing session's region.
export function regionalCoast(atlas,signal,ready,packs=typeof WATCH_LAND==='undefined'?null:WATCH_LAND){
  let previous,selected,region,requested;
  function request(lon,lat){
    if(!atlas||!packs||!atlas.readPack||signal.aborted)return;
    const key=regionAt(lon,lat);
    const tile=key+':'+Math.floor(lon)+':'+Math.floor(lat);
    if(previous===tile)return;
    previous=tile;
    selected=key;
    if(!packs[key])return;
    if(region?.region===key){ready(regionChart(region,lon,lat));return;}
    if(requested?.key!==key){
      const promise=atlas.readPack(packs[key]).then(async encoded=>{
        const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const buf=await new Response(stream).arrayBuffer();
        if(!signal.aborted&&selected===key)return decodeLand(key,buf);
      });
      requested={key,promise};
    }
    requested.promise.then(data=>{
      if(signal.aborted||previous!==tile||selected!==key)return;
      requested=null;
      if(data){region=data;ready(regionChart(data,lon,lat));}
    }).catch(()=>{if(requested?.key===key)requested=null;});
  }
  request.reset=()=>{previous=selected=requested=undefined;};
  return request;
}
