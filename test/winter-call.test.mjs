import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCoast,startSim,tick} from '../src/simulation.js';
import {fleet,unplaced,startCall,localPoint,skinGap,fenderStations,lineState} from '../src/winter-call.js';
import {commandPivot} from '../src/orders.js';
import {onVisitPier} from '../src/visit-pier.js';
import {tourPoint,tourDistance} from '../src/winter-tour.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
const c=makeCoast(coast);
test('Sightseeing viewpoints form one closed 8.83 km trace above chart water',()=>{
 assert.equal(tourDistance.at(-1).toFixed(), '8830');
 assert.deepEqual(tourPoint(0),tourPoint(tourDistance.length-1));
 for(let i=1;i<tourDistance.length;i++){
   const p=tourPoint(i-1),q=tourPoint(i),len=Math.ceil(tourDistance[i]-tourDistance[i-1]);
   for(let j=0;j<=len;j++)assert.ok(!c.inland(p.x+(q.x-p.x)*j/len,p.z+(q.z-p.z)*j/len),'land at segment '+i);
 }
});
test('All 17 ships are afloat and clear of each other, including the 141 m tender',()=>{
 assert.equal(fleet.length,17);
 assert.equal(new Set(fleet.map(v=>v.id)).size,17);
 assert.deepEqual(unplaced,[]);
 assert.equal(fleet.filter(v=>v.zone).length,8);
 assert.ok(fleet.some(v=>v.zone&&v.spec.kind==='掃海母艦'&&v.spec.length===141));
 assert.ok(fleet.some(v=>v.spec.kind==='哨戒艦'&&v.spec.length===90.5));
 for(const [i,b] of fleet.entries()){
   assert.equal(c.ground(b),false,b.id);
   assert.ok(b.spec.kind&&b.spec.kindEN&&!b.spec.number);
   for(const a of fleet.slice(0,i)){
     const separate=h=>{
       const half=v=>(Math.abs(Math.cos(v.heading-h))*v.spec.beam+Math.abs(Math.sin(v.heading-h))*v.spec.length)/2;
       return Math.abs((a.x-b.x)*Math.cos(h)+(a.z-b.z)*Math.sin(h))>half(a)+half(b);
     };
     assert.ok([a.heading,b.heading,a.heading+Math.PI/2,b.heading+Math.PI/2].some(separate),a.id+' overlaps '+b.id);
   }
 }
});
test('Y4: launch starts afloat, two tugs fast before turn, six lines are passed in order',()=>{
 const sim=startSim(ships,{features:[]},c,'yoshikura-escort150');
 startCall(sim);const {visit:s,own:b}=sim;

 assert.ok(Math.hypot(b.x-s.launch.x,b.z-s.launch.z)>100&&s.launch.y===0);
 const pose=[b.x,b.z,b.heading,sim.draft];
 s.solid=true;s.auto=true;
 assert.deepEqual([b.x,b.z,b.heading,sim.draft],pose);
 let start=null,peak=0,stages=new Set(),order=[],launchLand=0,tugLand=0;
 for(let i=0;i<60*1650&&!sim.ended&&s.phase!==7;i++){
   tick(sim);
   stages.add(s.phase);
   if(i%6===0){
     if(c.inland(s.launch.x,s.launch.z))launchLand++;
     if(s.tugs.some(t=>c.inland(t.x,t.z)))tugLand++;
   }
   if(s.phase===2){
     assert.ok(s.fast&&s.fastAt<s.shifts[2]);start??={x:b.x,z:b.z};
     peak=Math.max(peak,Math.hypot(b.x-start.x,b.z-start.z));
     for(const t of s.tugs){
       const side=localPoint(b,0,t.k);
       assert.ok(Math.hypot(side.x-t.x,side.z-t.z)<29);
     }
   }
   if(order.length<6&&lineState(s,order.length).tight===1)order.push(s.elapsed);
 }
 assert.ok(!sim.ended);assert.equal(s.phase,7);assert.equal(stages.size,8);
 assert.ok(s.maxKt<=6&&peak<5);
 assert.ok(order.length===6&&order.every((v,i)=>!i||v>order[i-1]));
 assert.ok(fenderStations.every(p=>skinGap(b,p)>p.diameter-.03&&skinGap(b,p)<p.diameter));
 assert.equal(launchLand,0);assert.equal(tugLand,0);
});

test('Y-4 visual mask covers the two long faces, not the other pier or open water',()=>{
 for(const {x,z} of [{x:-9004.7,z:-4512.9},{x:-8988.5,z:-4505.7}])assert.ok(onVisitPier(x,z));
 assert.ok(!onVisitPier(-8812,-4473)&&!onVisitPier(-8950,-4632));
});

test('manual takeover counts a complete turn across north, independently from automatic heading change',()=>{
 const m=startSim(ships,{features:[]},c,'yoshikura-escort150');
 startCall(m);const s=m.visit,b=m.own;
 s.solid=s.auto=true;
 for(let i=0;i<170*60;i++)tick(m);
 assert.ok(s.fast&&s.sweep.auto);
 s.auto=false;s.orders=[0,0];commandPivot(b,-1);
 const origin=b.heading;
 for(let i=0;i<840*60&&!m.ended;i++)tick(m);
 assert.ok(!m.ended&&s.fast&&!s.sweep.auto);
 assert.ok(Math.abs(s.sweep.angle-(b.heading-origin))<1e-6);
 assert.ok(s.sweep.angle<=-2*Math.PI&&s.sweep.drift<5);
 commandPivot(b,0);tick(m);assert.equal(s.sweep,null);
 commandPivot(b,1);tick(m);assert.ok(s.sweep.direction===1&&Math.abs(s.sweep.angle)<.01);
});
