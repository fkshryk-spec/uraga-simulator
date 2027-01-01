// Estimated sailing polar for a square-rigged auxiliary steamer. Wind is
// meteorological (from, true degrees), velocities in metres per second.
import {rigVectors} from './rig-vectors.js';
import {rigInPort as sheltered} from './rig-port.js';
export const periodKeys=['bark488','kurofune','steam728','paddle773','paddleM','steam804','steam1002'];
const rad=Math.PI/180,kt=.514444;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
export const rigDefaults=(mode='steam')=>({mode,from:255,ms:7,brace:'auto',yard:0,upwind:'tack',maneuver:'',assist:false,inPort:false,reef:'auto',canvas:mode==='steam'?0:1,lift:0,tack:0});
export function validRig(r){
  return r&&['sail','mix','steam'].includes(r.mode)&&['auto','full','half','low','off'].includes(r.reef)&&
    [r.from,r.ms,r.canvas,r.lift,r.tack].every(Number.isFinite)&&r.from>=0&&r.from<360&&r.ms>=0&&r.ms<=25&&
    r.lift>=0&&r.lift<=1&&r.canvas>=0&&r.canvas<=1&&[-1,0,1].includes(r.tack);
}
export function changeRig(sim,patch){
 editRig(sim,patch);
}

export function editRig(s,patch){
 const b=s.own,r=s.bakumatsu?.rig??b.rig;if(!r)return;
 b.rig=r;
 if('from' in patch||'ms' in patch)r.userWind=true;
 if('mode' in patch||'reef' in patch||'upwind' in patch){
   r.tack=0;r.assist=false;r.leg=null;
   if(r.maneuver==='failed')r.maneuver='';
   if(patch.mode==='steam'){patch={...patch,maneuver:''};r.yard=0;r.goal=0;}
 }
 if('maneuver' in patch){
   r.elapsed=0;r.turnSign=0;r.crossed=false;
   if(!patch.maneuver)b.helm=b.rudder=0;
 }
 Object.assign(r,patch);
 r.inPort=sheltered(s);
 if(r.inPort){r.mode='steam';r.canvas=0;r.maneuver='';}
 if(r.mode==='sail'){b.throttle=0;b.routeSpeed=false;}
 if(s.bakumatsu)s.bakumatsu.refresh=0;
 if(s.automatic)s.automatic.due=0;
}
function trim(b,r){
 const rel=wrap(r.from*rad-b.heading);
 const apparent=Math.atan2(r.ms*Math.sin(rel),r.ms*Math.cos(rel)+b.speed);
 // Mid-angle rule using apparent wind. Angle measured from athwartships.
 return clamp(Math.sign(apparent)*(90-Math.abs(apparent/rad)/2),-65,65);
}
export function polar(b,r){
 const deg=Math.abs(wrap(r.from*rad-b.heading)/rad);
 const drive=deg<45?0:deg<68?(deg-45)/23*.64:deg<117?.64+.36*(deg-68)/49:1-.28*(deg-117)/63;
 const loss=Math.max(0,Math.cos((trim(b,r)-(r.yard??0))*rad))**2;
 return Math.min(12,b.spec.maxKnots*.9,r.ms*.93*drive*loss);
}
export function windLeg(s,wanted,course,speed){
 const b=s.own,h=s.bakumatsu,r=h?.rig??b.rig;
 const rel=wrap(wanted-r.from*rad);
 const headwind=Math.abs(rel)<rad*(r.tack?59:52);
 if(r.mode==='steam'||r.inPort){r.assist=false;r.tack=0;r.leg=null;return wanted}
 if(r.reef==='off'){r.assist=true;r.tack=0;r.leg=null;return wanted}
 const narrow=(!h&&s.zone?.id&&(s.automatic?.mode!=='hold'||s.zone.distance<3*b.spec.length||r.assist&&!!r.leg))||h&&(!h.world||h.left<900||h.error>135||h.station<120);
 const unsafe=s.automatic?.danger||s.automatic?.standOn||b.docking||s.mooring;
 r.assist=!!(unsafe||r.ms<.5||b.speed<.45||r.assist&&b.speed<1.2||headwind&&(narrow||r.upwind==='engine'));
 if(r.assist||!headwind){r.tack=0;if(!headwind||r.upwind==='engine')r.leg=null;return wanted}
 if(!r.leg||Math.abs(wrap(wanted-r.leg.heading))>32*rad)r.leg={x:b.x,z:b.z,heading:wanted};
 const u=course??r.leg;
 const side=(b.x-u.x)*Math.cos(u.heading)+(b.z-u.z)*Math.sin(u.heading);
 const span=h?clamp(Math.min(h.station+60,h.left*.16,30+speed*14),19,115):Math.max(110,1.85*b.spec.length);
 if(!r.tack)r.tack=Math.abs(side)>8?-Math.sign(side):rel<0?-1:1;
 if(side*r.tack>span||h?.error>2*span&&side*r.tack>0)r.tack*=-1;
 return r.from*rad+r.tack*63*rad;
}
export function adjustCanvas(sim,speed){
 const h=sim.bakumatsu,b=sim.own,r=h?.rig??b.rig;
 const byWind=r.ms>=18?.25:r.ms>=11?.5:1;
 const limit=speed??12;
 const potential=polar(b,r);
 const area=Math.min(byWind,{off:0,low:.25,half:.5,full:1,auto:1}[r.reef]??0);
 r.goal=r.inPort||r.mode==='steam'||r.assist?0:Math.min(area,(limit/Math.max(.05,potential))**2);
 if(r.inPort||r.mode==='steam')return speed;
 if(r.assist)return Math.min(4,limit);
 if(r.mode==='sail')return 0;
 return Math.sign(limit)*Math.sqrt(Math.max(0,limit**2-potential**2*r.goal));
}
function maneuver(b,r,dt){
 if(!['tack','wear'].includes(r.maneuver))return;
 const rel=wrap(r.from*rad-b.heading),tack=r.maneuver==='tack';
 r.elapsed=(r.elapsed||0)+dt;
 if(!r.turnSign){
   r.turnSign=(Math.sign(rel)||1)*(tack?1:-1);
   r.target=r.from*rad+r.turnSign*(tack?67:111)*rad;
 }
 const left=wrap(r.target-b.heading)*r.turnSign;
 const remaining=left<-.12?left+2*Math.PI:left;
 b.steady=null;
 const kick=r.turnSign*clamp(remaining*50-Math.abs(b.yawRate)*490,-18,35);
 b.helm=b.rudder=kick;
 if(remaining<.055||r.elapsed>440||tack&&b.speed<.48&&Math.abs(rel)<rad*51){
   r.maneuver=remaining<.055?'':'failed';
   b.helm=b.rudder=0;
 }
}
export function sailStep(sim,dt){
 const h=sim.bakumatsu,b=sim.own,r=h?.rig??b.rig;
 b.rig=r;
 if(h)r.inPort=sheltered(sim);
 if(r.inPort){r.mode='steam';r.canvas=0;r.maneuver='';r.tack=0;r.assist=false;}
 if(!sim.automatic){r.assist=false;r.tack=0;r.leg=null;adjustCanvas(sim,null)}
 if(r.mode==='steam'){r.goal=0;if(b.spec.cutter)r.canvas=0;}
 const only=r.mode==='sail'&&!r.assist;
 if(only){b.throttle=0;b.routeSpeed=false;}
 if(r.mode!=='steam'&&!r.inPort)maneuver(b,r,dt);
 const goal=r.mode==='steam'?0:r.brace==='auto'||r.brace==null?trim(b,r):clamp(Number(r.brace),-65,65);
 r.yard=(r.yard||0)+clamp(goal-(r.yard||0),-dt*8,dt*8);
 const up=h?.key==='bark488'&&only&&Math.abs(b.thrust)<.035;
 r.lift=clamp(r.lift+(up?1:-1)*dt/24,0,1);
 r.canvas=clamp(r.canvas+clamp((r.goal??r.canvas)-r.canvas,-dt/12,dt/18),0,1);
 const rel=wrap(r.from*rad-b.heading),v=polar(b,r);
 // Retain the vessel polar as the speed limit. Use a dimensionless
 // apparent-wind correction, never add a second independent thrust.
 const a=r.canvas>0?rigVectors(sim):null;
 const dynamic=a?.area*.5*1.225*(a?.apparentWind.mag??0)**2;
 const forward=a?a.force.x*Math.sin(b.heading)-a.force.z*Math.cos(b.heading):0;
 const trimFactor=a?.luffing?0:dynamic>0?.82+.18*clamp(forward/dynamic,0,1):1;
 const cross=Math.sin(rel);
 const pressure=a?.luffing?.14:a&&r.ms>.05?clamp(a.apparentWind.mag/r.ms,.65,1.25):1;
 const heel=clamp(cross*Math.abs(cross)*r.ms**2*.115*r.canvas*pressure,-17,17);
 b.sailHeel=(b.sailHeel||0)+(heel*rad-(b.sailHeel||0))*(-Math.expm1(-dt/3));
 if(!r.canvas&&!r.lift&&!only){delete b.windDrive;return}
 const stalled=r.maneuver==='failed'&&only&&Math.abs(rel)<51*rad;
 const backing=stalled?Math.min(.025,r.ms*.002)*r.canvas:0;
 b.windDrive={disengaged:only||r.lift>0,load:b.spec.aheadGain*((v/b.spec.maxKnots)**2*r.canvas*trimFactor-backing),
    sway:-cross*r.ms*.022*r.canvas*pressure,resistance:only?(1-r.lift)*(b.spec.pitch==='CPP'?.024:.09):0};
 if(b.speed>12*kt&&b.windDrive.load>0)b.windDrive.load=0;
}
export function stepRig(s,dt){
 const b=s.own,r=b.rig??=rigDefaults();
 const w=s.feed?.weather;
 if(!r.userWind&&Number.isFinite(w?.wind)&&Number.isFinite(w.from)){
   r.from=(w.from%360+360)%360;r.ms=clamp(w.wind,0,25);
 }
 r.inPort=sheltered(s);
 if(s.automatic&&r.maneuver)r.maneuver='';
 if(r.inPort&&r.mode!=='steam'&&s.automatic)s.automatic.due=0;
 sailStep(s,dt);
}
