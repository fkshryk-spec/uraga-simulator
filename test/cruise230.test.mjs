import test from 'node:test';
import assert from 'node:assert/strict';
import {setDocking,toggleDps,dockingStep} from '../src/docking-drive.js';
import ships from '../data/ships.json' with {type:'json'};
for(const side of [-1,1])test('cruise230 estimated station keeping under steady cross drift '+side,()=>{
 const b={spec:ships.cruise230,x:0,z:0,speed:0,yawRate:0,heading:0,windSway:.1*side};
 const sim={own:b,current:{vx:.05*side,vz:.02}};
 setDocking(sim,true);toggleDps(sim);
 let peak=0,yaw=0;
 for(let i=0;i<3600;i++){
   dockingStep(b,.1,0,0,sim);
   b.x+=.1*(sim.current.vx+b.windSway*Math.cos(b.heading));
   b.z+=.1*(sim.current.vz+b.windSway*Math.sin(b.heading));
   peak=Math.max(peak,Math.hypot(b.x,b.z));yaw=Math.max(yaw,Math.abs(b.heading));
 }
 assert.ok(peak<1&&peak>.1);
 assert.ok(yaw<.015);
 assert.ok(Math.hypot(b.x,b.z)<.04);
});
