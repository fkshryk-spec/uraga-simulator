// Copy the existing local-space placements, never the navigational edges.
import {yardPlans} from '../src/port-fittings.js';
const layouts={};
for(const [name,seed] of [['gantry',1],['gantry',2],['gantry',3],['tanks',0],['tanks',1],
 ['containers',1],['containers',2],['containers',3],['ferryApron',0],['ferryApron',1]]){
 const list=layouts[name+seed]=[];
 const box=(x,y,z,a,b,c,color,pitch=0)=>list.push(['b',color,x,y,z,a,b,c,pitch]);
 const drum=(x,y,z,r,a,c)=>list.push(['d',c,x,y,z,r,a]);
 const beam=(x,y,z,v,w,d,c)=>box(x,(y+v)/2,(z+w)/2,d,d,Math.hypot(w-z,v-y),c,-Math.atan2(v-y,w-z));
 yardPlans[name]({box,drum,beam},true,seed);
}
console.log(JSON.stringify(layouts));
