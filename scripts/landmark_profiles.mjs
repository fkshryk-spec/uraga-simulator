// The geometry source is a set of *dimensions* in the same local station
// coordinates used for clearance, rail movement and roof footprint checks.
// Send cross sections, not triangulated or projected scene geometry, to Blender.
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import {roofPlans} from '../src/ariake-quays.js';
import {drawHallPlan} from '../src/ariake-halls.js';
import {drawRailPlan} from '../src/ariake-rail.js';
import {ondoSpans} from '../src/ondo.js';
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {drawOndoPlan}=await import('../src/ondo-bridges.js');
hook.deregister();
const plans={};
function record(key){
  const rows=plans[key]=[];
  let local=[0,0,0];
  return {
    at({x,z,yaw}){local=[x,z,yaw];},
    box(x,y,z,w,h,d,c,a=0,b=0){
      rows.push(['block',x,y,z,w,h,d,c,...local,a,b]);
    },
    face(a,b,c,t,d){rows.push(['panel',t,d?[a,b,c,d]:[a,b,c]]);},
    beam(a,b,w,d,c,tube){
      if(key==='Halls')rows.push(['brace',a,b,w,c??w,d,false]);
      else rows.push(['brace',a,b,w,d,c,!!tube]);
    },
    sweep(rings,lo,hi,paint,bounds){
      if(!bounds){rows.push(['span',rings,lo]);return;}
      const path=rings.map(({x,z,rise,yaw,offset})=>[x,z,rise,yaw,...bounds(offset)]);
      // Keep every station curve and camber. Drop intermediate rings only
      // where both edges match the interpolated span within 1 cm.
      const pos=([x,z,y,yaw,a,b])=>[x+a*Math.sin(yaw),z+a*Math.cos(yaw),y,
        x+b*Math.sin(yaw),z+b*Math.cos(yaw)];
      const ref=path.map(pos),kept=[path[0]];
      function section(i,j){
        let err=.01,p=-1;
        for(let k=i+1;k<j;k++){
          const u=(k-i)/(j-i);
          const delta=Math.max(...ref[k].map((v,m)=>Math.abs(v-ref[i][m]*(1-u)-ref[j][m]*u)));
          if(delta>err){p=k;err=delta;}
        }
        if(p>0){section(i,p);section(p,j);}else kept.push(path[j]);
      }
      section(0,path.length-1);
      rows.push(['viaduct',kept,lo,hi,paint]);
    },
    finish(){}
  };
}
drawHallPlan(record('Halls'));
roofPlans((name,tint,vertices)=>(plans[name]??=[]).push(['panel',tint,vertices]));
plans.Legend=[['panel',0xffffff,[[-7.9,-.99,0],[7.9,-.99,0],[7.9,.99,0],[-7.9,.99,0]]]];
plans.Gables=[-1,1].map(s=>['panel',0xffffff,[[s*.5,0,-s*.5],[s*.5,1,0],[s*.5,0,s*.5]]]);
const track=record('Track');
drawRailPlan(true,track,record('GuidewayCar'));
drawRailPlan(false,track,record('RailCar'));
ondoSpans.forEach((span,i)=>drawOndoPlan(null,record('Arch'+i),span.clearance,!!i));
writeFileSync(process.argv[2],JSON.stringify(plans));
