// Local, optional winter call. This is a dated scenario, never live traffic.
// Distances are model metres in the existing waterfront plane. An along
// coordinate of zero lies at the middle of the visible 181 m face.
import vessels from '../data/visit-fleet.json' with {type:'json'};
import {KNOT,setCruise,setPivot,yawTime} from './dynamics.js';
const half=Math.hypot(89.82,156.5)/2;
export const faceY4={x:-9004.723,z:-4512.91,h:Math.atan2(89.82,156.50),half};
const H=faceY4.h,S=Math.sin(H),C=Math.cos(H);
export function toBay(x,d){return {x:faceY4.x+x*C+d*S,z:faceY4.z+x*S-d*C}}
export function along(b){const x=b.x-faceY4.x,z=b.z-faceY4.z;return {x:x*C+z*S,d:x*S-z*C}}
export function localPoint(b,x,d){const c=Math.cos(b.heading),s=Math.sin(b.heading);return {x:b.x+c*x+s*d,z:b.z+s*x-c*d}}
export const stations=[
  {a:[-9049.63,-4434.66],b:[-8959.81,-4591.16],side:-1,ships:['visitor01']},
  {a:[-9032.7,-4427.1],b:[-8944.3,-4584.3],side:1,ships:['visitor02'],reverse:true},
  {a:[-8910.1,-4301.3],b:[-8812.2,-4473.4],side:-1,ships:['visitor04','visitor03']},
  {a:[-8892.86,-4296.24],b:[-8797,-4465.1],side:1,ships:['visitor05','visitor06']},
  {a:[-8892,-4221.8],b:[-8586.9,-3977.8],side:-1,ships:['visitor09','visitor08'],at:.275,reverse:true},
  {a:[-8892,-4221.8],b:[-8586.9,-3977.8],side:-1,ships:['visitor07'],at:.76},
  // The manifest identifies the district, not individual berths. Use water-facing
  // edges in the local coast model and disclose the provisional positions.
  {zone:'nagaura',a:[-9938.1,-5143.9],b:[-9788.3,-5459.5],side:-1,ships:['visitor10'],at:.70},
  {zone:'nagaura',a:[-9938.1,-5143.9],b:[-9788.3,-5459.5],side:-1,ships:['visitor11'],at:.32},
  {zone:'funakoshi',a:[-9999,-5731.2],b:[-10105.1,-5625],side:-1,ships:['visitor12']},
  {zone:'nagaura',a:[-10401.5,-5131.7],b:[-10366.6,-5219.6],side:-1,ships:['visitor13']},
  {zone:'funakoshi',a:[-10369.1,-5766.3],b:[-10353.4,-5669.7],side:-1,ships:['visitor14']},
  {zone:'nagaura',a:[-10350.2,-5212.8],b:[-10385.1,-5124.7],side:-1,ships:['visitor15']},
  {zone:'funakoshi',a:[-10105.1,-5625],b:[-10256.7,-5598.8],side:-1,ships:['visitor16']},
  {zone:'funakoshi',a:[-10492.9,-5685.7],b:[-10702.6,-5711.3],side:-1,ships:['visitor17']}
];
const v=id=>vessels.find(t=>t.id===id);
export const visitCameraStart=23;
export function portLayout(){
 return stations.flatMap(({a,b,side,ships,reverse=false,at=.5},i)=>{
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z,h=Math.atan2(dx,-dz);
  let gap=.69;
  return ships.map((id,k)=>{
   const spec=v(id),u=gap+spec.beam/2;gap+=spec.beam+1.1;
   return {id,spec,zone:stations[i].zone,viewSide:side*(reverse?-1:1),x:x+dx*at+Math.cos(h)*u*side,z:z+dz*at+Math.sin(h)*u*side,heading:h+(reverse?Math.PI:0),pier:i,row:k};
  });
 });
}
export const fleet=portLayout();
export const unplaced=vessels.filter(i=>!fleet.some(e=>e.id===i.id));
const clip=(x,max)=>Math.min(max,Math.max(-max,x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const pierOut=.69+v('visitor01').beam,nominal=1.1;
const stops=[-44,44];
// Half breadths sampled through both Blender hulls 2.23 m above the water.
// These are simulation geometry, not a survey of the ships or equipment.
export const fenderStations=[
 {k:-28,guest:7.783,host:7.0253},{k:28,guest:7.6517,host:6.5868}
].map(p=>({...p,diameter:nominal+8.2+7.3-p.guest-p.host}));
export function skinGap(b,f){
 const q=along(localPoint(b,f.guest,f.k));
 return -.69-7.3-f.host-q.x;
}
export const stationsAlong=[
 {fair:47,end:21,side:1},{fair:-46,end:-22,side:1},
 {fair:57,end:58,side:1},{fair:-55,end:-58,side:1},
 {fair:64,end:61,side:1},{fair:-64,end:-62,side:1}
];
// The two end restraints are sent as messengers before any breast line.
export function lineState(s,i){
 const age=s.securedAt==null?-1:s.elapsed-s.securedAt-[0,4,21,25,40,44][i];
 return {age,send:Math.max(0,Math.min(1,age/3)),receive:Math.max(0,Math.min(1,(age-3)/5)),
   tight:Math.max(0,Math.min(1,(age-8)/10))};
}
export const phaseNames=['入港','曳船接続','回頭','行き脚調整','後進','右舷寄せ','綱取り','係留'];
export const phaseEN=['Approach','Tugs fast','Pivot','Align','Astern','Close in','Pass lines','Secured'];
export function gapAt(b,k){
 const p=along(localPoint(b,b.spec.beam/2,k));
 return {gap:-pierOut-p.x,d:p.d};
}
export function startCall(sim){
 const b=sim.own;
 Object.assign(b,toBay(-91,610),{heading:H+Math.PI});
 setCruise(b,3.3);sim.trail=[{x:b.x,z:b.z}];
 sim.traffic.length=0;sim.hideRoutes=true;
 if(sim.feed){sim.feed.references=[];sim.feed.weather={...sim.feed.weather,wind:0,wave:.13,rain:0,visibility:18000,cloud:14};}
 sim.freeSailing=true;sim.driftOff=true;sim.current=null;
 sim.epoch=Date.parse('2026-12-31T16:08:00+09:00');
 sim.visit={phase:0,elapsed:0,started:0,auto:false,solid:false,angle:1,orders:[0,0],forces:[0,0],shifts:[0],held:false,
   tugs:stops.map(k=>({...localPoint(b,-69,k),vx:0,vz:0,k})),maxKt:0,launch:{...toBay(-137,500),age:0,y:0,heading:b.heading,speed:2.38},nearest:Infinity};
}
const ahead=(b,speed)=>{
 const a=clip((speed-b.speed)*.076,.027)+Math.sign(b.speed)*.248*(b.speed/(KNOT*(b.speed<0?15:30)))**2*(b.speed<0?2.02:1.65);
 return Math.sign(a)*Math.sqrt(Math.abs(a)/(.248*(a<0?2.02:1.65)));
};
export function visitConflict(sim){
 const s=sim.visit,b=sim.own;
 if(!s?.solid)return false;
 for(const host of fleet){
   if(Math.hypot(b.x-host.x,b.z-host.z)>178)continue;
   const sep=h=>{
     const x=Math.cos(h),z=Math.sin(h);
     const half=t=>(Math.abs(Math.cos(t.heading-h))*t.spec.beam+Math.abs(Math.sin(t.heading-h))*t.spec.length)*.5;
     return Math.abs((b.x-host.x)*x+(b.z-host.z)*z)-half(host)-half(b);
   };
   const gap=Math.max(sep(b.heading),sep(b.heading+Math.PI/2),sep(host.heading),sep(host.heading+Math.PI/2));
   if(gap<0)return true;
 }
 return false;
}
function progress(s,p){s.phase=p;s.started=s.elapsed;s.shifts[p]=s.elapsed}
function tow(sim,dt){
 const b=sim.own,s=sim.visit,p=s.phase,ar=.25*b.spec.length;
 let ready=true;
 for(let j=0;j<2;j++){
  const t=s.tugs[j],attached=s.called&&p<7;
  const pull=attached&&s.fast&&s.orders[j]<-.0005;
  t.ease=(t.ease??0)+((pull?3.5:0)-(t.ease??0))*(-Math.expm1(-dt/5));
  const goal=localPoint(b,attached?-(14.62+(j?6.7491:7.4816))-t.ease:-65,t.k);
  const gap=Math.hypot(goal.x-t.x,goal.z-t.z);
  if(gap>.25)ready=false;
  const dx=goal.x-b.x,dz=goal.z-b.z;
  const vx=(goal.x-t.x)*.65+Math.sin(b.heading)*b.speed+Math.cos(b.heading)*b.harbourSway-b.yawRate*dz;
  const vz=(goal.z-t.z)*.65-Math.cos(b.heading)*b.speed+Math.sin(b.heading)*b.harbourSway+b.yawRate*dx;
  const fac=Math.min(1,5.9*KNOT/Math.max(.0001,Math.hypot(vx,vz)));
  const gain=-Math.expm1(-dt/.84);
  t.vx+=(vx*fac-t.vx)*gain;t.vz+=(vz*fac-t.vz)*gain;
  t.x+=dt*t.vx;t.z+=dt*t.vz;
  // While both lines are fast, check residual longitudinal way by angling
  // each tug's thrust slightly. Integrate the force, including its yaw arm.
  const trim=attached&&s.fast&&b.pivot&&gap<2?-clip(b.speed*.122,.007):0;
  t.longitudinal=(t.longitudinal??0)+(trim-(t.longitudinal??0))*(-Math.expm1(-dt/1.4));
  b.speed+=dt*t.longitudinal;
  b.yawRate+=dt*7*t.longitudinal/(ar*ar);
  const trimAngle=Math.atan2(t.longitudinal,.035);
  const desired=b.heading+Math.PI/2-trimAngle+(p===7?Math.PI:0);
  t.heading??=b.heading;
  const aim=attached||p===7?desired:b.heading;
  t.heading+=clip(wrap(aim-t.heading),dt*.11);
  s.maxKt=Math.max(s.maxKt,Math.hypot(t.vx,t.vz)/KNOT);
  const requested=attached&&gap<2&&s.fast&&Math.abs(b.speed)<6*KNOT?s.orders[j]:0;
  s.forces[j]+=(requested-s.forces[j])*(-Math.expm1(-dt/2.2));
  b.harbourSway+=dt*s.forces[j];b.yawRate+=dt*t.k*s.forces[j]/(ar*ar);
 }
 if(ready&&s.called&&p<7&&!s.fast){s.fast=true;s.fastAt=s.elapsed;}
 if(s.launch){
  const u=s.launch;
  {
   u.y=0;
   const g=toBay(-145,130);
   const bearing=Math.atan2(g.x-u.x,u.z-g.z),remaining=Math.hypot(g.x-u.x,u.z-g.z);
   u.heading+=clip(wrap(bearing-u.heading),.12*dt);
   u.speed+=(Math.min(3.2,Math.max(0,(remaining-6)*.22))-u.speed)*(-Math.expm1(-dt/2));
   u.x+=Math.sin(u.heading)*u.speed*dt;u.z-=Math.cos(u.heading)*u.speed*dt;
  }
  u.age+=dt;
 }
}
export function takeLines(sim){
 const s=sim.visit,b=sim.own;const {d}=along(b);
 if(!s.solid||Math.abs(d)>4||Math.abs(wrap(b.heading-H))>.027||Math.hypot(b.speed,b.harbourSway)>.13||
    stops.some(k=>Math.abs(gapAt(b,k).gap-nominal)>.76))return false;
 s.orders=[0,0];b.throttle=0;setPivot(b,0);s.securedAt??=s.elapsed;progress(s,6);return true;
}
// Read actual displacements after the dynamics step, including at accelerated time.
// Reset on a new order, including a handover from automatic to manual.
export function observePivot(sim,oldX,oldZ,oldHeading){
 const s=sim.visit,b=sim.own;
 if(!b.pivot){s.sweep=null;return;}
 if(!s.sweep||s.sweep.direction!==b.pivot||s.sweep.auto!==s.auto)
   s.sweep={x:oldX,z:oldZ,angle:0,direction:b.pivot,auto:s.auto};
 const r=s.sweep;
 r.angle+=wrap(b.heading-oldHeading);
 r.drift=Math.hypot(b.x-r.x,b.z-r.z);
}
export function visitStep(sim,dt){
 const s=sim.visit,b=sim.own;s.elapsed+=dt;
 const {x,d}=along(b),yaw=wrap(H-b.heading),p=s.phase,age=s.elapsed-s.started;
 if(s.auto&&s.solid&&p<6){
  if(d<465)s.called=true;
  if(p===0&&d<419)progress(s,1);
  if(p===1){
   b.throttle=ahead(b,0);
   if(s.fast&&Math.abs(b.speed)<.008&&age>10){setPivot(b,-1);progress(s,2);}
  }
  if(p===2){
   s.orders=[.003,-.003];
   const residual=Math.max(0,-b.yawRate)*(yawTime(b.spec,b.speed)+b.spec.thrustLag);
   if(b.heading-H<residual){setPivot(b,0);s.orders=[0,0];progress(s,3);}
  }
  if(p>=3){
   const x0=p===3?-60:p===4?-44:-pierOut-b.spec.beam/2-nominal;
   const u=clip((x0-x)*.045,p===5?.161:.46);
   const acc=clip((u-b.harbourSway)*.16+u/10.18,.056);
   const yawTerm=clip((.003*yaw-.102*b.yawRate)*1406.25/44,.04);
   s.orders=[clip((acc-yawTerm)*.5,.032),clip((acc+yawTerm)*.5,.032)];
   b.throttle=ahead(b,p===3?0:-clip(d*.028,p===5?.12:1.1));
   if(p===3&&Math.abs(yaw)<.012&&Math.abs(b.yawRate)<.00045&&Math.abs(x-x0)<3)progress(s,4);
   if(p===4&&Math.abs(d)<2&&Math.abs(b.speed)<.08)progress(s,5);
   if(p===5&&Math.abs(x-x0)<.37&&Math.abs(d)<.35&&Math.abs(yaw)<.009)takeLines(sim);
  }
 }
 tow(sim,dt);
 for(const item of fenderStations){
  const arm=item.k;
  const {gap,d:station}=gapAt(b,arm);
  if(Math.abs(station)>68.5)continue;
  const compression=Math.max(0,item.diameter-skinGap(b,item));
  if(s.solid){
    s.nearest=Math.min(s.nearest,gap);
    const f=-clip(compression*.075+Math.max(0,b.harbourSway)*.065*(compression>0),.11);
    b.harbourSway+=dt*f;b.yawRate+=dt*arm*f/1406.25;
  }
 }
 if(s.securedAt!=null){
  const tight=i=>lineState(s,i).tight;
  const long=(tight(0)+tight(1))*.5,breast=(tight(2)+tight(3))*.5;
  b.harbourSway+=dt*breast*clip(.026*(-pierOut-b.spec.beam/2-nominal-x)+.0015-.19*b.harbourSway,.016);
  b.speed+=dt*long*clip(-.036*d-.32*b.speed,.015);
  b.yawRate+=dt*breast*clip(yaw*.008-.155*b.yawRate,.002);
  if(p===6&&tight(5)===1&&Math.abs(d)<.55&&Math.abs(gapAt(b,44).gap-nominal)<.08&&Math.abs(gapAt(b,-44).gap-nominal)<.08&&Math.hypot(b.speed,b.harbourSway)<.015)progress(s,7);
 }
}
