// Civil unberthing exercise. Times, forces and line properties are illustrative.
// Static orders never move the ship during checks, single-up or line retrieval.
import {hullGap,fenderLayout,fixedPads} from './hull-gap.js';
import {unproject} from './coordinates.js';
import {fenderLift} from './fender-contact.js';
import {lineEnds,leadPlan} from './line-stations.js';
import {ropeSpec,workTime,tendLines} from './mooring-work.js';
import {releaseLines,nearestFace} from './coastal-berth.js';
import {civilTugs,tugStep,tugOrder,tugReleaseBlock} from './tug.js';
import {dockingGear,resetDocking} from './docking-drive.js';
import {commandSpeed} from './orders.js';
import {manualLineStep} from './manual-lines.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const seconds=2.25,haul=4,rad=Math.PI/180;
export const checks=[
  ['荷役終了・貨物固定・喫水確認','Cargo secured · verify draught'],
  ['主機の前進・後進試験','Test engines ahead and astern'],
  ['操舵試験・左舵と右舵','Test steering to port and starboard'],
  ['スラスター（装備時）・汽笛・航海灯','Check fitted thrusters, whistle and lights'],
  ['投錨準備','Stand by anchors'],
  ['必要時は水先人乗船・出港計画の打合せ','Pilot if required · master–pilot exchange'],
  ['タグの配置と接続を確認','Check tug stations and lines'],
  ['ホース・陸電を外し、舷梯を格納','Disconnect hoses and shore power · gangway in'],
  ['VTSへ出港予定を連絡（模擬）','Report departure to VTS (sim.)']
];
export function mayUnberth(sim){
  const m=sim.mooring,p=sim.own.spec;
  return !!m?.work&&m.edge.raftId==null&&!p.naval&&!p.military&&p.model!=='escort'&&
    !['historic132','kurofune','icebreaker','usCarrier','lha257','carrier337','usCruiser'].includes(p.appearance)&&
    m.work.release==null&&workTime(sim)>=32&&!sim.anchor&&!sim.ended;
}
// No globally mandatory tug table. Environmental and ship thresholds below
// are local simulator choices. Count only on the offshore side, at the ends.
export function tugGuidance(sim){
  const b=sim.own,p=b.spec,L=p.length,e=sim.mooring?.edge??sim.departure?.edge;
  if(!civilTugs(sim))return {count:0,available:false};
  const w=sim.feed?.weather,wind=w?.wind||0,c=sim.current;
  const current=Math.hypot(c?.vx||0,c?.vz||0);
  const adverse=wind>=10||current>=.65;
  const hazard=p.model==='tanker'||/lng|oil499|bunker95/.test(p.appearance);
  const restricted=!!e&&Math.hypot(e.u-e.x,e.v-e.z)<L*1.20;
  const impaired=!!(b.portLocked||b.starboardLocked);
  const assist=!!(p.coastal499||dockingGear(p)?.bow);
  let count=L>=165?2:L>=130?1:L>=100&&!assist?1:0;
  if(assist&&L<220&&L>=130&&!restricted&&!hazard&&!adverse&&!impaired)count--;
  if(restricted||hazard||adverse||impaired||!assist&&L>=80)count=Math.max(1,count);
  const {lon,lat}=unproject(b);
  const yokohama=lon>=139.62&&lon<=139.714&&lat>=35.375&&lat<=35.484;
  return {count,available:true,adverse,hazard,restricted,assist,impaired,yokohama,wind,current};
}
function slots(sim){
  const d=sim.departure??sim.mooring,p=d?.side===1?'p':'s';
  return [p+'b',p+'a'];
}
export function tugProgress(sim){
  const list=sim.tugs?.boats||[],need=tugGuidance(sim).count;
  const open=slots(sim),assigned=list.filter(t=>open.includes(t.slot));
  const ready=assigned.filter(t=>t.phase==='ready').length;
  return {need,ready,called:list.length,pending:assigned.length-ready,
    loaded:list.some(t=>tugReleaseBlock(sim,t)==='loaded')};
}
function request(sim,pair=false){
  const open=slots(sim),need=pair?2:tugGuidance(sim).count;
  let called=open.filter(slot=>sim.tugs?.boats.some(t=>t.slot===slot)).length;
  for(const slot of open){
    if(called>=need)break;
    if(!sim.tugs?.boats.some(t=>t.slot===slot)&&tugOrder(sim,slot,'call'))called++;
  }
  return called>=need;
}
function neutral(sim){
  const b=sim.own;
  resetDocking(b);
  b.throttle=b.thrust=b.speed=b.pivot=b.portThrust=b.starboardThrust=0;
  b.helm=b.rudder=b.actualRudder=b.rudderVelocity=0;
  b.steady=b.counter=null;b.routeSpeed=false;
  if(sim.berthing)Object.assign(sim.berthing,{x:0,y:0,twist:0,assisted:false,braking:false,sway:0,turn:0});
}
function engine(b){
  const o=b.docking?.order;
  if(!o)return b.throttle||0;
  if(o.main!=null)return o.pod==null?o.main:.6*o.main+.4*o.pod*Math.cos(rad*o.podAngle);
  return .5*(o.port*Math.cos(rad*(o.portPodAngle||0))+o.starboard*Math.cos(rad*(o.starboardPodAngle||0)));
}
function rudder(b){
  const o=b.docking?.order;
  if(!o)return b.helm||0;
  return o.rudder??((o.portRudder||0)+(o.starboardRudder||0))/2;
}
function pose(b){return {x:b.x,z:b.z,h:b.heading};}
const gap=(s,d)=>hullGap(s.own,d.side,[d.edge]);
function distance(p){
  const start=p.fairlead??p.ship;
  return Math.hypot(start.x-p.shore.x,start.y-p.shore.y,start.z-p.shore.z);
}
function leads(s,b=s.own){
  const m=s.mooring,off=s.level?.offset??0;
  return leadPlan(b,m,lineEnds(b,m,off),off);
}
// Outermost available shoulder pad on the selected end, in the ship's
// forward axis. Use the same finite quay and pad intervals as hullGap().
function pivotArm(b,e,sign){
  const dx=e.u-e.x,dz=e.v-e.z,L=b.spec.length;
  const {count,spacing,form}=fenderLayout(e,L);
  const fx=Math.sin(b.heading),fz=-Math.cos(b.heading);
  const origin=(e.x-b.x)*fx+(e.z-b.z)*fz;
  const axis=(dx*fx+dz*fz)/(count*spacing);
  let far=0;
  for(let j=0;j<count;j++)for(const [offset,width,reach] of fixedPads[form]){
    const middle=sign*(origin+axis*((j+.5)*spacing+offset)+reach*(e.nx*fx+e.nz*fz));
    const radius=Math.abs(axis)*width*.5;
    if(middle-radius<=L*.5)far=Math.max(far,Math.min(L*.5,middle+radius));
  }
  return far>=L*.2?sign*far:null;
}
export function startDeparture(s,quick=false){
  if(!mayUnberth(s)||s.departure)return false;
  const m=s.mooring;
  neutral(s);
  s.departure={phase:quick?'select':'checks',task:0,edge:m.edge,side:m.side,mode:'',tension:0,stretch:0};
  m.work.single={posts:leads(s).map(p=>p.post)};
  return true;
}
export function departureOrder(s,cmd){
  const d=s.departure,b=s.own;
  if(!d||s.ended)return false;
  const tg=tugProgress(s);
  if(cmd==='call')return request(s,true);
  if(cmd==='cancel'&&['checks','select'].includes(d.phase)){
    delete s.mooring.work.single;delete s.departure;return true;
  }
  if(d.phase==='checks'&&cmd==='confirm'){
    if(d.task===6&&tg.need>tg.ready){request(s);return false;}
    if(++d.task>=checks.length)d.phase='select';
    return true;
  }
  if(d.phase==='select'&&['bow','stern','direct'].includes(cmd)){
    if(tg.need>tg.ready){request(s);return false;}
    const idx=cmd==='bow'?3:cmd==='stern'?0:-1;
    if(idx>=0){
      d.arm=pivotArm(b,d.edge,idx===3?-1:1);
      if(d.arm==null){d.noPad=true;return false;}
    }
    const order=[5,4,3,2,1,0].filter(i=>i!==idx);
    Object.assign(d,{phase:'single',mode:cmd,idx,order,at:s.time});
    return true;
  }
  if(d.phase==='spring'){
    if(cmd==='stop'){neutral(s);return true;}
    if(cmd==='ease'&&!b.docking){
      commandSpeed(b,d.idx===3?-1.8:2.4);
      b.helm=d.side*Math.min(30,b.spec.maxRudder||30);
      return true;
    }
    if(cmd==='slip'&&(d.open||tg.ready>0)&&!engine(b)&&!b.docking?.powered&&Math.abs(d.power)<.016&&d.tension<.5&&tg.need<=tg.ready){
      d.phase='recover';d.at=s.time;neutral(s);return true;
    }
  }
  if(d.phase==='clear'){
    if(cmd==='way'&&!b.docking&&d.mode!=='direct'){
      b.helm=0;commandSpeed(b,d.mode==='bow'?2.4:-1.8);return true;
    }
    if(cmd==='letgo'&&d.clear&&!tg.loaded){
      for(const t of [...(s.tugs?.boats??[])])tugOrder(s,t.slot,'release');
      delete s.departure;return true;
    }
    if(['pull','push','stop'].includes(cmd)){
      const boats=s.tugs?.boats??[];
      if(!boats.length)return false;
      return boats.map(t=>tugOrder(s,t.slot,cmd,b.spec.length>220?3:1)).every(Boolean);
    }
  }
  return false;
}

