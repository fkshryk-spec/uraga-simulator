// Mapzen Terrain Tiles, Skadi N23W083, USGS SRTM 1 arc second.
// Input https://s3.amazonaws.com/elevation-tiles-prod/skadi/N23/N23W083.hgt.gz
// https://github.com/tilezen/joerd/blob/master/docs/attribution.md
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const src=readFileSync(process.argv[2]);
const hgt=src[0]===31?gunzipSync(src):src;
if(hgt.length!==3601*3601*2)throw Error('Expected a 1 arc second HGT tile');
const x=2200,y=2980,w=290,h=220;
const b=Buffer.alloc(w*h);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  b[j*w+i]=Math.min(255,Math.max(0,hgt.readInt16BE(2*(3601*(y+j)+x+i))));
}
writeFileSync(new URL('../data/havana-relief.json',import.meta.url),JSON.stringify({
  source:'Mapzen Terrain Tiles · USGS SRTM · N23W083 · 1″',x,y,w,h,bytes:b.toString('base64')
})+'\n');
