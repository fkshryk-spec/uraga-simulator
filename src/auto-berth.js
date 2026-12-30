// Prototype, outbound Kagoshima exercise only. Gains and safety limits below
// are simulator estimates for the 79 m twin-screw ferry, not port rules.
import {safeWater} from './traffic-water.js';
import {KNOT} from './units.js';
import {courseOf} from './guide-path.js';
import {dockingOrder,setDocking} from './docking-drive.js';
import {nearbyQuays} from './quay-edges.js';
import {hullGap,fenderLayout,fixedPads} from './hull-gap.js';

const rad=Math.PI/180;
const clip=(x,cap=1)=>Math.max(-cap,Math.min(cap,x));
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))/rad;
const neutral={port:0,starboard:0,bow:0,stern:0,rudder:0};
const labels={
  track:['桜島港沖へ','To the harbour approach'],
  entry:['防波堤入口へ','Enter between the breakwaters'],
  turn:['港内で右回頭','Turn to starboard'],
  parallel:['仮想岸壁に平行・減速','Align with simulated quay and slow'],
  sway:['右舷寄せ・横移動','Close in to starboard'],
  stop:['防舷材に接触・機関停止','Fender contact · stop engines'],
  lines:['仮想岸壁・もやい作業','Securing lines at simulated quay'],
  moored:['仮想岸壁・係留完了・機関停止','Simulated quay · all fast · engines stopped']
};
export function canAutoBerth(sim){
  return sim.mode==='ryukyu'&&sim.west?.route?.sakura?.ports[0].part===181&&
    sim.own.spec.appearance==='ferry'&&sim.own.spec.length===79;
}
export function releaseAutoBerth(sim){
  // Neutralise old orders before applying the player's first new input.
  // Keep the independent control panel and its motor inertia when alongside.
  if(sim.own.docking)dockingOrder(sim,neutral);
  else sim.own.helm=sim.own.rudder=sim.own.throttle=0;
}
function phase(sim,s,stage,reason=labels[stage]){
  s.reason=reason;
  if(s.stage===stage)return;
  s.stage=stage;
  s.log.push({stage,at:sim.time,reason,targetHeading:s.targetHeading,targetKnots:s.targetKnots,
    gapBow:s.gapBow,gapStern:s.gapStern,lateralKnots:s.lateralKnots,groundKnots:sim.groundSpeed/KNOT,
    ...(stage==='stop'?{contactKnots:s.contactKnots,contactLateralKnots:s.contactLateralKnots}:{})});
}

// Follow the exercise polyline, extending the sight line through bends.
// Use the chart's mean-latitude correction and compensate cross-current.
function approach(sim,s,run,vx,vz){
  const {own:b,west:{nav,path}}=sim;
  let i=nav.i,a=path[i-1],p=path[i];
  let length=Math.hypot(p.x-a.x,p.z-a.z);
  let f=85+((b.x-a.x)*(p.x-a.x)+(b.z-a.z)*(p.z-a.z))/length;
  while(f>length&&i<path.length-1){
    f-=length;a=p;p=path[++i];length=Math.hypot(p.x-a.x,p.z-a.z);
  }
  const k=Math.max(0,Math.min(1,f/length));
  const course=courseOf(b,{x:a.x+(p.x-a.x)*k,z:a.z+(p.z-a.z)*k})*rad;
  const cross=vx*Math.cos(course)+vz*Math.sin(course)+(b.windSway||0);
  const heading=course-Math.asin(clip(cross/Math.max(KNOT,b.speed),.35));
  s.targetHeading=(heading/rad+360)%360;
  s.targetKnots=3;
  b.throttle=clip(3/b.spec.maxKnots+.14*(3*KNOT-b.speed));
  b.helm=b.rudder=clip((angle(heading-b.heading)-9*b.yawRate/rad)*1.85,11);
  phase(sim,s,run>500?'track':run>235?'entry':'turn');
}

