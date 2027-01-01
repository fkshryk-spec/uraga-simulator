// Simulator-only candidate orders. All distances and speeds internally are
// metres and m/s. The UI gets true bearings, seconds and knots.
import {groundVector,predictCPA,targetVector} from './cpa.js';
import {KNOT} from './units.js';
import {project} from './coordinates.js';
import {closest,zone} from './zones.js';
import {safeWater} from './traffic-water.js';

const rad=Math.PI/180;
const dot=(x,z,h)=>x*Math.sin(h)-z*Math.cos(h);
const right=(x,z,h)=>x*Math.cos(h)+z*Math.sin(h);
const previous=new WeakMap();
const aft=Math.sin(Math.PI/8);

function category(t){
  if(t.navStatus===7||t.fishingRun)return 'fishing';
  if(t.navStatus===8||t.underSail)return 'sailing';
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
  if(sim.zone?.crossing&&sim.zone.id&&t.zone?.id===sim.zone.id&&!t.zone.crossing&&!t.zone.wrong)return true;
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
  if(sim.fisheryRisk&&gearHazard(sim,h,speed))return false;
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

// This callback only exists while the optional fishing layer is active.
// It measures distance to net perimeters, anchored lines and towing areas
// without introducing simulated objects into AIS or the saved traffic list.
function gearHazard(sim,h,speed){
  const b=sim.own,margin=Math.max(24,b.spec.beam*.5+15);
  const look=Math.min(1150,Math.max(140,speed*90+b.spec.length));
  for(let m=0;m<=look;m+=margin*.85){
    const gap=sim.fisheryRisk({x:b.x+m*Math.sin(h),z:b.z-m*Math.cos(h)});
    if(gap<margin)return {m,gap,margin};
  }
}
function avoidGear(sim,state,rows){
  const base=state.speed,leg=state.course;
  const speed=Math.max(Math.abs(sim.own.speed),base*KNOT);
  if(!(speed>0))return;
  const hit=gearHazard(sim,leg*rad,speed);
  if(!hit)return;
  let turn=0;
  if(state.mode==='avoid'&&hit.m>speed*8){
    for(const a of [20,35,-20,-35]){
      if(openLeg(sim,rows,null,(leg+a)*rad,base)){turn=a;break;}
    }
  }
  const knots=turn?Math.max(0,base*.65):0;
  const reason=turn?[turn>0?'漁具推定範囲・右転減速':'漁具推定範囲・左転減速',
    turn>0?'Estimated gear · starboard and slow':'Estimated gear · port and slow']:
    ['漁具推定範囲・停止指令','Estimated gear · stop ordered'];
  return {target:'fishery',kind:'stationary',type:'fishing',through:false,range:hit.m,
    bearing:leg,relativeSpeed:speed/KNOT,cpa:hit.gap,tcpa:hit.m/speed,motion:'closing',
    margin:hit.margin,turn,leg,heading:(360+leg+turn)%360,knots,reason,
    emergency:hit.m<speed*8,role:'give-way',keep:false,reduction:base-knots,phase:turn?'turn':'stop'};
}

// A decision refers to the heading before the encounter. The course
// follower may ask for a return as soon as the ship is off its track.
// Never feed that new heading back into the avoidance angle.
function classify(sim,row,h,base){
  const {t,x,z,vx,vz,range}=row;
  const ahead=dot(x,z,h),along=dot(vx,vz,h),motion=Math.hypot(vx,vz);
  if(motion<.2)return 'stationary';
  if(through(sim,row,h))return 'route-crossing';
  if(along<-.95*motion&&ahead>.95*range)return 'head-on';
  // Use the aspect as seen from the vessel being passed. Relative bearing
  // can cross the aft-sector boundary during a pass without changing roles.
  if(along<base*KNOT&&x*vx+z*vz>aft*range*motion)return 'overtaking';
  if(ahead< -aft*range&&along>base*KNOT)return 'overtaken';
  return 'crossing';
}

function standOn(sim,row,kind,side){
  if(kind==='overtaken')return true;
  if(kind!=='crossing')return false;
  const own=sim.zone,other=row.t.zone;
  const {t,vx,vz,actual}=row;
  let lane=own?.id&&!own.crossing&&!own.wrong;
  if(lane&&own.id===other?.id)lane=other.crossing||Math.abs(other.along)<.26;
  else if(lane&&own.id==='uraga'&&!other?.id&&actual.seconds>0&&actual.seconds<=600){
    // Require a projected entry across the fairway, not merely an
    // outside contact or a course aimed at either end of the route.
    const pos={x:t.x+vx*actual.seconds,z:t.z+vz*actual.seconds,heading:Math.atan2(vx,-vz)};
    const at=zone(pos);
    lane=at.id===own.id&&Math.abs(at.along)<.26;
  }else lane=false;
  if(lane&&row.type!=='restricted'&&(row.type!=='fishing'||sim.own.spec.length>=200))return true;
  if(['restricted','fishing','sailing'].includes(row.type))return false;
  return side==='port';
}

// For a crossing, compare times at the intersection of the directed
// tracks, not just the magnitude of CPA. A large CPA ahead of the bow
// is not an acceptable alternative to passing astern.
function aftClear(row,h,knots,pad){
  const transverse=right(row.vx,row.vz,h);
  if(Math.abs(transverse)<.001)return false;
  const eta=-right(row.x,row.z,h)/transverse;
  const along=dot(row.vx,row.vz,h);
  return eta>=0&&dot(row.x,row.z,h)+(along-knots*KNOT)*eta>=pad;
}

function proposal(sim,state,row,rows,last,prior){
  const {t,x,z,vx,vz,actual,type,range,bearing,relativeSpeed}=row;
  const b=sim.own,base=Math.max(0,state.speed),course=state.course;
  const motion=Math.hypot(vx,vz),length=b.spec.length+t.spec.length;
  if(last&&(last.kind==='stationary')!==(motion<.2))last=null;
  const leg=last?.leg??course,h=leg*rad;
  const ahead=dot(x,z,h),side=right(x,z,h),along=dot(vx,vz,h),across=right(vx,vz,h);
  const kind=last?.kind??classify(sim,row,h,base);
  const sea=kind==='route-crossing';
  const origin=last?.side??(side>0?'starboard':'port');
  const aspect=(t.heading??h+Math.PI/2)-h;
  const width=b.spec.beam+t.spec.length*Math.abs(Math.sin(aspect))+t.spec.beam*Math.abs(Math.cos(aspect));
  const margin=sea?Math.max(500,.8*length+100):kind==='stationary'?width*.5+24:
    kind==='head-on'?Math.max(125,.49*length+55):Math.max(110,.60*length+45);
  const plan=trial(row,state.course*rad,base);
  const near=p=>p.seconds>0&&p.seconds<=600&&p.distance<margin;
  // While waiting outside the fairway, also sample intermediate speeds.
  // Clear at cruise and clear at the reduced speed need not mean clear
  // during the acceleration between them.
  const accelerating=sea&&state.danger?.through&&actual.seconds>0&&actual.seconds<480&&
    actual.distance<margin+250&&!aftClear(row,course*rad,base,margin)&&
    [.25,.5,.75].some(f=>near(trial(row,course*rad,base*f+(1-f)*state.danger.knots)));
  const risk=near(actual)||near(plan)||accelerating;
  if(!last&&!risk)return;
  const opening=actual.state==='opening';
  if(last&&kind==='head-on'&&!risk&&opening&&range>margin&&along>=0)return;
  const emergency=actual.seconds!=null&&actual.seconds<55&&actual.distance<.5*length+18;
  const hidden=Number.isFinite(sim.feed?.weather?.visibility)&&range>sim.feed.weather.visibility;
  const keep=last?.keep??(!hidden&&standOn(sim,row,kind,origin));
  const failed=keep&&near(actual)&&actual.seconds<Math.min(160,60+b.spec.length*.38)&&
    actual.distance<.52*length+30;
  const assist=keep&&(emergency||failed||last?.role==='assist');
  const role=keep?(assist?'assist':'stand-on'):'give-way';
  function order(turn,knots,ja,en,phase,extra={}){
    const limit=Math.min(base,Math.max(0,knots));
    return {target:String(t.id),kind,type,through:sea,range,bearing,relativeSpeed,
      cpa:actual.distance,tcpa:actual.seconds,motion:actual.state,margin,
      turn,leg,heading:(360+leg+turn)%360,knots:limit,reason:[ja,en],emergency,role,keep,
      side:origin,reduction:base-limit,phase,...extra};
  }
  if(state.mode==='berth')return risk?order(0,0,'入港中に他船接近・待機','Traffic on approach · hold','stop',{role:'give-way'}):null;
  if(kind==='stationary')return risk?order(0,0,'前方に停止船・停止指令','Stopped vessel ahead · stop ordered','stop'):null;

  if(role==='stand-on'){
    if(!risk)return;
    const same=prior?.target===String(t.id);
    const heading=same?prior.heading:(360+b.heading/rad)%360;
    // Prefer the established heading while the leg permits. A bend or
    // channel boundary takes precedence over holding across a shoal.
    const straight=Math.abs((course-heading+540)%360-180)<5&&openLeg(sim,rows,row,heading*rad,base);
    return order(0,base,'保持船・針路と速力を保持','Stand on · maintain course and speed','keep',
      {heading:straight?heading:course});
  }
  if(kind==='overtaken'){
    if(!risk&&!last?.turn)return;
    if(ahead>.6*length&&opening)return;
    // Do not brake directly in front of a faster contact from astern.
    const angle=last?.turn||(side>0?-20:20),aim=h+angle*rad;
    if((last?.turn||trial(row,aim,base).distance>actual.distance+10)&&openLeg(sim,rows,row,aim,base))
      return order(angle,base,'後方接近・協力動作','Close astern · assisting action','turn');
    return order(0,base,'後方接近・進路を監視','Close astern · monitor','keep');
  }
  if(kind==='overtaking'){
    if(!risk&&(!last||ahead<=0||Math.abs(side)>margin+40||plan.seconds>750))return;
    // Follow rather than pass. Unlike ordinary cruise control, allow
    // active braking when coasting will consume the available separation.
    const k=Math.max(0,along/KNOT-.5);
    const urgent=ahead<margin&&b.speed>along+.4;
    return order(0,urgent?0:k,'追越しを控え先行船に追従','Hold back behind slower vessel',urgent?'stop':'slow',{heading:course});
  }

  if(kind==='head-on'){
    if(ahead<-.55*length&&opening&&!near(plan))return;
    const settle=last?.phase==='parallel'||-side>=margin-Math.min(65,base*KNOT*7.5);
    const angle=settle?0:20,aim=h+angle*rad;
    if(!openLeg(sim,rows,row,aim,base))
      return order(0,0,'右転余地不足・停止指令','No clear starboard leg · stop ordered','stop');
    if(settle)return order(0,Math.min(last?.knots??base,base),'反航船が通過するまで保針','Hold until clear of opposing ship','parallel');
    const slow=last?.reduction>0||trial(row,aim,base).distance<margin;
    if(slow)return order(angle,Math.min(last?.knots??base,base*.55),'行き会い・右転と減速','Head-on · turn to starboard and slow','turn');
    return order(angle,base,'行き会い・右転','Head-on · turn to starboard','turn');
  }
  if(sea){
    // Do not hold a fixed heading across a bend on the approach.
    // Keep the chart's crossing leg and watch both streams before resuming.
    const eta=-right(x,z,course*rad)/right(vx,vz,course*rad);
    if(!risk&&(!last||!(eta>0&&eta<600)||aftClear(row,course*rad,base,margin)))return;
    if(!(eta>0)&&!near(actual))return;
    // A later arrival in a second stream must not trigger a cut across
    // its bow when the ferry is already waiting for a nearer ship.
    if(!accelerating&&!last&&!near(plan)&&actual.seconds>360&&plan.distance>margin*2)return;
    const limit=Math.min(4.5,last?.knots??base,base,Math.abs(along)>.20*motion?3.5:Infinity,
      state.danger?.through&&state.danger.knots>0?state.danger.knots:Infinity);
    if(eta>0&&!aftClear(row,course*rad,limit,.5*length+45)&&near(actual))
      return order(0,0,'航路船の通過待ち・停止指令','Wait for through traffic · stop ordered','stop',{heading:course});
    return type==='giant'?order(0,limit,'巨大船の船尾を通過','Pass astern of large through ship','slow',{heading:course}):
      order(0,limit,'横断前に航路船を避航','Give way to through traffic','slow',{heading:course});
  }

  // Clear only when range is opening with room to resume, or the
  // crossing ship has changed course/speed and both tracks are clear.
  const past=side*across>0||ahead<0;
  if(!risk&&opening&&range>margin&&past)return;
  if(!risk&&last&&range>margin+75&&trial(row,h,base).distance>margin+40&&
    (opening||Math.abs(across)<.15||last.phase==='keep'))return;
  if(!last&&ahead<0&&!emergency)return;
  const cause=assist?['保持船の協力動作','Stand-on intervention']:hidden?['視界制限','Restricted visibility']:
    {restricted:['操縦等に制約のある船','Restricted vessel'],fishing:['操業中の漁船','Fishing vessel'],
    sailing:['帆走中の船','Sailing vessel']}[type]??['右舷横切り船','Starboard crossing'];
  const slowing=(k)=>order(0,k,cause[0]+'・減速',cause[1]+' · slow down','slow');
  const stop=()=>order(0,0,cause[0]+'・停止指令',cause[1]+' · stop ordered','stop');
  if(emergency&&!last?.turn)return stop();
  if(last?.phase==='parallel'&&near(actual)&&actual.distance<.5*length+25)return stop();
  if(last?.phase==='parallel')return order(0,last.knots,'相手の船尾を確認中','Keep clear of stern','parallel');
  if(last?.turn){
    // Level out once a parallel leg will also leave the contact well clear.
    const parallel=trial(row,h,last.knots);
    if(parallel.distance>=margin+45&&(past||aftClear(row,h,last.knots,.5*length+40)))
      return order(0,last.knots,'相手の船尾を確認中','Keep clear of stern','parallel');
    const aim=h+last.turn*rad;
    if(!openLeg(sim,rows,row,aim,last.knots))return stop();
    const slow=emergency||trial(row,aim,last.knots).distance<margin&&near(actual);
    return order(last.turn,slow?Math.min(last.knots,emergency?0:base*.45):last.knots,
      cause[0]+(slow?'・右転と減速':'・右転'),cause[1]+(slow?' · turn and slow':' · turn to starboard'),'turn');
  }
  if(last?.phase==='stop')return stop();
  if(!last?.reduction&&origin==='starboard'&&!sim.zone?.id&&!sim.west?.channelRule){
    for(const factor of [1,.55]){
      for(const turn of [30,45]){
        const k=base*factor,aim=h+turn*rad;
        if(trial(row,aim,k).distance>=margin&&aftClear(row,aim,k,.5*length+40)&&openLeg(sim,rows,row,aim,k))
          return order(turn,k,cause[0]+(factor===1?'・右転':'・右転と減速'),cause[1]+(factor===1?' · turn to starboard':' · turn and slow'),'turn');
      }
    }
  }
  if(past&&last?.phase==='slow')return slowing(last.knots);
  for(const fraction of [.65,.4,.2]){
    const k=Math.min(base*fraction,last?.knots??base);
    if(trial(row,h,k).distance>=margin+30&&aftClear(row,h,k,.5*length+40))return slowing(k);
  }
  return stop();
}

export function assessTraffic(sim,state){
  const prior=state.standOn;
  state.standOn=null;
  if(!['avoid','berth'].includes(state.mode)||!Number.isFinite(state.speed)||!Number.isFinite(state.course)){
    previous.delete(state);return null;
  }
  const own=groundVector(sim)??groundVector(sim.own);
  if(!own){previous.delete(state);return null;}
  const rows=[];
  for(const t of sim.traffic??[]){
    const row=readContact(sim,t,own);
    if(row)rows.push(row);
  }
  const last=previous.get(state);
  const held=last?.sim===sim&&sim.time>=last.time&&sim.time-last.time<=3?last.contacts:null;
  const contacts=new Map();
  let result=null,ship;
  for(const row of rows){
    const p=proposal(sim,state,row,rows,held?.get(row.t),prior);
    if(!p)continue;
    if(p.role==='stand-on'){
      if(!state.standOn||p.tcpa<state.standOn.tcpa)state.standOn=p;
      continue;
    }
    if(p.through)contacts.set(row.t,p);
    if(!result||Number(p.emergency)>Number(result.emergency)||
      p.emergency===result.emergency&&(p.knots<result.knots||p.knots===result.knots&&(p.tcpa??Infinity)<(result.tcpa??Infinity))){
      result=p;ship=row.t;
    }
  }
  // Latch only orders actually issued. A discarded candidate may need
  // a fresh assessment after another, more urgent contact clears.
  if(result){
    contacts.set(ship,result);
    state.standOn=null;
  }else if(sim.fisheryRisk){
    result=avoidGear(sim,state,rows)??null;
    if(result)state.standOn=null;
  }
  previous.set(state,{sim,time:sim.time,contacts});
  return result;
}
