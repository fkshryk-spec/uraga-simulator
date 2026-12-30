// Run from the repository root whenever the bundled northland coastline changes.
// This is an occupancy mask only. Keep geometry and elevation in the route packs.
import {decodeLand} from '../src/north-land.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const rows=[];
for(const id of ['jp','uk','is','no','cn','me','fk','cu','ak','ne','nw','sa','af']){
  const b=gunzipSync(readFileSync('assets/north/'+id+'.gz'));
  const {tiles}=decodeLand(id,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  for(const side of id==='ne'?[-1,1]:[0]){
    const cells=[...tiles.values()].filter(t=>t.rings.length&&(!side||side*t.x>=0));
    const X=cells.map(t=>t.x),Y=cells.map(t=>t.y);
    const west=Math.min(...X),south=Math.min(...Y),width=Math.max(...X)+1-west,height=Math.max(...Y)+1-south;
    const mask=Buffer.alloc(Math.ceil(width*height/8));
    for(const t of cells){
      const i=(t.x-west)+(t.y-south)*width;
      mask[i>>3]|=1<<(i&7);
    }
    rows.push([id,west,south,width,height,mask.toString('base64')]);
  }
}
writeFileSync('data/watch-regions.json',JSON.stringify(rows,null,1)+'\n');