// Intermediate ship lofts for Blender. Always use the real game mesh in
// its native scale. The renderer applies the dimensions of each contact.
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const three=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:three,shortCircuit:true}:next(id,ctx);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const names=['pctc','cruise230','oceanYacht','polarCruise','roro','cable','pleasure','escort','escort190','cargo','container364','container400','liner1912','ferry',
 'izu118','cargoFerry121','ferry73','ferry144','ferry145','ferry199','ferry224','coastal499','box499','oil499','cement499','bulk190','cape290',
 'lng','tanker','historic132','kurofune','destroyer129','destroyer118a','destroyer118b','jetfoil','usCruiser','usCarrier',
 'escort197','escort248','escort161','escort133','jpFeeder','jpTanker','jpCoaster','jpGrab','patrol','patrolSmall',
 'vehicleCarrier','generalCargo','tug','passenger','shirahama','utility','fishing','transport80','transport120'];
const [out,...keys]=process.argv.slice(2);
for(const key of keys.length?keys:names){
  if(!names.includes(key))throw new Error(key);
  const root=makeBoat(key);
  let g=root.children[0].geometry;
  if(g.index)g=g.toNonIndexed();
  const a=g.attributes, n=a.position.count;
  if(!n||n%3||a.color.count!==n||a.normal.count!==n)throw new Error('Missing or invalid '+key+' mesh');
  const blocks=[a.position,a.normal,a.color].map(attr=>{
    if(!(attr.array instanceof Float32Array)||attr.itemSize!==3)throw new Error('Expected float3 '+key);
    return Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength);
  });
  writeFileSync(join(out,key+'.bin'),Buffer.concat(blocks));
  console.log(key,n/3);
}
