// Only work on simulated hulls. AIS reference markers, net buoys and
// unconfirmed ghosts have no physical tow point.
import {touch} from './contact-hull.js';
import {asdLine,asdOrder,syncAsdGeometry} from './asd-physics.js';

export const tugSpec=Object.freeze({model:'tug',length:36,beam:10});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const valid=(v,s)=>[v.x,v.z,v.heading,s?.length,s?.beam].every(Number.isFinite)&&s.length>=2&&s.beam>0&&s.beam<=s.length;
const available=v=>v.active&&!v.reference&&!v.observed&&!v.netBuoy&&!v.spec?.netBuoy&&valid(v,v.spec);
// No distress is inferred from low speed, a stopped engine or an AIS label.
// Exceptions can be assigned explicitly by an authored scenario only.
export function canTow(v,spec=v?.spec??v){
  // Match the navigation indicator even when a report has no fishing hull type.
  if(!v||!spec||v.navStatus===7||v.fisheryShare?.deployed||v.gearDeployed||v.fishingGear?.deployed||
     v.gear?.deployed||v.fishery?.deployed||v.fishingRun||v.operatingGear||v.fishingActive)return false;
  const fishing=spec.model==='fishing'||spec.appearance==='fishing'||!!spec.fishingMethod||
    v.sceneType==='fishing'||v.model==='fishing'||v.type==='fishing'||Number(v.aisType??v.type)===30;
  return !fishing||v.towReason==='breakdown'||v.towReason==='rescue';
}
const merchant=/^(?:cargo|tanker|container|bulk|lng|roro|ropax|pctc|cruise|passenger|generalCargo|jpCoaster|coastal499|box499|oil499|cement499|cape290|bunker95|ferry|cargoFerry|utility|survey|cable|workboat|work|barge|dredger|izu118)(?:[0-9]+)?$/;
export function cpuTowable(v){
  if(!available(v)||!canTow(v))return false;
  const p=v.spec;
  if(v.towReason==='breakdown'||v.towReason==='rescue')return true;
  return !p.naval&&!p.patrol&&!p.jcg&&p.length>=tugSpec.length&&
    (!!p.workKey||merchant.test(p.model)||merchant.test(p.appearance));
}
export function tugTargets(sim,tr){
  const list=[];
  for(const v of sim.ghosts??[]){
    if(!v.solid||!canTow(v)||!valid(v,v)||!Number.isFinite(v.vx)||!Number.isFinite(v.vz))continue;
    list.push({ghost:true,id:v.id,ship:v,spec:{model:v.model,length:v.length,beam:v.beam},
      label:tr('実体船','Player')+' · '+(v.alias||tr(v.label,v.enLabel)||tr('船舶','Ship'))});
  }
  for(const v of sim.traffic??[]){
    if(!cpuTowable(v))continue;
    list.push({ship:v,spec:v.spec,label:'CPU · '+(v.spec.naval?tr('艦艇','Vessel'):v.name||tr('船舶','Ship'))});
  }
  for(const e of list)e.distance=dist(sim.own,e.ship);
  return list.filter(e=>e.distance<=2000).sort((a,b)=>Number(!!b.ghost)-Number(!!a.ghost)||a.distance-b.distance);
}
export function trainingTargets(cover,tr){
  const labels={container:['コンテナ船','Container'],coastal499:['内航貨物船','Coaster'],ferry73:['カーフェリー','Ferry'],tanker:['タンカー','Tanker']};
  return Object.keys(labels).map(key=>{
    const spec=cover.ships[key];
    return {spec,label:'CPU · '+tr(...labels[key]),ship:{x:cover.own.x,z:cover.own.z,heading:Math.PI/2,spec,speed:0,active:true}};
  });
}
export function hullInput(e){
  const v=e.ship;
  return {x:v.x,z:v.z,heading:v.heading,spec:e.spec,vx:e.ghost?v.vx:v.dx,vz:e.ghost?v.vz:v.dz,
    speed:v.speed??0,harbourSway:v.harbourSway??0,yawRate:v.yawRate??0};
}
export function haltTug(s,reason){
  asdOrder(s,'stop');
  asdLine(s,false);
  s.stopped=true;s.warning=reason;
  for(const u of [s.port,s.starboard])u.actualPower=0;
  s.tug.vx=s.tug.vz=s.tug.yawRate=0;
  s.load.fx=s.load.fz=s.load.moment=0;
  syncAsdGeometry(s);
}
export function tugPeer(s,e,sim,dt){
  const g=sim.ghosts?.find(g=>g.id===e.id&&g.solid);
  if(g&&!canTow(g)){haltTug(s,'ineligible');return;}
  if(!g||!valid(g,g)||![g.vx,g.vz].every(Number.isFinite)||g.model!==e.spec.model||
    g.length!==e.spec.length||g.beam!==e.spec.beam||g.raft&&g.raft.phase!=='clear'||g.rate!==1){
    haltTug(s,'lost');return;
  }
  const t=s.target;
  if(e.accepted&&!g.towAccepted){e.accepted=false;haltTug(s,'released');return;}
  const newFix=g.time!==e.ship.time;
  e.ship=g;e.accepted=!!g.towAccepted;
  // A player remains authoritative over their own hull. Do not transfer
  // simulated displacement or queued loads across a grant or a reconnect.
  if(dist(t,g)>Math.max(32,t.beam*1.5)){haltTug(s,'lost');return;}
  if(!s.connected&&!s.contact.force||e.accepted||newFix){
    const w=dt===0?1:Math.min(1,dt*5);
    t.x+=(g.x-t.x)*w;t.z+=(g.z-t.z)*w;
    const a=g.heading-t.heading;t.heading+=Math.atan2(Math.sin(a),Math.cos(a))*w;
    t.vx=g.vx;t.vz=g.vz;
    syncAsdGeometry(s);
  }
}
export function applyCpuMotion(s,e){
  if(e.ghost||s.stopped||!cpuTowable(e.ship))return;
  const t=s.target,v=e.ship;
  if(s.contact.force||s.line.tension)e.moved=true;
  if(!e.moved)return;
  // A selection or a slack line alone does not overwrite a traffic report.
  // Rejoin a scheduled track gradually. On ordinary traffic, resume the
  // engine order at the new position, retaining the turn imparted by the tug.
  v.tugRecovery??={x:v.x,z:v.z,heading:v.heading,speed:v.speed,dx:v.dx,dz:v.dz,
    sway:v.harbourSway||0,yaw:v.yawRate||0,seconds:0};
  v.tugRecovery.seconds=0;
  Object.assign(v,{x:t.x,z:t.z,heading:t.heading,speed:t.speed,dx:t.vx,dz:t.vz,
    harbourSway:t.harbourSway,yawRate:t.yawRate});
  v.baseHeading=t.heading;
}

