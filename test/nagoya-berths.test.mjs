import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {nagoyaStarts,station,nagoyaFit} from '../src/nagoya-berths.js';
import {atGoal} from '../src/passage.js';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {landingAt,updateLines} from '../src/coastal-berth.js';
import {dockingOrder,setDocking} from '../src/docking-drive.js';
import ships from '../data/ships.json' with {type:'json'};
const visible=atlasCatalogue();
for(const p of nagoyaStarts){
 test('Nagoya · '+p.en+' · departure and contact',()=>{
   const item=visible.find(a=>a.id==='irago'&&a.part===p.part);
   assert.equal(item.z,'jp');assert.equal(fits(item,p.ship),'');
   const sim=startWest(ships,'irago',p.ship,'archive',p.part),b=sim.own;
   assert.equal(sim.west.part,p.part);assert.ok(!sim.coast.ground(b));
   advanceFrame(sim,1);
   assert.equal(sim.ended,null);assert.equal(atGoal(sim),false);
   if(!p.face)return;
   assert.ok(sim.freeSailing&&nagoyaFit(p,b.spec));
   const {x,z,nx,nz}=station(p,b.spec);
   Object.assign(b,{x:x+nx*(b.spec.beam/2+2),z:z+nz*(b.spec.beam/2+2)});
   assert.ok(!sim.coast.ground(b));
   sim.berthFace=landingAt(sim);
   assert.ok(sim.berthFace.parallel);assert.equal(sim.berthFace.edge.key,'nagoya-'+p.key);
   sim.groundSpeed=0;updateLines(sim);sim.time+=2;updateLines(sim);
   assert.equal(!!sim.mooring,p.key!=='R2');
 });
 if(p.key?.startsWith('V'))test(p.key+' · port and starboard manual drive from standstill to all fast',()=>{
  const sim=startWest(ships,'irago',p.ship,'archive',p.part),b=sim.own;
  const {nx,nz,x,z,heading}=station(p,b.spec);
  const sign=Math.sign(Math.cos(heading)*nx+Math.sin(heading)*nz);
  const clamp=(v,r=1)=>Math.max(-r,Math.min(r,v));
  let neutral=false;
  assert.ok(setDocking(sim,true));
  for(let i=0;i<160&&!sim.mooring?.work?.brake;i++){
   const gap=(b.x-x)*nx+(b.z-z)*nz-b.spec.beam/2;
   if(!sim.mooring&&!neutral){
    const g=b.docking,sway=sign*g.sway,desired=clamp((2.35-gap)*.067,.22);
    const trim=clamp((-.16*Math.sin(b.heading-heading)-b.yawRate)*10,.25);
    const power=sign*clamp((desired/13+(desired-sway)*.14)/(.036*(g.gain||1)),.65);
    const along=(b.x-x)*Math.sin(heading)-(b.z-z)*Math.cos(heading);
    const main=clamp(-along*.012-b.speed*.8,.18);
    neutral=gap<2.51&&Math.abs(sway)<.03;
    dockingOrder(sim,neutral?{port:0,starboard:0,bow:0,stern:0}:{port:main,starboard:main,bow:power+trim,stern:power-trim});
   }
   advanceFrame(sim,1);assert.equal(sim.ended,null);
  }
  assert.ok(neutral&&sim.mooring?.work?.brake);
 });
}
