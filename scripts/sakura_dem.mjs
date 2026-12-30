// Offline preparation. node scripts/sakura_dem.mjs <cache> [--fetch]
// GSI DEM10B text tiles, attribution and derivation in SAKURA-LAND.md.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {voyageProjection} from '../src/offshore.js';
import {extent} from '../src/sakura-grid.js';

const {inverse}=voyageProjection('ryukyu'),cache=process.argv[2];
const {x0,z0,nx,nz,cell}=extent;
const cacheTiles=new Map();
for(let y=3336;y<=3338;y++)for(let x=7067;x<=7070;x++){
  const file=join(cache,'sakura-'+x+'-'+y+'.txt');
  if(process.argv.includes('--fetch')&&!existsSync(file)){
    const response=await fetch('https://cyberjapandata.gsi.go.jp/xyz/dem/13/'+x+'/'+y+'.txt');
    if(!response.ok)throw Error(response.status+' '+response.url);
    writeFileSync(file,await response.text());
    await new Promise(r=>setTimeout(r,350));
  }
  const values=readFileSync(file,'utf8').trim().split(/[,\r\n]+/).map(Number);
  if(values.length!==65536)throw Error(file);
  cacheTiles.set(x+8192*y,values);
}
function sample(x,y){
  const data=cacheTiles.get((x>>8)+8192*(y>>8));
  return data[(x&255)+256*(y&255)];
}
function height(x,z){
  const {lon,lat}=inverse({x,z});
  const a=(lon+180)/360*2097152-.5,b=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*1048576-.5;
  const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const weights=[[(1-u)*(1-v),sample(i,j)],[u*(1-v),sample(i+1,j)],
    [(1-u)*v,sample(i,j+1)],[u*v,sample(i+1,j+1)]];
  let total=0,w=0;
  for(const [k,n] of weights)if(Number.isFinite(n)){w+=k;total+=k*n;}
  return w>0?Math.max(0,Math.round(total/w)):-1;
}
const data=Buffer.alloc(nx*nz*2);
let i=0,max=0,valid=0;
for(let y=0;y<nz;y++)for(let x=0;x<nx;x++){
  const h=height(x0+cell*x,z0+cell*y);
  data.writeInt16LE(h,i);i+=2;
  if(h>=0)valid++;
  max=Math.max(max,h);
}
const packed=gzipSync(data,{level:9,mtime:0});
writeFileSync(new URL('../assets/ryukyu/sakura-dem.gz',import.meta.url),packed);
console.log({valid,nx,nz,max,bytes:packed.length});