// A short line, pinned to a real post on the current quay. At working
// tension the fairlead can travel along the line by an elastic extension.
// Positive theta opens the chosen end; the opposite shoulder meets the pad.
function spring(s,d,dt){
  const b=s.own,p=b.spec,L=p.length,B=p.beam,e=d.edge,A=d.pivot;
  const sign=d.idx===3?-1:1,nx=e.nx,nz=e.nz,fx=Math.sin(A.h),fz=-Math.cos(A.h);
  const w=s.feed?.weather,c=s.current;
  const air=Number.isFinite(w?.from)?(w.wind||0)*d.side*Math.sin(w.from*rad-A.h):0;
  const current=(c?.vx||0)*nx+(c?.vz||0)*nz;
  const mass=p.displacementTons||Math.max(4,L*B*(p.draft||B*.3)*.72);
  const inertia=.37*mass*L*L;
  const spec=ropeSpec(p),k=spec.mm**2*.037/(spec.elastic*d.rest);
  d.power+=(clamp(engine(b),-1,1)-d.power)*(-Math.expm1(-dt/1.55));
  d.rudder+=clamp(rudder(b)-d.rudder,-(p.rudderRate||4)*dt,(p.rudderRate||4)*dt);
  b.actualRudder=d.rudder;
  const thrust=mass**.69*(sign>0?1.46:1.05)*d.power;
  const along=sign*(thrust+.14*B*(p.draft||2)*((c?.vx||0)*fx+(c?.vz||0)*fz));
  const duty=Math.max(0,along);
  const velocity=(along-d.tension)/mass;
  d.u=clamp((d.u+velocity*dt)*Math.exp(-1.45*Math.sqrt(k/mass)*dt),-.35,.35);
  d.travel=clamp(d.travel+d.u*dt,-.24,Math.min(1.9,d.rest*.10));
  const helm=Math.sin(rad*d.side*d.rudder);
  const moment=d.tension*(B*.31+L*.039)+duty*L*helm*(sign>0?.58:.17);
  const lever=Math.abs(d.arm??.48*L);
  const weather=(.00057*L*Math.max(1,B*.56)*air*Math.abs(air)+.46*L*(p.draft||B*.28)*current*Math.abs(current))*lever;
  const tow=9.80665*d.side*(sign*(s.tugs?.moment||0)-lever*(s.tugs?.sideForce||0));
  const jets=b.docking?.order??{},cmd=sign===1?jets.stern:jets.bow??s.berthing?.x;
  const jet=-(cmd||0)*d.side*mass**.69*L*.32;
  const loss=d.omega*(.112+4*Math.abs(d.omega));
  const max=.54/L;
  d.omega=clamp(d.omega+dt*((moment+weather+tow+jet)/inertia-loss),-max,max);
  d.theta=clamp(d.theta+dt*d.omega,0,.23);
  if(d.theta<=0&&d.omega<0)d.omega=0;
  const yaw=d.theta*d.side*sign,arm=d.arm??.48*L*sign;
  const h=A.h+yaw;
  const x=A.x+arm*(fx-Math.sin(h))+fx*d.travel*sign;
  const z=A.z+arm*(fz+Math.cos(h))+fz*d.travel*sign;
  const next={...b,x,z,heading:h},lift=fenderLift(next,s.mooring);
  next.x+=nx*lift;next.z+=nz*lift;
  if(!s.coast.ground(next)&&!s.coast.outside(next)){
    Object.assign(b,{x:next.x,z:next.z,heading:h});
  }else{
    d.omega=0;
    d.theta=(b.heading-A.h)*d.side*sign;
  }
  const lead=leads(s)[d.idx];
  d.length=distance(lead);
  // Ease the unloaded line before a receiver lifts the eye off the post.
  if(!engine(b)&&Math.abs(d.power)<.04)
    d.rest+=Math.min(.34*dt,Math.max(0,d.length-d.rest));
  d.stretch=Math.max(0,d.length-d.rest);
  d.tension=d.stretch*k;
  d.windOn=weather<0&&-weather>Math.max(moment,1);
  d.open=d.theta>=.064;
}
export function departureStep(s,dt){
  if(s.mooring?.work?.manual){
    neutral(s);
    if(s.tugs)tugStep(s,dt);
    manualLineStep(s,dt);
    return true;
  }
  if(!s.departure){
    if(s.mooring&&s.tugs)tugStep(s,dt);
    if(s.mooring?.work?.guardTugs&&(s.own.throttle||s.own.docking?.powered)&&!s.anchor&&workTime(s)>=5){
      // Clear independent thrust as well as the telegraph. A rejected
      // departure must not freeze the current line-handling step.
      neutral(s);
      if(startDeparture(s,true))return true;
    }
    return false;
  }
  const d=s.departure,b=s.own;
  if(d.phase==='clear'){
    const g=gap(s,d);
    const face=nearestFace(b,[d.edge]);
    d.clear=(!face||face.gap>4)&&[g.bow,g.mid,g.stern,g.fender].every(n=>n==null||n>4);
    if(s.mooring||d.clear&&!s.tugs?.boats?.length&&s.time-d.at>15)delete s.departure;
    return false;
  }
  if(!s.mooring||s.anchor){
    if(s.mooring?.work)delete s.mooring.work.single;
    delete s.departure;return false;
  }
  const m=s.mooring,w=m.work,q=w.single;
  if(s.tugs)tugStep(s,dt);
  if(d.phase==='spring'){
    spring(s,d,dt);
    return true;
  }
  neutral(s);
  if(d.phase==='checks'||d.phase==='select'){tendLines(s,dt);return true;}
  // A new wind/current or a lost tug must not leave the ship apparently
  // secured with every line already shown aboard.
  const tg=tugProgress(s);
  if(tg.ready<tg.need){
    d.at+=dt;
    if(!tg.pending&&s.time>=(d.retryAt??0)){
      request(s);
      d.retryAt=s.time+3;
    }
    return true;
  }
  const holding=d.phase==='single',elapsed=s.time-d.at;
  q.clocks=Array(6).fill(holding?7:0);
  if(holding){
    for(const [j,i] of d.order.entries()){
      const left=(j+1)-elapsed/seconds;
      q.clocks[i]=left<=0?0:left>1?7:5*left;
    }
    q.active=d.order[Math.min(d.order.length-1,Math.floor(elapsed/seconds))];
    if(elapsed<seconds*d.order.length)return true;
    if(d.idx>=0){
      const rest=distance(leads(s)[d.idx]);
      Object.assign(d,{phase:'spring',pivot:pose(b),power:0,rudder:0,theta:0,omega:0,u:0,travel:0,rest,length:rest});
      q.active=d.idx;return true;
    }
  }else{
    q.clocks[d.idx]=Math.max(0,5*(1-elapsed/haul));
    if(elapsed<haul)return true;
  }
  releaseLines(s,true);
  Object.assign(d,{phase:'clear',at:s.time,tension:0,clear:false});
  return true;
}
