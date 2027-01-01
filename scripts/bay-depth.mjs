// Convert the locally cropped GtTM Whole Japan DEM (PukaTile regional format).
// Data © Naotaka Chikasada 2020, NIED, CC BY 4.0. See DEPTH-REVIEW.md.
// Usage from project root: node scripts/bay-depth.mjs path/to/regions/uraga.js
import {readFileSync,writeFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {strict as assert} from 'node:assert';
const encoded=readFileSync(process.argv[2],'utf8').match(/PukaTile\("uraga",\s*"([a-zA-Z0-9+/=]+)"\)/)?.[1];
assert(encoded,'Expected the Uraga terrain pack');
const raw=inflateSync(Buffer.from(encoded,'base64')),w=1171,h=1261,n=w*h,z=new Int16Array(n);
assert.equal(raw.length,n*2);
for(let k=0;k<n;k++){
  const u=raw[k]+(raw[k+n]<<8);
  z[k]=(u>>>1)^-(u&1);
  if(k%w)z[k]+=z[k-1];
}
for(let k=w;k<n;k++)z[k]+=z[k-w];
assert.equal(z[360*w+540],-939);
const {grids,cellsPerDegree:rate}=JSON.parse(readFileSync('data/depth.json'));
const coarse=grids.find(g=>g.name==='tokyo'),mixed=new Set(coarse.mixed);
const west=139.55,south=35,width=955,height=h,step=1800;
const field=new Uint16Array(width*h);
let count=0;
function seaCell(i,j){
  if(i<0||i+1>=coarse.width||j<0||j+1>=coarse.height)return false;
  const k=j*coarse.width+i,q=coarse.depth,l=k+coarse.width;
  return !mixed.has(k)&&q[k]>0&&q[k+1]>0&&q[l]>0&&q[l+1]>0;
}
for(let j=0;j<h;j++)for(let i=0;i<width;i++){
  const m=z[j*w+i+180];
  if(m>=0||m===-32768)continue;
  // Preserve the pre-existing simulation coast exclusions, including thin piers.
  const x=(west+i/step+180)*rate-.5-coarse.col,y=(90-south-j/step)*rate-.5-coarse.row;
  if(!seaCell(Math.floor(x),Math.floor(y)))continue;
  field[j*width+i]=-m; count++;
}
// Row-wise zigzag deltas. Reserve 0 for a dry/masked run; never replace a gap with zero metres.
const bytes=[];
function write(u){
  while(u>=128){bytes.push(128|(u&127));u>>>=7;}
  bytes.push(u);
}
let last=0;
for(let k=0;k<field.length;){
  const v=field[k];
  if(v===0){
    const a=k++;
    while(k<field.length&&field[k]===0)k++;
    write(0);write(k-a);last=0;
  }else{
    const d=v-last;
    write(1+((d<<1)^(d>>31)));k++;last=v;
  }
}
const grid={source:'Naotaka Chikasada (2020), NIED GtTM Whole Japan',url:'https://doi.org/10.17598/NIED.0021',
  license:'https://creativecommons.org/licenses/by/4.0/',changes:'Tokyo Bay subset, positive water depths in decimetres. Land and coast mask excluded.',
  west,south,width,height,step,count,packed:Buffer.from(bytes).toString('base64')};
writeFileSync('data/bay-gttm.json',JSON.stringify(grid)+'\n');
console.log('depth nodes',count,'packed chars',grid.packed.length);
const fine=(lon,lat)=>{
  const x=(lon-139.45)*step,y=(lat-35)*step,i=Math.floor(x),j=Math.floor(y),k=j*w+i;
  return -((z[k]*(1-x+i)+z[k+1]*(x-i))*(1-y+j)+(z[k+w]*(1-x+i)+z[k+1+w]*(x-i))*(y-j))*.1;
};
let a=0,b=0;
for(const row of [13151,13152])for(const col of [76739,76740]){
  const lat=90-(row+.5)/rate,lon=(col+.5)/rate-180;
  const d=coarse.depth[(row-coarse.row)*coarse.width+col-coarse.col],f=fine(lon,lat);
  a+=d/4;b+=f/4;
  console.log(lon,lat,d,f.toFixed(3));
}
console.log('GEBCO centres',a,'GtTM at same centres',b,'GtTM native',fine(139.75,35.2));
