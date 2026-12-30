// Simulator-only candidate orders. All distances and speeds internally are
// metres and m/s. The UI gets true bearings, seconds and knots.
import {groundVector,predictCPA,targetVector} from './cpa.js';
import {KNOT} from './units.js';
import {project} from './coordinates.js';
import {closest,zone} from './zones.js';
import {safeWater} from './traffic-water.js';

const rad=Math.PI/180, wrap=a=>(a%360+540)%360-180;
const dot=(x,z,h)=>x*Math.sin(h)-z*Math.cos(h);
const right=(x,z,h)=>x*Math.cos(h)+z*Math.sin(h);
const previous=new WeakMap();

function category(t){
  if(t.navStatus===7||t.fishingRun||t.spec?.model==='fishing'||+t.aisType===30)return 'fishing';
  if(t.navStatus===8||+t.aisType===36||t.spec?.model==='sail')return 'sailing';
  if(t.restricted||[2,3,4,6].includes(t.navStatus))return 'restricted';
  return t.spec?.length>=200?'giant':'power';
}

// Compare projected ground tracks, including the intended course/speed
// before avoidance. Releasing a throttle cap must not recreate the conflict.
function trial(row,h,knots){
  const dx=row.vx-knots*KNOT*Math.sin(h),dz=row.vz+knots*KNOT*Math.cos(h);
  const seconds=Math.max(0,-(row.x*dx+row.z*dz)/Math.max(1e-8,dx*dx+dz*dz));
  return {seconds,distance:Math.hypot(row.x+dx*seconds,row.z+dz*seconds)};
}

function readContact(sim,t,velocity){
  if(!t||t===sim.own||t.active===false||t.reference)return;
  const x=t.x-sim.own.x,z=t.z-sim.own.z,range=Math.hypot(x,z);
  if(!(range<12000))return;
  const other=targetVector(sim,t);
  if(!other)return;
  const [vx,vz]=other;
  const actual=predictCPA(sim,t);
  if(actual.state==='missing')return;
  return {t,x,z,vx,vz,range,actual,type:category(t),bearing:(360+Math.atan2(x,-z)/rad)%360,
    relativeSpeed:Math.hypot(vx-velocity[0],vz-velocity[1])/KNOT};
}

// Include ships approaching a lane end, but not a vessel merely moving
// across the chart somewhere in Ise Bay. The TSS axis comes from the chart.
function through(sim,row,h){
  const {t,vx,vz}=row;
  if(sim.zone?.crossing&&t.zone?.id===sim.zone.id&&!t.zone.crossing)return true;
  const axis=sim.west?.route?.chart?.tss?.separation?.[0];
  if(sim.mode!=='irago'||!axis?.length)return false;
  const line=axis.map(([lon,lat])=>project(lon,lat));
  const a=closest(t,line,false),b=closest(sim.own,line,false);
  return a.distance<3500&&b.distance<3200&&Math.abs(Math.cos(h-b.angle))<.32&&
    Math.abs(dot(vx,vz,a.angle))>Math.hypot(vx,vz)*.90&&
    Math.abs(right(t.x-line[a.index].x,t.z-line[a.index].z,a.angle))<750;
}

// Test the swept candidate against the existing water mask, lane side
// and other traffic. Never change a target's track or suppress collision.
function openLeg(sim,rows,row,h,knots){
  const b=sim.own,speed=Math.max(Math.abs(b.speed),knots*KNOT),lane=sim.zone;
  for(let sec=5;sec<=80;sec+=5){
    const p={x:b.x+sec*speed*Math.sin(h),z:b.z-sec*speed*Math.cos(h),heading:h,speed,spec:b.spec};
    if(!safeWater(sim,b,p,5))return false;
    if(lane?.id&&!lane.crossing){
      const v=zone(p);
      if(v.id!==lane.id||v.wrong||v.north!==lane.north||v.distance<b.spec.beam/2+15)return false;
    }
  }
  return rows.every(r=>{
    if(r===row)return true;
    const pass=trial(r,h,knots);
    return pass.seconds>120||pass.distance>(b.spec.length+r.t.spec.length)*.55+30;
  });
}

