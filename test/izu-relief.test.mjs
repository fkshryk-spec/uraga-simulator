import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
const h=registerHooks({resolve(id,context,next){return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);}});
const {westLand}=await import('../src/west-land.js');
const {waterfront}=await import('../src/foreign-scene.js');
import {test} from 'node:test';
import assert from 'node:assert/strict';
h.deregister();
test('Izu rendered islands retain each DEM summit or GSI control point and ground streamed harbour detail',()=>{
const s=startWest(ships,'izuRun',undefined,'archive',0),chart=s.west.route.chart;
const land=westLand(new T.Scene(),s.west.geography);
const data={oshima:758,miyake:775,mikura:851};
// Continental DEM patches can extend beyond the chart's clipped land.
// Their sampled extent and actual harbour rendering are checked separately.
const islands=chart.elevation.grids.filter(r=>r.island);
assert.deepEqual(islands.map(r=>r.island),['oshima','miyake','mikura','toshima','niijima','kozu','hachijo','aoga']);
for(const r of islands){
 const local=chart.toLocal,p=local(r.lon[0],r.lat[0]),q=local(r.lon.at(-1),r.lat.at(-1));
 land({position:{...p,y:70}},s.own,true,false);
 let max=0,n=0;
 for(const {mesh} of land.tiles){
   if(!mesh?.visible)continue;
   const a=mesh.geometry.attributes.position;
   for(let i=0;i<a.count;i++)if(a.getX(i)>=p.x&&a.getX(i)<=q.x&&a.getZ(i)>=p.z&&a.getZ(i)<=q.z){max=Math.max(max,a.getY(i));n++}
 }
 assert.ok(n>0);
 assert.equal(max,data[r.island]??Math.max(...r.h),r.island);
}
const group=new T.Group(),update=waterfront(chart,group,land,s.coast,null,'izuRun');
for(const key of ['motomachi','miike','mikura']){
 const port=chart.ports.find(p=>p.key===key),eye=chart.toLocal(port.lon,port.lat);
 land({position:{...eye,y:20}},s.own,true,false);
 update(eye,false,null,eye);
 const cluster=group.getObjectByName('shore-neighborhood');
 if(key==='mikura'){
   // The rectangular footprint across this slope covers a >10 m drop.
   // A loaded building kit must not bring the rejected envelope back.
   const cliff=chart.toLocal(139.593538,33.896028);
   assert.ok(chart.buildings.some(([x,y])=>x===139.593538&&y===33.896028));
   const check=(x,z)=>assert.ok(Math.hypot(x-cliff.x,z-cliff.z)>.4,'cliff-spanning envelope must not be drawn');
   let neighbors=0;
   for(const mesh of group.children.filter(m=>m.isInstancedMesh))for(let j=0;j<mesh.count;j++){
     const a=mesh.instanceMatrix.array,off=j*16;
     check(a[off+12],a[off+14]);
     if(Math.hypot(a[off+12]-cliff.x,a[off+14]-cliff.z)<250)neighbors++;
   }
   assert.ok(neighbors>1);
   const plots=[];
   update(eye,false,{fit:()=> 'mock',batch:(_,rows)=>{plots.push(...rows);return null;}},cliff);
   for(const {x,z} of plots)check(x,z);
 }
 assert.ok(cluster?.visible,key);
 assert.ok(cluster.getObjectByName('RdCL')?.geometry.index.count>0,key);
 const edges=cluster.getObjectByName('RdCL-edges')?.geometry;
 assert.ok(edges?.index.count>0,key);
 const {position:bank,color}=edges.attributes;
 assert.equal(bank.count,color.count);
 assert.ok(bank.array.every(Number.isFinite));
 if(key==='mikura'){
   const wall=[];
   for(let i=0;i<bank.count;i++)if(color.getZ(i)>color.getX(i)){
     const x=bank.getX(i),z=bank.getZ(i),h=bank.getY(i);
     assert.ok(s.coast.inland(x,z));
     assert.ok(Math.abs(h-land.ground(x,z))<1.7,'cut must follow land');
     wall.push(h);
   }
   assert.ok(Math.max(...wall)-Math.min(...wall)>20,'ascending branch above port');
 }
 assert.ok(cluster.getObjectByName('shore-Canopy')?.count>0,key);
 if(key==='miike'){
   const grove=cluster.getObjectByName('shore-Canopy'),hall=chart.toLocal(139.563627,34.079762);
   for(let i=0;i<grove.count;i++){
     const a=grove.instanceMatrix.array,x=a[i*16+12],z=a[i*16+14];
     if(z<hall.z-25&&z>hall.z-200&&x<hall.x-49&&x>hall.x-135)
       assert.ok(land.ground(x,z)>15.6,'Miike lower bluff should be exposed');
   }
 }
 const street=cluster.getObjectByName('RdCL').geometry.attributes.position;
 for(let i=0;i<street.count;i+=25)assert.ok(Math.abs(street.getY(i)-land.ground(street.getX(i),street.getZ(i))-.15)<.22,key);
 update(eye,true,null,eye);
 assert.equal(cluster.visible,false);
}
update.dispose();
land.dispose();
});
