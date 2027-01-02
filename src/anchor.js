import {inBayLane} from './bay-rules.js';
import {KNOT} from './dynamics.js';
import {METRES_PER_YARD} from './units.js';
import {unproject} from './coordinates.js';
import {soundings} from './depth.js';
import {zone} from './zones.js';
import {oysterStatus} from './oysters.js';
import {inBisanArea,inBisanLane} from './bisan-geometry.js';

export const SHOT=27.5, MAX_DEPTH=40;
export const ANCHOR_CLEARANCE=100*METRES_PER_YARD;
const rad=Math.PI/180,gravity=9.80665*(1-1025/7850);
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// 9 m open boats. Estimated bare-hull freeboard ~0.41 m, plus seated
// crew, partly shielded. Sails act separately in wind-rig.js. The boat
// gear figures are placeholders for the simulator, not equipment advice.
const cutter=[10,6,1,.5,2.3,9,1.5];
const table={
  cutter9:cutter,cutterWhite:cutter,
  pinnace:[12,6,1,.95,3.3,12,3.6], // loaded open boat, estimates excluding canvas
  // [stockless anchor kg, chain diameter mm, max shots per side, hawse height,
  //  frontal and side windage m2, displacement tonnes] — exercise estimates
  pleasure:[22,10,3,1.2,6,15,5],escort:[3540,54,10,6,190,1410,5550],
  cargo:[7800,78,11,9,840,4420,48000],container364:[17800,111,13,14,1800,9500,170000],
  container400:[21500,127,14,16.5,2820,15400,286000],
  cruise230:[6200,68,10,12,1040,7040,31000],
  liner1912:[8000,85,12,10,650,5100,52310],
  // LNG: linear LOA interpolation of the two exercise tanker gear sets.
  // Side windage includes the exposed domes; these are exercise estimates.
  lng:[14119,102,12,15.1,1480,6150,113000],
  cape290:[14290,103,12,7.8,840,3200,206000],
  pctc:[7900,78,11,8,1120,5660,45100],
  bunker95:[2100,40,9,6,165,850,5200],roro:[5700,65,10,10.6,535,3050,21700],cable:[3900,55,10,9.5,280,1360,12300],
  tanker:[6600,70,11,7,390,1790,52000],vlcc:[16900,114,13,10,990,4700,320000],
  carrier337:[22500,115,13,13,1920,7750,101604.69],
  transport80:[1450,36,8,6,169,690,2400],transport120:[2100,46,9,7,270,1130,3500],
  lha257:[12000,95,12,13,940,5200,45695],
  usCruiser:[4500,60,11,7,250,1700,9754],usCarrier:[22500,115,13,13,1920,7750,100000],
  destroyer118a:[1850,42,9,4,120,760,2500],destroyer118b:[1600,40,9,4,115,700,2200],
  kurofune:[1640,39,8,4,230,900,3900],destroyer129:[2100,46,9,4,140,890,3050],
  izu118:[2550,47,10,6.8,250,1390,6900],
  ferry73:[1440,40,8,3.9,150,680,1977],
  jetfoil30:[140,16,4,2.5,38,128,120],
  ferry:[1440,32,8,4.5,248,815,2400],historic132:[3500,54,9,5,215,1170,15400]
};
export function gear(p){
  const key=p.model==='tanker'&&p.length>300?'vlcc':p.appearance??(p.model==='container'?'cargo':p.model);
  const [kg,mm,max,height,front,side,mass]=table[key]??table[p.model]??table.cargo;
  return {kg,mm,max,height,front,side,mass:(p.displacementTons||mass)*1000,small:p.length<20};
}
export function initialShots(depth,p){
  const g=gear(p);
  const metres=g.small?5*(depth+g.height):3*depth+90;
  return Math.ceil(metres/SHOT);
}
export function bowPoint(b){
  return {x:b.x+Math.sin(b.heading)*.46*b.spec.length,z:b.z-Math.cos(b.heading)*.46*b.spec.length,heading:b.heading,speed:b.speed};
}
export function canCheckAnchor(sim){
  return !!(sim&&(sim.freeSailing||sim.west&&(sim.anchor||inBisanArea(sim.own))));
}
export function anchoringPlan(sim,opts={}){
  const b=sim.own,p=b.spec,g=gear(p),point=bowPoint(b);
  const depth=soundings(unproject(point),sim.epoch+1000*sim.time,sim.draft??p.draft).depth;
  const standard=depth>0?initialShots(depth,p):null;
  const shots=clamp(Math.round(opts.shots||standard||1),1,g.max);
  const length=shots*SHOT,radius=Math.sqrt(Math.max(0,length**2-((depth??0)+g.height)**2))+.96*p.length;
  let nearest=Infinity,other=null;
  for(const ship of sim.traffic)if(ship.active){
    const r=gap(ship,point)-ship.spec.length/2;
    if(r<nearest){nearest=r;other=ship.name;}
  }
  const off=!canCheckAnchor(sim)||sim.ended?'locked':
    sim.tugs?.boats?.length?'tug':
    sim.zone?.id||zone(point).id||sim.west?.tide?.inRoute||inBisanLane(b)||inBisanLane(point)||inBayLane(b)||inBayLane(point)?'lane':
    oysterStatus(point)?.warning?'farm':
    !Number.isFinite(depth)?'unknown':depth>=MAX_DEPTH?'deep':depth<=(sim.draft??p.draft??0)?'shallow':
    b.throttle||b.pivot||(sim.groundSpeed??sim.sog*KNOT)>KNOT||Math.abs(b.speed)>1.5*KNOT?'stop':
    length<=g.height+depth?'short':nearest<=radius+ANCHOR_CLEARANCE?'traffic':null;
  let shore=false,channel=false;
  if(!off){
    for(let j=0;j<72;j++){
      for(let r=radius;r>0;r-=35){
        const x=point.x+r*Math.sin(j*5*rad),z=point.z+r*Math.cos(j*5*rad);
        if(sim.coast?.outside({x,z})||sim.coast?.inland(x,z)){shore=true;break;}
        if(zone({x,z,heading:0,speed:0}).id||inBisanLane({x,z})||inBayLane({x,z})){channel=true;break;}
      }
      if(shore||channel)break;
    }
  }
  return {point,depth,length,shots,standard,radius,nearest,other,g,block:off||(shore?'shore':channel?'lane':null)};
}
// Bed segment plus an unstretched static catenary. Once the full cable is
// clear of the seabed, switch to a stiff, damped axial approximation.
export function cable(s,h,x,weight,rate=0){
  if(s<=h)return {bed:0,tension:0};
  if(x<=s-h)return {bed:s-h,tension:0};
  const top=(s*s-h*h)/(2*h);
  let lo=0,hi=top;
  for(let n=0;n<18;n++){
    const a=(lo+hi)/2,run=s-Math.sqrt(h*h+2*h*a)+a*Math.acosh(1+h/a);
    if(run<x)lo=a;else hi=a;
  }
  const bed=Math.max(0,s-Math.sqrt(h*h+2*h*hi));
  const stretch=Math.max(0,x-top*Math.acosh(1+h/top));
  return {bed,tension:weight*Math.max(0,hi+stretch*180+clamp(rate,-2,2)*Math.min(hi*.5,55))};
}
export function capacity(type,soil,kg,mm,bed,drag=false){
  const rock=soil==='rock',sand=soil==='sand',high=type==='ac14';
  const anchor=rock?(drag?.3:.7):drag?(high?2:1.5):sand?(high?7:3.5):(high?10:3);
  const friction=rock?.25:sand?.75:drag?.6:1;
  return gravity*(anchor*kg+friction*.0219*mm**2*bed);
}
export function dropAnchor(sim,options={}){
  if(sim.anchor||sim.tugs?.boats?.length)return false;
  const p=anchoringPlan(sim,options);
  if(p.block)return false;
  const b=sim.own,w=sim.feed?.weather;
  const high=options.type==='ac14';
  const a=sim.anchor={...p,phase:'lower',soil:options.soil??'sand',type:high?'ac14':'stock',
    kg:options.kg>0?options.kg:p.g.kg*(high?.75:1),paid:0,bed:0,tension:0,holding:0,dragged:0,drag:false,
    x:p.point.x,z:p.point.z,vx:b.speed*Math.sin(b.heading)+(sim.current?.vx??0),
    vz:-b.speed*Math.cos(b.heading)+(sim.current?.vz??0),start:sim.time,refresh:0,
    wind:options.wind??w?.wind??5,from:options.from??w?.from??0,override:options.wind!=null,
    history:[],next:0,windLoad:0,currentLoad:0,range:0};
  b.windSway=0;b.steady=b.counter=null;b.rudder=b.helm=b.actualRudder=b.rudderVelocity=0;
  b.thrust=b.portThrust=b.starboardThrust=0;
  if(b.spec.steam)b.steamWait=b.steamRequest=b.accepted=b.draught=0;
  return a;
}
export function weighAnchor(sim){
  const a=sim.anchor;
  if(!a||a.phase==='up'||a.phase==='aweigh')return false;
  a.phase=a.touchdown?'up':'aweigh';
  return true;
}
export function anchorStep(sim,dt){
  const a=sim.anchor,b=sim.own,{g}=a,p=b.spec;
  const draft=sim.draft??p.draft??5,hx=Math.sin(b.heading),hz=-Math.cos(b.heading);
  const c=sim.current;
  const wx=c?.vx??0,wz=c?.vz??0;
  const arm=.46*p.length;
  const bow=bowPoint(b);
  if(sim.time>=a.refresh){
    const depth=soundings(unproject(a),sim.epoch+1000*sim.time,draft).depth;
    if(depth!=null)a.depth=depth;
    a.refresh=sim.time+2;
  }
  const height=a.depth+g.height;
  if(a.phase==='lower'||a.phase==='pay'){
    a.paid=Math.min(a.length,a.paid+dt*(g.small?.45:.8));
    if(a.phase==='lower'){
      a.x=bow.x;a.z=bow.z;
      if(a.paid>=height){
        a.phase='pay';a.touchdown={x:a.x,z:a.z};b.navStatus=1;
      }
    }
    if(a.paid>=a.length)a.phase='ride';
  }else if(a.phase==='up'||a.phase==='aweigh'){
    a.paid=Math.max(0,a.paid-.15*dt);
    if(a.phase==='up'&&a.paid<=height){
      a.phase='aweigh';a.drag=false;b.navStatus=0;a.liftTime=sim.time;
    }
    if(!a.paid){b.navStatus=0;sim.anchor=null;return;}
  }
  const onBed=!!a.touchdown&&a.phase!=='aweigh';
  const r=gap(bow,a),nx=(bow.x-a.x)/(r||1),nz=(bow.z-a.z)/(r||1);
  const rate=nx*(a.vx-arm*hz*b.yawRate)+nz*(a.vz+arm*hx*b.yawRate);
  const q=onBed?cable(a.paid,height,r,gravity*.0219*g.mm*g.mm,rate):{tension:0,bed:0};
  a.bed=q.bed;a.range=onBed?r:0;
  const full=capacity(a.type,a.soil,a.kg,g.mm,q.bed);
  // Lift of the flukes as the chain steepens reduces holding power.
  const slope=clamp(Math.sqrt(Math.max(0,a.paid**2-height**2))/(1.6*height),.1,1);
  a.holding=onBed?full*slope:0;
  const windDir=(a.from+8*Math.sin((sim.time-a.start)/51))*rad;
  const windX=-Math.sin(windDir)*a.wind,windZ=Math.cos(windDir)*a.wind;
  let fx=0,fz=0,torque=0;
  function load(vx,vz,rho,front,side,center){
    const u=vx*hx+vz*hz,v=-vx*hz+vz*hx;
    const fore=.5*rho*front*u*Math.abs(u),lateral=.5*rho*side*v*Math.abs(v);
    fx+=hx*fore-hz*lateral;fz+=hz*fore+hx*lateral;
    torque+=center*p.length*lateral;
    return Math.hypot(fore,lateral);
  }
  a.windLoad=load(windX-a.vx,windZ-a.vz,1.225,g.front*.85,g.side*1.05,-.065);
  a.currentLoad=load(wx-a.vx,wz-a.vz,1025,p.beam*draft*.14,p.length*draft*.89,.03);
  a.force=Math.hypot(fx,fz);
  if(onBed&&a.phase!=='up'&&q.tension>a.holding*1.01)a.drag=true;
  if(a.drag&&q.tension<.45*a.holding&&Math.hypot(a.vx,a.vz)<.07)a.drag=false;
  const limit=a.drag?capacity(a.type,a.soil,a.kg,g.mm,q.bed,true)*slope:a.holding;
  if(a.drag&&onBed){
    const d=Math.min(2,Math.max(0,(q.tension-limit)/Math.max(1,limit))*.22)*dt;
    a.x+=nx*d;a.z+=nz*d;a.dragged=gap(a,a.touchdown);
  }
  // Low-speed powered recovery is assisted towards the anchor to avoid a
  // horizontal snatch at the end. No instantaneous change of position.
  if(a.phase==='up'&&r>Math.max(0,a.paid-height)){
    const speed=Math.min(.64,r*.08);
    fx+=g.mass*(-nx*speed-a.vx)*.09;fz+=g.mass*(-nz*speed-a.vz)*.09;
  }
  a.tension=Math.min(q.tension,limit);
  fx-=nx*a.tension;fz-=nz*a.tension;
  torque-=arm*a.tension*(-hz*nx+hx*nz);
  b.yawRate=clamp(b.yawRate+dt*(torque/(g.mass*(p.length*.29)**2)-b.yawRate/(g.small?3:18)),-.04,.04);
  b.heading+=b.yawRate*dt;
  a.vx+=dt*fx/g.mass;a.vz+=dt*fz/g.mass;
  b.x+=a.vx*dt;b.z+=a.vz*dt;
  b.speed=hx*(a.vx-wx)+hz*(a.vz-wz);
  if(sim.time>=a.next){a.history.push({x:b.x,z:b.z});if(a.history.length>600)a.history.shift();a.next=sim.time+3;}
}