export function resumeCpu(v,dt,clear){
  const prev=v.tugRecovery;
  if(!prev||dt<=0)return;
  const scheduled=(!!v.line||v.workDistance!=null)&&!v.routeHeld;
  const dx=prev.x-v.x,dz=prev.z-v.z,d=Math.hypot(dx,dz);
  const angle=prev.heading-v.heading,turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const before={x:v.x,z:v.z,heading:v.heading};
  const blend=1-Math.exp(-dt/2);
  if(scheduled){
    const fraction=Math.min(1,dt*1.2/Math.max(.001,d));
    v.x+=dx*fraction;v.z+=dz*fraction;
    v.heading+=Math.max(-dt*.03,Math.min(dt*.03,turn));
    v.dx=(v.x-before.x)/dt;v.dz=(v.z-before.z)/dt;
    v.speed=v.dx*Math.sin(v.heading)-v.dz*Math.cos(v.heading);
  }else{
    v.speed+=(prev.speed-v.speed)*blend;
    v.harbourSway*=1-blend;v.yawRate*=1-blend;
    v.heading+=v.yawRate*dt;
    v.dx=v.speed*Math.sin(v.heading)+v.harbourSway*Math.cos(v.heading);
    v.dz=-v.speed*Math.cos(v.heading)+v.harbourSway*Math.sin(v.heading);
    v.x+=v.dx*dt;v.z+=v.dz*dt;
  }
  if(!clear(v)){
    Object.assign(v,before,{speed:0,dx:0,dz:0,yawRate:0,harbourSway:0,routeHeld:true});
    delete v.tugRecovery;return;
  }
  prev.seconds+=dt;
  if(scheduled?d<=dt*1.2&&Math.abs(turn)<=dt*.03:prev.seconds>=10){
    v.baseHeading=v.heading;v.speed=prev.speed;
    v.harbourSway=prev.sway;v.yawRate=prev.yaw;
    v.dx=scheduled?prev.dx:v.speed*Math.sin(v.heading);
    v.dz=scheduled?prev.dz:-v.speed*Math.cos(v.heading);
    delete v.tugRecovery;
  }
}
export function checkWorkingArea(s,e,sim){
  const a=s.tug,b=s.target;
  if(dist(s.origin,a)>400||dist(s.origin,b)>400)return 'outside';
  if(!sim)return;
  const tug={...a,spec:tugSpec},target={...b,spec:e.spec};
  if(sim.coast?.ground?.(tug)||sim.coast?.outside?.(tug))return 'shore';
  const handled=!e.ghost&&(e.moved||s.contact.force||s.line.tension);
  if(handled&&(sim.coast?.ground?.(target)||sim.coast?.outside?.(target)))return 'shore';
  if(handled&&sim.own?.spec&&touch(target,sim.own))return 'impact';
  for(const c of sim.traffic){
    if(c!==e.ship&&available(c)&&(touch(tug,c)||handled&&touch(target,c)))return 'impact';
  }
  for(const g of sim.ghosts??[]){
    if(g.solid&&g.id!==e.id&&valid(g,g)&&(touch(tug,{...g,spec:g})||handled&&touch(target,{...g,spec:g})))return 'impact';
  }
}
