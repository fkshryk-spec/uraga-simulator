import {tick} from './simulation.js';
import {inBisanLane} from './bisan-geometry.js';
import {inBayLane} from './bay-rules.js';
import {zone} from './zones.js';
import {KNOT} from './units.js';
import {seaConditions} from './weather.js';
// Illustrative complements only, never used to infer equipment on a real ship.
export const types={
  launch:['内火艇','Launch',7.9,2.2,10,3,20],work:['作業艇','Work boat',11,3.2,12,4,25],
  rib:['複合型作業艇','RIB',6.3,2.5,20,1.65,12],sport:['高速複合艇','High-speed RIB',6.3,2.5,28,1.4,11],
  fast:['大型複合艇','Large RIB',7.5,2.8,35,1.18,10],rescue:['救助艇','Rescue boat',5.8,2.2,8,2,15],
  rapid:['高速救助艇','Fast rescue boat',6.5,2.55,22,1.48,12],shuttle:['通船','Tender',10,3.6,11,3.6,23]
};
// Scenario seating estimates. Not certified capacities of the parent ship's boats.
export const seats={launch:8,work:10,rib:8,sport:8,fast:10,rescue:6,rapid:6,shuttle:12};
export function tenders(p){
  const id=p.appearance??p.model;
  if(p.coastal499||p.steam||['kurofune','historic263','liner1912','jetfoil','usCarrier','lha257','carrier337','usCruiser'].includes(id))return [];
  if(id==='escort197'||id==='escort248'||id==='icebreaker')return []; // outfit unconfirmed
  if(id==='escort161'||id==='escort190')return ['work','work','rib'];
  if(id==='escort133')return ['work','fast'];
  if(id==='escort150')return ['launch','launch'];
  if(id==='escort')return ['launch','launch','rib'];
  if(id==='cruise230')return ['shuttle','shuttle','rescue','rescue'];
  if(/^(ferry|cargoFerry|roro)/.test(id))return ['rapid','rescue'];
  return ['container','tanker','passenger'].includes(p.model)&&p.length>80?['rescue']:[];
}
const sheltered=b=>b.x>=-10100&&b.x<=-7170&&b.z>=-5440&&b.z<=-3580;
export function weatherLimit(s){
  const w=s.feed?.weather;
  return !Number.isFinite(w?.wind)||Math.max(w.wind,s.anchor?.wind||0)>7||seaConditions(w).wave>.5;
}
// At zero engine and zero headway allow an explicit station hold to
// cancel a small residual wind drift. Recheck all gates before lowering.
export function canHold(s){
  const b=s.own;
  return !s.mooring&&!s.west&&!s.anchor&&!s.current?.vx&&!s.current?.vz&&sheltered(b)&&
    (Math.abs(b.windSway||0)>1e-5||Math.abs(b.yawRate||0)>1e-6)&&Math.abs(b.windSway||0)<.03&&
    b.speed===0&&Math.abs(b.yawRate||0)<.00002&&Math.abs(b.harbourSway||0)<=1e-5&&
    !b.throttle&&!b.pivot&&!b.docking?.powered&&!weatherLimit(s)&&!!tenders(b.spec).length;
}
// Only an explicit launch while coasting advances the parent simulation.
export function coasting(s){
  return !s.mooring&&!s.anchor&&s.own.speed>=.05*KNOT;
}
export function tenderBlock(s,underway=false){
  const b=s.own,a=s.anchor,run=underway&&coasting(s);
  if(s.rescue||s.departure||s.ended||s.atPark||s.bunker||!tenders(b.spec).length)return ['搭載艇の対象外・装備未確認','Unavailable or outfit unverified'];
  if(weatherLimit(s))return ['風・波が強いか海況未確認です','Strong wind, rough sea or conditions unknown'];
  if(s.west?.tide?.inRoute||inBisanLane(b)||!s.west&&(inBayLane(b)||zone(b).id))return ['航路内では降ろせません','Unavailable in traffic lanes'];
  if(!s.mooring&&!a&&!run&&!(sheltered(b)&&!s.west))return ['港で係留・錨泊するか、低速で惰走してください','Moor, anchor or coast slowly'];
  if(a&&(a.phase!=='ride'||a.drag||Math.hypot(a.vx||0,a.vz||0)>.3*KNOT||Math.abs(b.yawRate)>.001))
    return ['錨泊が安定するまで待ってください','Wait until settled at anchor'];
  if(!s.mooring&&!a&&!s.driftOff&&Math.hypot(s.current?.vx||0,s.current?.vz||0)>.00001)return ['潮流で移動中です','Drifting with current'];
  const moving=run?b.speed>2*KNOT||Math.abs(b.yawRate)>.001||Math.abs(b.harbourSway||0)>.03||Math.abs(b.windSway||0)>.1||Math.abs(b.rudder||0)>.01:
    !a&&(Math.abs(b.speed)>1e-6||Math.abs(b.yawRate)>1e-6||Math.abs(b.harbourSway||0)>1e-5||!s.mooring&&Math.abs(b.windSway||0)>1e-5);
  if(moving||b.pivot||b.throttle||b.docking?.powered||s.ocean?.pilot||s.automatic||b.steady||s.tugs?.boats?.length)
    return ['手動・機関中立で停止または2 kt以下の直進に','Manual, neutral · stopped or straight ahead up to 2 kt'];
  return null;
}
function dry(s,b){
  const c=s.coast;
  return c&&(c.inland?.(b.x,b.z)||c.ground?.(b)||c.outside?.(b));
}
function near(b,q){
  const u=q.x-b.x,w=q.z-b.z,c=Math.cos(b.heading),s=Math.sin(b.heading);
  return Math.abs(u*c+w*s)<b.spec.beam/2+q.spec.beam*.54&&Math.abs(u*s-w*c)<(b.spec.length+q.spec.length)/2;
}
// One virtual stroke in seconds for the outward and return sequence.
// The fast craft uses a single lifting arch. Keep the other six craft
// on the illustrated pair of lifting eyes. See HARBOR-CONTROLS.md.
const swing=.64;
const payOutSlow=q=>q.key==='rapid'||q.key==='work';
const waterTime=q=>3.45+(payOutSlow(q)?(q.base.y+1.07)/.9+.2:2.6);
const cycle=q=>waterTime(q)+4.45;
// Ramp up/down over 0.2 s. Peak winch speed 0.9 m/s.
function payout(t,distance){
  const duration=distance/.9+.2;
  if(t<=0)return 0;
  if(t>=duration)return distance;
  if(t<.2)return 2.25*t*t;
  if(duration-t<.2)return distance-2.25*(duration-t)**2;
  return .9*(t-.1);
}
const smooth=u=>{const v=Math.min(1,Math.max(0,u));return v*v*(3-2*v);};
function reach(a){return .77+2.12*Math.cos(a)+4.8*Math.sin(a);}
export function davitPose(q){
  const t=q.stroke, f=(start,end)=>smooth((t-start)/(end-start));
  const angle=swing*f(1.15,3.45);
  // The work boat uses a pedestal crane and a spreader above the wheelhouse.
  const pedestal=q.key==='work'?3.2:0,spread=pedestal?2.55:0;
  const tipY=q.base.y+1+pedestal+4.8*Math.cos(angle)-2.12*Math.sin(angle);
  const single=q.key==='rapid',water=waterTime(q),h=q.base.y+.73+.34*f(.6,1.15);
  const y=payOutSlow(q)?Math.max(0,h-payout(t-3.45,q.base.y+1.07)):h*(1-f(3.45,water));
  const detach=f(water+.8,water+2.05),away=f(water+2.6,cycle(q));
  const eye=single?1.97:1.10,hookY=y+eye+detach*(tipY-eye-spread-.98);
  return {angle,tipY,pedestal,spread,tipX:reach(angle),y,hookY,detach,away,painter:1-f(water+2.05,water+2.6),
    single,lash:1-f(.35,.6)};
}
export function davitLabel(q){
  const t=q.stroke;
  if(q.phase==='ride')return null;
  if(q.phase==='back')return q.path.length?['航跡を戻る','Retracing track']:['帰還','Returning'];
  const elapsed=t-waterTime(q),single=q.key==='rapid';
  if(q.phase==='lift')return elapsed>2.6?['横付け・引き寄せ','Coming alongside']:elapsed>2.05?['ペインターを取る','Securing painter']:
    elapsed>0?['フック取付',single?'Connecting hook':'Connecting hooks']:t>3.45?['揚収中','Hoisting']:t>1.15?['振り込み','Swinging in']:['格納','Stowing'];
  if(single&&t>=.35&&t<1.15)return ['固縛解除・吊り上げ','Unlashing and lifting'];
  return t<1.15?['格納位置','Stowed']:t<3.45?['振り出し','Swinging out']:q.y>0?['降下中','Lowering']:
    elapsed<.8?['着水','Waterborne']:elapsed<2.05?['フック外し',single?'Releasing hook':'Releasing hooks']:elapsed<2.6?['ペインターを放す','Releasing painter']:['離脱','Moving clear'];
}
function place(q){
  const p=davitPose(q),r=q.dir*(p.tipX+2.4*p.away),b=q.base;
  q.x=b.sx+r*Math.cos(b.h);q.z=b.sz+r*Math.sin(b.h);
  q.y=p.y;
}
function station(b,dir){
  const side=b.spec.beam*.5*dir,aft=b.spec.length*.13;
  const c=Math.cos(b.heading),n=Math.sin(b.heading);
  const sx=b.x+side*c-aft*n,sz=b.z+side*n+aft*c,r=dir*(reach(swing)+2.4);
  return {sx,sz,x:sx+r*c,z:sz+r*n,h:b.heading,y:Math.min(5,Math.max(2.9,b.spec.beam*.17))};
}
export function launchBoat(s,key,underway=false){
  if(tenderBlock(s,underway)||!tenders(s.own.spec).includes(key)||s.tender)return false;
  const b=s.own,[,,length,beam,max,lag,radius]=types[key];
  for(const dir of [1,-1]){
    if(s.mooring?.side===dir)continue;
    const base=station(b,dir),{sx,sz}=base,c=Math.cos(base.h),n=Math.sin(base.h);
    const q={key,spec:{length,beam},max,lag,radius,dir,heading:b.heading,stroke:0,
      base,underway:underway&&coasting(s),path:[],parentTrack:[],phase:'lower',t:0,
      y:0,speed:0,throttle:0,helm:0,turn:0,clock:0,dist:0};
    let clear=true;
    for(let d=reach(swing)-beam/2;d<=reach(swing)+2.4+beam/2;d+=.5){
      for(const dz of [-length/2,0,length/2]){
        if(dry(s,{x:sx+dir*d*c-dz*n,z:sz+dir*d*n+dz*c,spec:q.spec,heading:b.heading}))clear=false;
      }
    }
    if(clear){place(q);s.tender=q;return true;}
  }
  return false;
}
export function recall(s){
  const q=s.tender;
  if(q?.phase==='ride'){
    q.phase='back';q.t=0;q.speed=q.turn=q.throttle=q.helm=0;
    // At the pickup station already? Do not repeat a complete excursion.
    if(Math.hypot(q.x-q.base.x,q.z-q.base.z)<1.2){q.path=[];q.parentTrack=[];}
  }
}
export function tenderStep(s,dt){
  const q=s.tender;if(!q)return;
  const b=s.own;
  if(q.underway){
    // Keep the ordinary 60 Hz coast, weather and traffic checks during the sortie.
    for(let rem=dt;rem>1e-9;rem-=1/60)tick(s,Math.min(rem,1/60),q);
    if(s.ended){delete s.tender;return;}
    q.base=station(b,q.dir);
    if(q.phase==='lower'||q.phase==='lift')q.heading=b.heading;
    else{
      const last=q.parentTrack.at(-1);
      if(!last||Math.hypot(q.base.x-last.x,q.base.z-last.z)>.75)q.parentTrack.push(q.base);
    }
  }
  q.t+=dt;q.clock+=dt;
  if(q.phase==='lower'||q.phase==='lift'){
    const duration=cycle(q);
    q.stroke=Math.min(duration,Math.max(0,q.stroke+(q.phase==='lift'?-dt:dt)));
    place(q);
    if(q.stroke===0&&q.phase==='lift')delete s.tender;
    else if(q.stroke===duration&&q.phase==='lower'){
      q.phase='ride';q.t=0;q.dist=Math.hypot(q.x-b.x,q.z-b.z);
      if(q.underway)q.parentTrack.push(q.base);
    }
    return;
  }
  if(q.phase==='back'){
    // Return over the outbound track. Do not tow the boat through the quay.
    const remaining=Math.hypot(q.x-q.base.x,q.z-q.base.z);
    const parent=q.underway?Math.max(0,b.speed):0;
    let budget=dt*Math.min(6*KNOT,parent+.55+remaining*.35);
    const startX=q.x,startZ=q.z;
    while(budget>0){
      const target=q.path.at(-1)??q.parentTrack[0]??q.base;
      const d=Math.hypot(q.x-target.x,q.z-target.z),f=d?Math.min(1,budget/d):1;
      const x=q.x+(target.x-q.x)*f,z=q.z+(target.z-q.z)*f;
      const heading=q.heading+Math.atan2(Math.sin(target.h-q.heading),Math.cos(target.h-q.heading))*f;
      const probe={x,z,heading,spec:q.spec};
      if(dry(s,probe)||near(b,probe)){
        q.warning=['復路に障害・舷側へ操艇してください','Return obstructed · steer to the pickup point'];
        q.phase='ride';q.speed=0;return;
      }
      q.x=x;q.z=z;q.heading=heading;budget-=d;
      if(f===1){
        if(q.path.length)q.path.pop();
        else if(q.parentTrack.length)q.parentTrack.shift();
        else{q.phase='lift';q.t=0;break;}
      }
    }
    q.speed=q.phase==='back'&&dt?Math.hypot(q.x-startX,q.z-startZ)/dt:0;
    q.dist=Math.hypot(q.x-b.x,q.z-b.z);
    return;
  }
  const waves=seaConditions(s.feed?.weather).wave;
  const target=KNOT*q.throttle*(q.throttle<0?3:Math.min(q.max,9))*(1-Math.min(.32,waves*.26/q.lag));
  q.speed+=(target-q.speed)*(-Math.expm1(-dt/(q.throttle?q.lag:q.lag*1.4)));
  q.turn+=(q.helm*q.speed*(q.speed<0?.55:1)/q.radius-q.turn)*(-Math.expm1(-dt/.58));
  const h=q.heading+dt*q.turn,old={x:q.x,z:q.z,h:q.heading};
  q.heading=h;q.x+=Math.sin(h)*dt*q.speed;q.z-=Math.cos(h)*dt*q.speed;
  const pier=!s.west&&Math.abs((q.x+9062.2)*.921+(q.z+4276.35)*.39)<5.6&&Math.abs((q.x+9062.2)*.39-(q.z+4276.35)*.921)<14;
  const hit=near(b,q);
  if(hit||pier||dry(s,q)||Math.hypot(q.x-b.x,q.z-b.z)>1800){
    q.x=old.x;q.z=old.z;q.heading=old.h;q.speed=0;q.turn=0;
    q.warning=hit?['母船に接近','Close to parent vessel']:['岸壁・移動限界','Alongside or range limit'];
  }else{
    const last=q.path.at(-1)??q.base;
    if(Math.hypot(q.x-last.x,q.z-last.z)>.6)q.path.push({x:q.x,z:q.z,h});
    if(Math.abs(q.speed)>.15)q.warning=null;
  }
  q.dist=Math.hypot(q.x-b.x,q.z-b.z);
}