// This is the simulation's 98 m shoreline face west of the ramp, not
// an assertion that a real ferry can use it. Refuse a changed coastline.
function findQuay(sim){
  const {chart,sakura}=sim.west.route,p=sakura.ports[1],pin=chart.toLocal(p.lon,p.lat);
  return nearbyQuays(sim,300).find(e=>Math.hypot((e.x+e.u)/2-pin.x+110.5,(e.z+e.v)/2-pin.z+44.5)<3&&
    Math.abs(Math.hypot(e.u-e.x,e.v-e.z)-98)<3&&e.nx>.7&&e.nz<-.6);
}
function measurements(sim,q){
  const gaps=hullGap(sim.own,1,[q]);
  const lateralKnots=-((sim.groundVx||0)*q.nx+(sim.groundVz||0)*q.nz)/KNOT;
  return {gapBow:gaps.bow,gapStern:gaps.stern,lateralKnots};
}
function alignment(b,q){
  const dx=b.x-(q.u+q.x)/2,dz=b.z-(q.v+q.z)/2;
  const heading=Math.atan2(-q.nz,-q.nx);
  const ahead=dx*q.nz-dz*q.nx;
  const pad=fixedPads[fenderLayout(q,b.spec.length).form][0][2];
  const across=dx*q.nx+dz*q.nz-b.spec.beam/2-pad;
  const yaw=Math.abs(angle(heading-b.heading));
  return {ahead,across,heading,yaw};
}
// Pure eligibility check. Never move the ship, release lines or restart
// the manoeuvre at an earlier waypoint when the player hands control back.
export function berthResume(sim){
  const reject=(reason,m={})=>({ok:false,gapBow:null,gapStern:null,lateralKnots:null,...m,reason});
  const unsupported=['桜島港行き79 m級専用','Outbound 79 m ferry only'];
  if(!canAutoBerth(sim))return reject(unsupported);
  const b=sim.own,end=sim.west.path.at(-1),run=Math.hypot(end.x-b.x,end.z-b.z);
  const q=run<145?findQuay(sim):null;
  const m=q?measurements(sim,q):{};
  if(sim.mooring){
    if(!q||sim.mooring.edge.key!==q.key||sim.mooring.work?.release!=null||sim.departure)
      return reject(['係留先・解らん状態を確認','Check the berth and line release'],m);
    return {ok:true,quay:q,final:true,...m};
  }
  const rejoin=['港口手前で減速し、標準経路に戻って再試行',
    'Slow before the entrance, rejoin the track and retry'];
  const a=q&&alignment(b,q);
  if(run>45&&!b.docking&&(!a||a.ahead>35)){
    if(sim.west.nav.off>80||Math.abs(b.speed)>5*KNOT)return reject(rejoin,m);
    return {ok:true,final:false,...m};
  }
  if(!q)return reject(rejoin,m);
  const {ahead,across,yaw}=a;
  const c=sim.driftOff?null:sim.current,vx=c?.vx||0,vz=c?.vz||0;
  if(sim.feed?.weather?.wind>8||Math.hypot(vx,vz)>.3||
     across<18&&Math.hypot(vx+(b.windSway||0)*Math.cos(b.heading),vz+(b.windSway||0)*Math.sin(b.heading))>.15)
    return reject(['風・潮流が弱まるまで離れて待機','Stand clear until wind and current ease'],m);
  const lateral=Math.abs(m.lateralKnots)+Math.abs(b.yawRate)*b.spec.length/(2*KNOT);
  const gap=Math.min(m.gapBow??Infinity,m.gapStern??Infinity);
  if(b.portLocked||b.starboardLocked||sim.berthing?.warningUntil>sim.time||sim.castOff||
     across<-.05||across>80||ahead< -12||ahead>130||yaw>20||gap<0||lateral>1.1||Math.abs(b.speed)>3.5*KNOT||
     across<18&&(m.gapBow==null||m.gapStern==null||Math.abs(b.speed)>.6*KNOT||yaw>6)||
     across<6&&(lateral>.55||Math.abs(ahead)>8)||across<1&&lateral>.25)
  {
    // Offer a short manual retreat normal to this quay. Never issue a
    // manoeuvring order or present a known obstructed path as usable.
    const away=Math.ceil(12-across);
    if(yaw<=20&&away>0&&away<=13){
      for(let step=0;step<=away;step++){
        const p={x:b.x+step*q.nx,z:b.z+step*q.nz,heading:b.heading};
        if(!safeWater(sim,b,p)||(sim.traffic??[]).some(t=>
          Math.hypot(t.x-p.x,t.z-p.z)<(b.spec.length+(t.spec?.length??80))/2+5))
          return reject(['退避先を確認できず・手動で周囲確認','No clear retreat found · check surroundings'],m);
      }
      return reject([`周囲確認 → 左舷側へ約${away} m離す → 岸壁と平行に停止`,
        `Check clear → ease to port ~${away} m → stop parallel`],{...m,retreatMetres:away});
    }
    return reject(['周囲確認 → 岸壁から離れる → 平行に停止して再試行',
      'Check clear → stand off → stop parallel and retry'],m);
  }
  return {ok:true,final:true,quay:q,...m};
}
function motors(sim,s,heading,surge,sway,vx,vz){
  const b=sim.own,d=b.docking;
  const c=Math.cos(b.heading),sn=Math.sin(b.heading);
  const through=surge-vx*sn+vz*c;
  const drag=through/(KNOT*(through<0?3.5:5));
  const axial=clip(.29*drag+.71*drag*Math.abs(drag)+1.85*(through-b.speed));
  const power=Math.sign(axial)*Math.sqrt(Math.abs(axial));
  const lateral=sway-vx*c-vz*sn-(b.windSway||0);
  const jets=clip(lateral/.63+1.64*(lateral-d.sway),.75);
  const turn=clip(.035*angle(heading-b.heading)-.425*b.yawRate/rad,.34);
  s.targetHeading=(heading/rad+360)%360;
  s.targetKnots=surge/KNOT;
  return dockingOrder(sim,{port:power,starboard:power,bow:jets+turn,stern:jets-turn,rudder:0});
}

