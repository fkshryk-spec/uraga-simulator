// node scripts/render-inventory.mjs <folder> [<before-revision>]
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir=process.argv[2],rev=process.argv[3];
const git=(...args)=>execFileSync('git',args,{maxBuffer:35000000});
const files=rev?git('ls-tree','-r','--name-only',rev,'src','assets').toString().trim().split('\n'):
 ['src','assets'].flatMap(folder=>fs.readdirSync(folder,{recursive:true}).map(file=>folder+'/'+file.replaceAll('\\','/')));
const read=file=>rev?git('show',rev+':'+file):fs.readFileSync(file);
fs.mkdirSync(dir,{recursive:true});
const write=(name,rows)=>fs.writeFileSync(dir+'/'+name+'.tsv','\ufeff'+rows.map(r=>r.map(x=>String(x??'').replace(/[\t\n\r]/g,' ')).join('\t')).join('\n')+'\n');
const packs=[['GLB','bytes','gltf generator','compression','meshes','nodes / meshes']],sources=[['module','line','function','constructor or builder','code']];
const names=new Set();
for(const f of files.filter(s=>s.endsWith('.glb')).sort()){
 const b=read(f),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 names.add(f.split('/').pop().slice(0,-4));
 packs.push([f,b.length,g.asset.generator,g.extensionsUsed?.filter(x=>/meshopt|draco/i.test(x)).join(',')||'—',g.meshes.length,[...new Set([...g.nodes,...g.meshes].map(n=>n.name))].join(' / ')]);
}
for(const f of files.filter(f=>/^src\/.*\.js$/.test(f)).sort()){
 let fn='';
 const lines=read(f).toString('utf8').split('\n');
 for(let i=0;i<lines.length;i++){
  const l=lines[i];fn=l.match(/function\s+(\w+)\s*\(/)?.[1]??fn;
  const types=[...l.matchAll(/\b(?:new\s+(?:\w+\.)?([\w$]*(?:Geometry|Mesh|Line|LineSegments|Points|Group|Sprite))|((?:box|loft|hull|tube|block|cylinder|wall|rod|beam|slab|beamAt|building|tower|pillar|mesh|cuboid|pier|pile|panel|shed|crane|tank|roof|plate|quad|triangle|beacon|landmark|fender|mooring|bollard|rail|stairs|mast|place|spawn|moduleForm|portForm|portPrimitive))\()|\.((?:decode|loadAsync|geometryFor))\(/g)].map(m=>m[1]||m[2]||m[3]);
  if(types.length)sources.push([f,i+1,fn,types.join(' / '),l.trim().slice(0,320)]);
 }
}
const rows=Object.entries(JSON.parse(read('data/ships.json'))).map(([id,v])=>{
 const key=v.appearance??v.model,k=id==='vlcc'&&names.has('vlcc330')?'vlcc330':key==='container'?'cargo':key;
 return [id,v.name,v.length,v.beam,v.draft,k,names.has(id)||k==='vlcc330'?'個別GLBあり':names.has(k)?'共通GLBあり':'別経路を要確認'];
});
write('ships',[['key','船型','全長','幅','喫水','appearance','ファイル照合（実装の適用は別表）'],...rows]);
write('models',packs);write('renderers',sources);
console.log({ships:rows.length,models:packs.length-1,geometrySites:sources.length-1});
