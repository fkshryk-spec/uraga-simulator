import {readFileSync} from 'node:fs';
import {project} from './src/coordinates.js';
const load=id=>JSON.parse(readFileSync(new URL('./data/'+id+'.json',import.meta.url)));
const cell=2600;
const key=([,x,z])=>x+','+z;

// Use the same coast rings as the collision model. Reject outlines that
// intersect the shore, including a concave inlet between two dry corners.
export function landTest(rings){
  const bands=new Map(),bin=z=>Math.floor(z/48);
  for(const ring of rings){
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring){
      const e={x,z,u,v,left:Math.min(x,u),right:Math.max(x,u)};
      for(let k=bin(Math.min(z,v));k<=bin(Math.max(z,v));k++){
        if(!bands.has(k))bands.set(k,[]);
        bands.get(k).push(e);
      }
      x=u;z=v;
    }
  }
  return row=>{
    const x0=row[1]+row[3]/2,z0=row[2]+row[4]/2;
    let dry=false;
    for(const e of bands.get(bin(z0))??[]){
      if(e.right>=x0&&(e.z>z0)!==(e.v>z0)&&x0<e.x+(e.u-e.x)*(z0-e.z)/(e.v-e.z))dry=!dry;
    }
    if(!dry)return false;
    let a=x0,b=z0;
    for(let i=5;i<=row.length;i+=2){
      const c=i===row.length?x0:row[1]+row[i]/2,d=i===row.length?z0:row[2]+row[i+1]/2;
      const lo=Math.min(a,c),hi=Math.max(a,c),top=Math.min(b,d),bottom=Math.max(b,d);
      for(let k=bin(top);k<=bin(bottom);k++)for(const e of bands.get(k)??[]){
        if(e.right<lo||e.left>hi||Math.max(e.z,e.v)<top||Math.min(e.z,e.v)>bottom)continue;
        const {x,z,u,v}=e;
        if(((c-a)*(z-b)-(d-b)*(x-a))*((c-a)*(v-b)-(d-b)*(u-a))<=0&&
           ((u-x)*(b-z)-(v-z)*(a-x))*((u-x)*(d-z)-(v-z)*(c-x))<=0)return false;
      }
      a=c;b=d;
    }
    return true;
  };
}
export function compileRoofs(kind){
  let sources,rings;
  const skip=new Set(),features=new Set();
  if(kind==='bay'){
    sources=[load('buildings'),load('coastal-buildings'),load('chiba-buildings')];
    rings=load('bay').polygons.map(r=>r.map(([lon,lat])=>[(lon-139.75)*91000,(35.25-lat)*111000]));
  }else if(kind==='west'){
    const [gsi,moji,kure,extra]=['west-buildings','kanmon-city','kure-city','west-plateau'].map(load);
    for(const city of [moji,kure,extra])for(const xy of city.replace)skip.add(xy.join(','));
    for(const city of [moji,kure])for(const entry of Object.values(city.landmarks))if(entry.roof)features.add(key(entry.roof));
    sources=[moji,kure,extra,load('etajima-buildings'),gsi];
    rings=load('west-coast').polygons.map(r=>r.map(([lon,lat])=>{
      const p=project(lon,lat);return [p.x,p.z];
    }));
  }else{
    rings=load('coast').polygons;
    sources=[load(kind==='tokyo'?'buildings':kind==='shore-osm'?'uraga-osm':'coastal-buildings')];
    if(kind==='shore')sources.unshift(load('chiba-buildings'),load('bay-warehouses'));
    skip.add('-6885,-3903');
  }
  const land=landTest(rings),tiles=new Map(),seen=new Set();
  let water=0,total=0;
  for(const src of sources){
    const tanks=new Set(src.tanks);
    for(const [i,row] of src.roofs.entries()){
      const [h,x,z]=row;
      if(features.has(key(row))||skip.has(key(row))&&src===sources.at(-1))continue;
      if(!land(row)){water++;continue;}
      if(kind==='west'){
        const id=key(row)+','+row[0];
        if(seen.has(id))continue;
        seen.add(id);
      }
      const a=Math.floor(x/cell),b=Math.floor(z/cell),id=a+'_'+b;
      if(!tiles.has(id))tiles.set(id,{x:(a+.5)*cell,z:(b+.5)*cell,side:cell,max:0,rows:[],tanks:[]});
      const tile=tiles.get(id);
      if(tanks.has(i))tile.tanks.push(tile.rows.length);
      tile.rows.push(row);
      tile.max=Math.max(h,tile.max);
      total++;
    }
  }
  // Keep the OpenStreetMap supplement in separate, independently loadable
  // files. Do not repack any pre-existing PLATEAU or GSI building tile.
  if(kind==='shore'){
    const extra=compileRoofs('shore-osm');
    return {tiles:[...tiles.values(),...extra.tiles],water:water+extra.water,total:total+extra.total};
  }
  return {tiles:[...tiles.values()],water,total};
}
export function roofManifest(pack){
  const index={};
  for(const name of ['shore','tokyo','west','bay']){
    const {tiles,water,total}=compileRoofs(name);
    console.log(name,tiles.length,'tiles,',total,'roofs,',water,'water overlaps omitted');
    index[name]=tiles.map(({x,z,side,max,rows,tanks})=>({x,z,side,max,...pack({rows,tanks})}));
  }
  return index;
}
