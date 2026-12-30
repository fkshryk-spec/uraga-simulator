// Run at repository root. Resolve the GLB used by the actual near-hull selector.
import {registerHooks} from 'node:module';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const hook=registerHooks({resolve(spec,ctx,next){
  return spec==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(spec,ctx);
}});
const {fleet,shape}=await import('../src/north-voyage.js');
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const ships=JSON.parse(readFileSync('data/ships.json'));
const rows=[['分類','ID','表示名','全長 m','幅 m','喫水 m','元の形状名','近景GLB','追記']];
function add(region,id,v,style){
  const key=style==='icebreaker'?'icebreaker':makeBoat(style,v.length,v.beam).userData.fleetKey??style;
  const file='assets/'+(style==='icebreaker'?'polar/':'fleet/')+key+'.glb';
  assert.ok(existsSync(file),region+' '+id+' '+file);
  rows.push([region,id,v.name,v.length,v.beam,v.draft,style,file,
    id==='windlng'?'硬翼帆を別途合成':region==='台帳'?'海域制限・国内外の塗装変更前の照合':'']);
}
for(const [id,v] of Object.entries(ships))add('台帳',id,v,v.appearance??v.model);
for(const id of ['me','gulf','jp','ak','no','is','af','ne','nw','fk','cu','sa','uk','cn'])
  for(const v of fleet(id))add(id,v.id,v,shape(v));
writeFileSync(process.argv[2],'\ufeff'+rows.map(row=>row.join('\t')).join('\n')+'\n');
console.log({catalogue:Object.keys(ships).length,regional:rows.length-1-Object.keys(ships).length});
