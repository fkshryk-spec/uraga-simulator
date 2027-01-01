// Offline audit. Run with Node 24 and a path to an output directory.
// Instrument the actual terrain builder in this process only, without a renderer or a DOM.
import {registerHooks} from 'node:module';
import {writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {world,westCoast} from '../src/area-data.js';
import {project} from '../src/coordinates.js';
import {regions} from '../src/world.js';
import {voyageProjection} from '../src/offshore.js';
import {unproject} from '../src/coordinates.js';
import {fitLightGround} from '../src/light-ground.js';
import {atlasCatalogue} from '../src/atlas-index.js';
import {decodeIslands} from '../src/islands-jp.js';
import outlinesJP from '../data/islands-jp.json' with {type:'json'};
import islandNames from '../data/island-names-osm.json' with {type:'json'};
const islands={...outlinesJP,islandNames};
import listings from '../data/port-atlas.json' with {type:'json'};
import bay from '../data/terrain.json' with {type:'json'};
const areas=[],entries=atlasCatalogue();
const out=process.argv[2];
if(!out)throw Error('Specify output directory');
registerHooks({
 resolve(key,ctx,next){
   if(key==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
   return next(key,ctx);
 },
 load(url,ctx,next){
   if(url.endsWith('/west-land.js'))return {format:'module',shortCircuit:true,source:readFileSync(new URL(url),'utf8')+'\nexport {partition,terrainHeight,build};'};
   return next(url,ctx);
 }
});
const {partition,build,terrainHeight}=await import('../src/west-land.js');
const rows=[],ranges=[],ports=[],directory=[],outlines=[];
const base=fileURLToPath(new URL('../src/',import.meta.url));
const env=readFileSync(join(base,'environment.js'),'utf8');
const baySource=env.slice(env.indexOf('const xyz=terrain.positions.slice()'),env.indexOf('  const shoreStart=xyz.length/3'));
if(!baySource.includes('fitLightGround(xyz,indices);'))throw Error('Tokyo mesh changed');
const xyz=Function('terrain','fitLightGround','scene',baySource+';return xyz;')(bay,fitLightGround,{userData:{}});
let best=1,mesh=1;
for(let i=1;i<bay.positions.length;i+=3){
 if(bay.positions[best]<bay.positions[i])best=i;
 if(xyz[mesh]<xyz[i])mesh=i;
}
const loc=unproject({x:xyz[best-1],z:xyz[best+1]});
rows.push(['bay','terrain.json',bay.positions.length/3,bay.positions[best],loc.lon,loc.lat,xyz[best],xyz[mesh],'別処理・1.48倍（一部等倍）',null,null,1,null]);
const bayBox=[Infinity,Infinity,-Infinity,-Infinity];
for(let i=0;i<xyz.length;i+=3){
 const {lon,lat}=unproject({x:xyz[i],z:xyz[i+2]});
 bayBox[0]=Math.min(bayBox[0],lon);bayBox[1]=Math.min(bayBox[1],lat);bayBox[2]=Math.max(bayBox[2],lon);bayBox[3]=Math.max(bayBox[3],lat);
}
areas.push(['bay',bayBox,[bayBox]]);
const close=(x,z,v,top)=>{
 for(let j=0;j<v.count;j++){
   const dx=v.getX(j)-x,dz=v.getZ(j)-z;
   if(dx*dx+dz*dz<=360000&&v.getY(j)>0)top=Math.max(top,v.getY(j));
 }
 return top;
};
const sea=new Set(['cargo','yoshikura','taura']);
const pack=p=>p.route?'sea.'+p.region:p.uid==='world'?'鑑賞':regions[p.id]?.pack??(regions[p.id]?p.id:sea.has(p.id)?'bay':'seto');
for(const p of entries.filter(p=>pack(p)==='bay')){
 const {x,z}=project(p.lon,p.lat);
 const h=close(x,z,{count:xyz.length/3,getX:i=>xyz[3*i],getY:i=>xyz[3*i+1],getZ:i=>xyz[3*i+2]},-Infinity);
 directory.push([p.uid,p.name,'bay',p.lon,p.lat,'東京湾・個別地形',isFinite(h)?+h.toFixed(1):null]);
}
const west=readFileSync(join(base,'west-land.js'),'utf8');
const {inletFrames}=await import('../src/alternate-inlets.js');
const adjust=west.slice(west.indexOf("if(geo.mode==='ryukyu'){"),west.indexOf('    ground??=buildingGround(tiles);')).trim().slice(0,-1);
const adjusted=Function('height','geo','project','inletFrames',adjust+';return height;');

for(const [id,chart] of Object.entries({...world,seto:westCoast})){
 if(id==='bay'){
   for(const p of chart.ports??[]){
     if(!Number.isFinite(p.lon+p.lat))continue;
     const {x,z}=project(p.lon,p.lat);
     const v=close(x,z,{count:xyz.length/3,getX:i=>xyz[3*i],getY:i=>xyz[3*i+1],getZ:i=>xyz[3*i+2]},-Infinity);
     ports.push([id,p.name,p.landmark??'未分類',p.lon,p.lat,'東京湾別処理',isFinite(v)?+v.toFixed(1):null]);
   }
   continue;
 }
 const mode=id==='seto'?undefined:id, map=regions[id]?.long?voyageProjection(id).local:project;
 const [w,s,e,n]=chart.bounds;
 const point=([lon,lat])=>{const {x,z}=map(lon,lat);return [x,z]};
 const grids=chart.elevation?.grids??(chart.elevation?[chart.elevation]:[]);
 const bounds=[...point([w,n]),...point([e,s])];
 const geo={mode,elevation:chart.elevation,toLocal:map,bounds,polygons:chart.polygons.map(poly=>poly.map(point))};
 const tiles=partition(geo);
 const h=grids.length?adjusted(terrainHeight(chart.elevation,map),geo,project,inletFrames):()=>2.1;
 const boxes=grids.map(g=>[Math.min(...g.lon),Math.min(...g.lat),Math.max(...g.lon),Math.max(...g.lat)]);
 const covered=(x,y)=>boxes.some(([l,b,r,t])=>x>=l&&x<=r&&y>=b&&y<=t);
 const gaps=chart.polygons.filter(poly=>!poly.some(([x,y])=>covered(x,y))).length;
 areas.push([id,chart.bounds,boxes]);
 chart.polygons.forEach((r,i)=>{
   let count=0;
   for(const [x,y] of r)if(covered(x,y))count++;
   outlines.push([id,i,r.length,count,count===0?'範囲外':count===r.length?'格子内':'一部']);
 });
 const check=({x,z})=>{
   let top=-Infinity;
   for(const tile of tiles){
    if(x<tile.x-600||z<tile.z-600||x>tile.x+8792||z>tile.z+8792)continue;
    if(!tile.mesh){
      const geom=build(tile,h,mode),v=geom.getAttribute('position');
      tile.mesh=v;geom.dispose();
    }
    top=close(x,z,tile.mesh,top);
   }
   return Number.isFinite(top)?+top.toFixed(1):null;
 };
 for(const p of entries.filter(p=>pack(p)===id)){
   directory.push([p.uid,p.name,id,p.lon,p.lat,covered(p.lon,p.lat)?'格子内':'範囲外',check(map(p.lon,p.lat))]);
 }
 for(const p of chart.ports??[]){
   if(!Number.isFinite(p.lon)||!Number.isFinite(p.lat))continue;
   ports.push([id,p.name,p.landmark??'未分類',p.lon,p.lat,covered(p.lon,p.lat)?'格子内':'範囲外',check(map(p.lon,p.lat))??'陸頂点なし']);
 }
 const result=grids.map((g,i)=>{
   let j=-1,c=0;
   for(let k=0;k<g.h.length;k++){
    const x=g.lon[k%g.lon.length],y=g.lat[Math.floor(k/g.lon.length)];
    if(x<w||x>e||y<s||y>n||!Number.isFinite(g.h[k]))continue;
    if(j===-1||g.h[k]>g.h[j])j=k;c++;
   }
   if(j<0)return [id,g.island??i,c,null,null,null,null,null,'範囲外'];
   const x=g.lon[j%g.lon.length],y=g.lat[Math.floor(j/g.lon.length)],p=map(x,y);
   const mesh=check(p);
   return [id,g.island??i,c,g.h[j],x,y,+h(p.x,p.z,false).toFixed(1),mesh,mesh==null?'頂点未確認':g.h[j]<=4?'低平・要照合':mesh<g.h[j]*.75?'要再照合':'高さ取込・要目視'];
 });
 ranges.push(...result);
 const best=(id==='minamitori'?result.find(r=>r[1]==='minami'):null)??result.sort((a,b)=>b[3]-a[3])[0]??[id,null,0,null,null,null,null,null,'標高なし'];
 rows.push([...best,chart.polygons.length,gaps,grids.length,chart.buildings?.length??0]);
 console.log(id,best[3],best[7],gaps);
}
function csv(file,header,values){
 const s=[header,...values].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 writeFileSync(join(out,file),'\ufeff'+s+'\r\n');
}
const header=['海域','格子','格子点数','収録最高m','経度','緯度','描画関数m','600m圏陸頂点最高m（湾別集計）','暫定判定'];
csv('relief.csv',[...header,'陸域輪郭','全頂点が格子外','格子数','chart.buildings長（別配信分は集計外）'],rows);
csv('relief-grids.csv',header,ranges);
csv('relief-ports.csv',['海域','港・地名','分類','経度','緯度','DEM矩形','600m圏陸頂点最高m（湾別集計）'],ports);
const root=fileURLToPath(new URL('../src/',import.meta.url)),direct=[];
for(const f of readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.js'))){
 const code=readFileSync(join(root,f),'utf8').split('\n');
 for(const [i,line] of code.entries())for(const [,type] of line.matchAll(/new\s+(?:THREE\.|T\.)?([A-Za-z]*Geometry)\s*\(/g))direct.push([f,i+1,type]);
}
csv('geometry.csv',['ファイル','行','生成式（図形の数ではない）'],direct);
console.log('TOTAL',rows.length,ranges.length,ports.length,direct.length);


const inside=(x,y,[l,b,r,t])=>x>=l&&x<=r&&y>=b&&y<=t;
const match=(x,y)=>areas.filter(([,box,g])=>inside(x,y,box)&&g.some(b=>inside(x,y,b))).map(([id])=>id).join(' ')||'該当格子なし';
for(const p of entries.filter(p=>p.route||p.uid==='world'))directory.push([p.uid,p.name,pack(p),p.lon,p.lat,p.route?'遠洋別処理':'鑑賞']);
if(new Set(directory.map(p=>p[0])).size!==entries.length)throw Error('Missing catalog item');
csv('relief-list.csv',['ID','選択肢','地形','経度','緯度','代表位置','600m圏陸頂点最高m'],directory);
csv('relief-outlines.csv',['海域','連番','輪郭頂点','格子範囲内','区分'],outlines);
csv('relief-islands.csv',['ID','照合名','代表経度','緯度','代表点を含む格子範囲・陸域一致は未確認'],decodeIslands(islands).map(p=>[p.id,p.name,p.lon,p.lat,match(p.lon,p.lat)]));
csv('relief-509.csv',['コード','港・港区名','港外候補経度','緯度','港外点を含む格子範囲・係留は未確認'],listings.ports.map(([id,n,,,k])=>[id,n,...listings.nodes[k],match(...listings.nodes[k])]));
console.log(directory.length,outlines.length,listings.ports.length,islands.rows.length);