function proposal(sim,state,row,rows,last){
  const {t,x,z,vx,vz,actual,type,range,bearing,relativeSpeed}=row;
  const b=sim.own,base=Math.max(0,state.speed),course=state.course;
  const held=last?.ship===t?last:null;
  const h=(held?.leg??course)*rad;
  const ahead=dot(x,z,h),side=right(x,z,h),along=dot(vx,vz,h),across=right(vx,vz,h);
  const motion=Math.hypot(vx,vz),length=b.spec.length+t.spec.length;
  const stopped=motion<.2,sea=through(sim,row,h);
  const heads=along<-.94*motion&&ahead>.94*range;
  const gaining=along<base*KNOT&&x*vx+z*vz>Math.sin(Math.PI/8)*range*motion;
  const kind=held?.leg!=null?'head-on':stopped?'stationary':sea?'route-crossing':
    heads?'head-on':gaining?'overtaking':ahead<-.383*range&&along>base*KNOT?'overtaken':'crossing';
  // A stationary ship lying across the track can span far more than its beam.
  const aspect=(t.heading??h+Math.PI/2)-h;
  const width=b.spec.beam+t.spec.length*Math.abs(Math.sin(aspect))+t.spec.beam*Math.abs(Math.cos(aspect));
  const margin=sea?Math.max(500,.8*length+100):kind==='stationary'?width*.5+24:
    kind==='head-on'?Math.max(125,.49*length+55):Math.max(110,.60*length+45);
  const planned=trial(row,h,base);
  const near=p=>p.seconds>0&&p.seconds<=600&&p.distance<margin;
  const emergency=actual.seconds!=null&&actual.seconds<55&&actual.distance<.5*length+18;
  const giveWay=sea||kind!=='crossing'||['restricted','fishing','sailing'].includes(type)||
    side>0&&!(sim.zone?.id&&!sim.zone.crossing&&t.zone?.crossing&&t.zone.id===sim.zone.id);
  const order=(turn,knots,ja,en,extra={})=>({
    target:String(t.id),kind,type,through:sea,range,bearing,relativeSpeed,
    cpa:actual.distance??range,tcpa:actual.seconds??0,motion:actual.state,
    turn,knots:Math.min(base,knots),reason:[ja,en],emergency,...extra
  });
  // Hold the parallel leg until the stern is clear. Route guidance may
  // already be asking to turn back to port as the cross-track error grows.
  if(held?.leg!=null&&ahead<-.55*length)return;
  if(held?.leg==null&&!near(actual)&&!near(planned))return;
  // A berthing ferry can still be moving sideways when the commanded
  // forward speed reaches zero. A conflict calls for a latched hold.
  if(state.mode==='berth')return order(0,0,'入港中に他船接近・待機','Traffic on approach · hold');
  if(!giveWay&&!emergency)return;
  if(kind==='overtaken'){
    // Braking directly in front of an overtaker makes matters worse.
    const aim=h+20*rad;
    if(emergency&&trial(row,aim,base).distance>actual.distance+10&&openLeg(sim,rows,row,aim,base))
      return order(20,base,'船尾に他船接近・右転','Close astern · turn to starboard');
    return;
  }
  if(kind==='head-on'){
    const leg=h/rad;
    const settle=held?.settle||-side>=margin-Math.min(65,base*KNOT*7.5);
    const angle=settle?0:20,aim=h+angle*rad;
    const free=openLeg(sim,rows,row,aim,base);
    if(!free)return order(0,0,'右転余地不足・停止指令','No clear starboard leg · stop ordered');
    const slow=!settle&&trial(row,aim,base).distance<margin;
    const turn=wrap(leg+angle-course);
    if(settle)return order(turn,base,'反航船が通過するまで保針','Hold until clear of opposing ship',{leg,settle});
    if(slow)return order(turn,base*.55,'行き会い・右転と減速','Head-on · turn to starboard and slow',{leg});
    return order(turn,base,'行き会い・右転','Head-on · turn to starboard',{leg});
  }
  if(ahead<0&&!emergency)return;
  if(kind==='overtaking')return order(0,Math.max(0,along/KNOT-.5),'追越しを控え先行船に追従','Hold back behind slower vessel');
  if(kind==='stationary')return order(0,0,'前方に停止船・停止指令','Stopped vessel ahead · stop ordered');
  if(emergency)return order(0,0,'他船接近・停止指令','Close quarters · stop ordered');
  // Cross the through lane on the original heading. Judge both lanes
  // before entering. Do not slow to cut in front of a crossing vessel.
  if(sea){
    const limit=Math.min(4.5,base);
    const eta=-side/across;
    if(eta<=0&&!near(actual))return;
    if(eta>0&&ahead+(along-limit*KNOT)*eta<.5*length+45)
      return order(0,0,'航路船の通過待ち・停止指令','Wait for through traffic · stop ordered');
    return type==='giant'?order(0,limit,'巨大船の船尾を通過','Pass astern of large through ship'):
      order(0,limit,'横断前に航路船を避航','Give way to through traffic');
  }
  const cause={restricted:['操縦等に制約のある船','Restricted vessel'],fishing:['漁船','Fishing vessel'],
    sailing:['帆船','Sailing vessel']}[type]??['右舷横切り船','Starboard crossing'];
  if(side>0&&!sim.zone?.id&&!sim.west?.channelRule&&
    trial(row,h+30*rad,base).distance>=margin&&openLeg(sim,rows,row,h+30*rad,base))
    return order(30,base,cause[0]+'を避航・右転',cause[1]+' · turn to starboard');
  for(const fraction of [.65,.4,.2]){
    const k=base*fraction;
    if(trial(row,h,k).distance>=margin+30)
      return order(0,k,cause[0]+'を避航・減速',cause[1]+' · slow down');
  }
  return order(0,0,'CPA不足・停止指令','Insufficient CPA · stop ordered');
}

export function assessTraffic(sim,state){
  if(!['avoid','berth'].includes(state.mode)||!Number.isFinite(state.speed)||!Number.isFinite(state.course)){
    previous.delete(state);return null;
  }
  const own=groundVector(sim)??groundVector(sim.own);
  if(!own)return null;
  const rows=[];
  for(const t of sim.traffic??[]){
    const row=readContact(sim,t,own);
    if(row)rows.push(row);
  }
  const last=previous.get(state);
  const held=last?.sim===sim&&sim.time>=last.time&&sim.time-last.time<=3?last:null;
  let result=null,ship;
  for(const row of rows){
    const p=proposal(sim,state,row,rows,held);
    if(!p)continue;
    if(!result||Number(p.emergency)>Number(result.emergency)||
      p.emergency===result.emergency&&(p.knots<result.knots||p.knots===result.knots&&p.tcpa<result.tcpa)){
      result=p;ship=row.t;
    }
  }
  if(result?.leg!=null)previous.set(state,{sim,ship,time:sim.time,leg:result.leg,settle:result.settle});
  else previous.delete(state);
  return result;
}
