// Bake only the near-shore terrain inside Kudako Shima. Do not resample
// surrounding sea cells in the separate offshore height grid.
import {writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {Scene} from '../vendor/three.module.min.js';
import {inside} from '../src/zones.js';
import {project} from '../src/coordinates.js';
import coast from '../data/west-coast.json' with {type:'json'};
const hook=registerHooks({resolve(id,c,next){
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(id,c);
}});
const {westLand}=await import('../src/west-land.js');
hook.deregister();
const lon=132.564,lat=33.969,at=project(lon,lat);
const polygon=coast.polygons.find(r=>inside(at,r.map(([x,y])=>project(x,y))));
if(polygon?.length!==18)throw Error('Review revised island geometry before baking');
const bounds=[at.x-600,at.z-600,at.x+600,at.z+600];
const land=westLand(new Scene(),{polygons:[polygon.map(([x,y])=>{const p=project(x,y);return [p.x,p.z];})],bounds,elevation:coast.elevation});
land({position:{...at,y:12}},at,true,false);
const xyz=[],faces=[];
for(const {mesh} of land.tiles)if(mesh){
  const g=mesh.geometry,p=g.attributes.position,base=xyz.length/3;
  for(let i=0;i<p.count;i++)xyz.push(Math.round((p.getX(i)-at.x)*1e6/91000),
    Math.round(p.getY(i)*100),Math.round((at.z-p.getZ(i))*1e6/111000));
  for(const j of g.index.array)faces.push(base+j);
}
land.dispose();
if(!faces.length)throw Error('Empty island');
writeFileSync(new URL('../data/kudako-inset.json',import.meta.url),JSON.stringify({lon,lat,xyz,faces})+'\n');
console.log('Kudako mesh',xyz.length/3,faces.length/3);
