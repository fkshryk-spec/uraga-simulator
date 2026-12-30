import {readFileSync} from 'node:fs';
import {project} from './src/coordinates.js';
import {bayQuays} from './src/bay-landmarks-data.js';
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
  let sources,rings,legacyCoast;
  const actual=new Map();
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
  // Replace older PLATEAU/GSI rows only when the new roof passes this
  // particular scene's shoreline check. Preserve tank classifications.
  if(kind==='bay'||kind==='shore'){
    const coast=load('kanagawa-plateau');
    const measured=load('kanagawa-lod2');
    legacyCoast=sources[kind==='bay'?1:sources.length-1];
    const tankSites=new Set(legacyCoast.tanks.map(i=>key(legacyCoast.roofs[i])));
    const roofs=[],tanks=[];
    coast.roofs.forEach((row,i)=>{
      if(!land(row)||skip.has(key(row)))return;
      if(measured[i]){
        const [,vertices,triangles]=measured[i];
        actual.set(row,[vertices,triangles]);
      }
      if(coast.replace[i].some(xy=>tankSites.has(xy.join(','))))tanks.push(roofs.length);
      roofs.push(row);
      for(const xy of coast.replace[i])skip.add(xy.join(','));
    });
    sources.splice(sources.indexOf(legacyCoast),0,{roofs,tanks});
  }
  let water=0,total=0;
  for(const src of sources){
    const tanks=new Set(src.tanks);
    for(const [i,row] of src.roofs.entries()){
      const [h,x,z]=row;
      if(features.has(key(row))||skip.has(key(row))&&src===(legacyCoast??sources.at(-1)))continue;
      // At Shibaura PLATEAU also describes the anchorage of Rainbow Bridge.
      // Keep it out of the generic windowed tower pass. The separate Blender
      // asset includes its concrete shell and a passage for the lower deck.
      if((kind==='tokyo'||kind==='bay')&&src===sources[0]){
        if((x===815&&z===-43079)||(x===787&&z===-43050))continue;
        // A narrow annex intersects the east carriageway in the simplified
        // projection. Set back just that wall, on the half-metre roof grid.
        if(x===746&&z===-43282){
          for(let k=3;k<row.length;k+=2)row[k]=Math.max(row[k],-21);
        }
      }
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
      else if(actual.has(row))(tile.lod2??=[]).push([tile.rows.length,...actual.get(row)]);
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
// Match terminal() in bay-landmarks.js. The normal and low detail versions
// use 3 x 8 and 1 x 4 slots. Store only affected groups as 28-bit masks.
export function reserveYardSpace(tiles,masks={},quays=bayQuays){
  for(const [name,kind,lon,lat,length,angle] of quays){
    if(kind!=='box'&&kind!=='cargo')continue;
    const p=project(lon,lat),sn=Math.sin(angle*Math.PI/180),cs=Math.cos(angle*Math.PI/180);
    const n=Math.max(1,Math.floor(length/145));
    for(const tile of tiles){
      if(Math.hypot(tile.x-p.x,tile.z-p.z)>tile.side*.71+length/2+500)continue;
      for(const row of tile.rows){
        let left=Infinity,right=-Infinity,back=-Infinity,front=Infinity;
        for(let k=3;k<row.length;k+=2){
          const x=row[1]+row[k]/2-p.x,z=row[2]+row[k+1]/2-p.z;
          const u=x*cs+z*sn,v=z*cs-x*sn;
          left=Math.min(left,u);right=Math.max(right,u);front=Math.min(front,v);back=Math.max(back,v);
        }
        if(front>163||back<54||left>length/2||right< -length/2)continue;
        for(let i=0;i<n;i+=kind==='box'?1:2){
          const cx=length*((i+.5)/n-.5);
          if(left>cx+55||right<cx-55)continue;
          for(let j=0;j<3;j++){
            let bits=0;
            for(let slot=0;slot<28;slot++){
              const low=slot>=24,cols=low?4:8;
              const u=cx+((slot%cols+.5)/cols-.5)*108;
              const v=63+j*40+(low?0:Math.floor(slot/8)*7);
              if(u+54/cols+1<left||u-54/cols-1>right||v+(low?9:4)<front||v-(low?9:4)>back)continue;
              bits|=1<<slot;
            }
            if(bits)(masks[name]??={})[i*3+j]|=bits;
          }
        }
      }
    }
  }
  return masks;
}
export function roofManifest(pack,masks={}){
  const index={};
  for(const name of ['shore','tokyo','west','bay']){
    const {tiles,water,total}=compileRoofs(name);
    if(name!=='west')reserveYardSpace(tiles,masks);
    console.log(name,tiles.length,'tiles,',total,'roofs,',water,'water overlaps omitted');
    index[name]=tiles.map(({x,z,side,max,rows,tanks,lod2})=>({x,z,side,max,...pack({rows,tanks,lod2})}));
  }
  return index;
}