// A latched hold. Do not silently resume a rejected approach after a gust
// or an obstacle has cleared. Ease off a nearby quay under power.
function wait(sim,s,why,vx,vz){
  const b=sim.own;
  if(!s.hold){
    s.aborted++;
    const q=s.quay;
    const away=q&&sim.berthFace?.edge.key===q.key?Math.max(0,8-sim.berthFace.gap):0;
    s.hold={x:b.x+away*(q?.nx??0),z:b.z+away*(q?.nz??0),heading:b.heading,why};
  }
  const {x,z,heading}=s.hold;
  s.targetKnots=0;
  s.targetHeading=(heading/rad+360)%360;
  phase(sim,s,'wait',s.hold.why);
  if(!b.docking&&!setDocking(sim,true)){
    b.helm=b.rudder=0;b.throttle=clip(-b.speed,.6);
    return;
  }
  const c=Math.cos(b.heading),sn=Math.sin(b.heading);
  const surge=clip(((x-b.x)*sn-(z-b.z)*c)*.04,.4);
  const sway=clip(((x-b.x)*c+(z-b.z)*sn)*.04,.25);
  if(!motors(sim,s,heading,surge,sway,vx,vz))releaseAutoBerth(sim);
  s.targetKnots=0;
}

export function autoBerth(sim,s,dt){
  if(!canAutoBerth(sim)||sim.ended||sim.anchor||s.done||!(dt>0))return;
  const {own:b,west:v}=sim,end=v.path.at(-1);
  const run=Math.hypot(end.x-b.x,end.z-b.z);
  const flow=sim.driftOff?null:sim.current,vx=flow?.vx||0,vz=flow?.vz||0;
  const abort=why=>wait(sim,s,why,vx,vz);
  s.log??=[];s.aborted??=0;
  s.next=v.nav.i;
  s.offset=v.nav.off;
  s.distance=v.nav.distance;
  if(run<140&&!s.quay)s.quay=findQuay(sim);
  if(s.quay)Object.assign(s,measurements(sim,s.quay));
  if(sim.mooring){
    s.targetKnots=0;
    if(sim.mooring.edge.key!==s.quay?.key){
      phase(sim,s,'wait',['別の岸壁に係留・手動で確認','Different quay · check manually']);
      return;
    }
    // A player may have kept a motor order during the handover. Stop
    // the controls, preserving the running line sequence and its clock.
    releaseAutoBerth(sim);
    s.done=!!sim.mooring.work?.brake;
    phase(sim,s,s.done?'moored':'lines');
    return;
  }
  if(s.hold)return abort(s.hold.why);
  // Keep the narrow entrance clear. A traffic conflict here calls for
  // holding instead of accepting a detour outside the tested approach.
  if(s.danger)return abort(['他船接近・中止して待機','Traffic conflict · abort and hold']);
  if(sim.feed?.weather?.wind>8||Math.hypot(vx,vz)>.3)
    return abort(['風・潮流が試作上限超過・待機','Wind or current exceeds trial limit · hold']);
  if(b.portLocked||b.starboardLocked)return abort(['主機制限・中止','Engine unavailable · abort']);
  if(!s.final&&run>45){
    if(v.nav.off>80||b.docking||b.speed>5*KNOT)
      return abort(['進入条件外・待機','Outside approach limits · hold']);
    return approach(sim,s,run,vx,vz);
  }
  const q=s.quay;
  if(!q||!b.docking&&!setDocking(sim,true))return abort(['岸壁・機関を確認できず待機','Quay or manoeuvring gear unavailable · hold']);
  s.final=true;
  const {ahead,across,heading,yaw}=alignment(b,q);
  const close=s.lateralKnots+Math.abs(b.yawRate)*b.spec.length/(2*KNOT);
  s.maxApproachKnots=Math.max(s.maxApproachKnots||0,s.lateralKnots);
  // Leave a margin below the game's 0.35 kt line-handling interlock
  // after de-energising the jets. Never switch off wind or current.
  if(across<18&&Math.hypot(vx+(b.windSway||0)*Math.cos(b.heading),vz+(b.windSway||0)*Math.sin(b.heading))>.15)
    return abort(['横流れ過大・係留を中止して待機','Excessive drift · abort berthing and hold']);
  if(sim.berthing?.warningUntil>sim.time||across<-.2||yaw>27||across<6&&(yaw>6||close>.55)||
    across<1&&(Math.abs(ahead)>8||close>.25))
    return abort(['接近速力・姿勢・離隔を確認・待機','Check closing speed, heading and clearance · hold']);
  if(s.stage==='stop'||sim.berthing?.contactUntil>sim.time&&sim.berthFace?.edge.key===q.key){
    if(s.stage!=='stop'){
      // Measure just before the first fender correction, not the rebound.
      s.contactKnots=s.preContactKnots??sim.groundSpeed/KNOT;
      s.contactLateralKnots=s.preContactLateral??s.lateralKnots;
      s.contactAt=sim.time;
    }
    s.targetKnots=0;
    releaseAutoBerth(sim);
    phase(sim,s,'stop');
    if(sim.time-s.contactAt>10)return abort(['係留条件を確認・待機','Mooring conditions unmet · hold']);
    return;
  }
  s.preContactKnots=sim.groundSpeed/KNOT;
  s.preContactLateral=s.lateralKnots;
  const surge=clip(ahead*.045,1.3);
  const lateral=clip((across+.26)*.027,Math.abs(ahead)>24?.12:.38);
  if(!motors(sim,s,heading,surge,lateral,vx,vz))
    return abort(['機関指令を確認・待機','Check engine orders · hold']);
  phase(sim,s,Math.abs(ahead)>24?'parallel':'sway');
}
