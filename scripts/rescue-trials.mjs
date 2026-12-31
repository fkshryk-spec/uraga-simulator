// Refit the advisory headings after changing the steering model.
// Simulated calm water, no wind or current. These are not sea trials.
import {writeFileSync} from 'node:fs';
import {createBoat,setCruise,stepBoat,KNOT,rudderRange} from '../src/dynamics.js';
import {entrySpeed,eligible,deg} from '../src/rescue.js';
import ships from '../data/ships.json' with {type:'json'};
import prior from '../data/rescue-turns.json' with {type:'json'};
const only=new Set(process.argv.slice(2));
const table=only.size?{...prior}:{};
function run(p,side,change,mid,slow=0){
  const boat=setCruise(createBoat(p),entrySpeed(p)),hard=rudderRange(p)*side;
  const dt=p.length<25?.05:.24;
  let phase=0;

  for(let t=0;t<1950;t+=dt){
    const yaw=side*boat.heading/deg;
    if(!phase&&yaw>=change)phase=1;
    if(!slow&&phase===1&&yaw<=mid-180)phase=2;
    boat.helm=boat.rudder=!phase?hard:phase===1&&!slow?-hard:0;
    if(slow){
      if(yaw>=slow)boat.throttle=-.95;
      if(boat.speed<.48*KNOT){
        const miss=Math.hypot(boat.x-p.beam*side/2,boat.z);
        return {score:miss+.5*Math.max(0,yaw-345),miss};
      }
    }else if(phase===2&&Math.abs(boat.yawRate)<.04*deg){
      const err=yaw+180;
      const miss=Math.abs(boat.x-boat.z*Math.tan(boat.heading));
      return {score:miss+Math.abs(err)*p.length/50,miss};
    }
    stepBoat(boat,dt);
  }
  return {score:1e8,miss:null};
}
for(const [key,p] of Object.entries(ships)){
 if(!eligible(key)||only.size&&!only.has(key))continue;
 table[key]=[1,-1].map(side=>{
   let w={score:Infinity},a={score:Infinity};
   function W(x,y){const res=run(p,side,x,y);if(res.score<w.score)w={...res,x,y};}
   function A(x,y){const res=run(p,side,x,0,y);if(res.score<a.score)a={...res,x,y};}
   W(60,20);A(250,240);
   for(let x=34;x<=82;x+=6)for(let y=10;y<=50;y+=10)W(x,y);
   for(let x=220;x<=340;x+=10)for(let y=60;y<=360;y+=18)A(x,y);
   const wb=w,ab=a;
   for(let k=-4;k<=4;k+=2)for(let j=-5;j<=5;j+=2){
     W(wb.x+k,wb.y+j);
     A(ab.x+k,ab.y+j);
   }
   return [w.x,w.y,a.x,a.y,...[w.miss,a.miss].map(v=>v==null?null:Math.round(v*10)/10)];
 });
 console.log(key,JSON.stringify(table[key]));
}
writeFileSync(new URL('../data/rescue-turns.json',import.meta.url),JSON.stringify(table,null,0)+'\n');
