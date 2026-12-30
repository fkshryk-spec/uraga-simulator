import {inBayLane} from './bay-rules.js';
import {zone} from './zones.js';
import {KNOT} from './units.js';
import {seaConditions} from './weather.js';
// Illustrative complements only, never used to infer equipment on a real ship.
export const types={
  launch:['内火艇','Launch',7.9,3,10,3,20],work:['作業艇','Work boat',11,3.4,12,4,25],
  rib:['複合型作業艇','RIB',6.3,2.5,20,1.65,12],sport:['高速複合艇','High-speed RIB',6.3,2.5,28,1.4,11],
  fast:['大型複合艇','Large RIB',7.5,2.8,35,1.18,10],rescue:['救助艇','Rescue boat',5.8,2.2,8,2,15],
  rapid:['高速救助艇','Fast rescue boat',6.5,2.55,22,1.48,12],shuttle:['通船','Tender',10,3.6,11,3.6,23]
};
export function tenders(p){
  const id=p.appearance??p.model;
  if(p.coastal499||p.steam||['kurofune','liner1912','jetfoil','usCarrier','usCruiser'].includes(id))return [];
  if(id==='escort248'||id==='icebreaker')return []; // outfit unconfirmed
  if(id==='escort161'||id==='asev')return ['work','work','rib'];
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
export function tenderBlock(s){
  const b=s.own;
  if(s.rescue||s.departure||s.ended||s.atPark||s.bunker||!tenders(b.spec).length)return ['搭載艇の対象外・装備未確認','Unavailable or outfit unverified'];
  if(!s.mooring&&!s.anchor&&!s.driftOff&&Math.hypot(s.current?.vx||0,s.current?.vz||0)>.00001)return ['潮流で移動中です','Drifting with current'];
  if(s.anchor&&Math.hypot(s.anchor.vx||0,s.anchor.vz||0)>.00001)return ['錨泊中の船体が動いています','Still moving at anchor'];
  if(Math.abs(b.speed)>1e-6||Math.abs(b.yawRate)>1e-6||Math.abs(b.harbourSway||0)>1e-5||!s.mooring&&Math.abs(b.windSway||0)>1e-5||
    b.pivot||b.throttle||b.docking?.powered||s.ocean?.pilot)return ['母船を完全停止し機関を中立に','Stop the vessel and select neutral'];
  if(!s.west&&(inBayLane(b)||zone(b).id))return ['航路内では降ろせません','Unavailable in traffic lanes'];
  if(!s.mooring&&!(sheltered(b)&&!s.west)&&!(s.anchor&&s.berthFace&&s.berthFace.gap<90))return ['洋上・航路内は不可。穏やかな港で係留してください','Not offshore or in traffic lanes. Moor in a sheltered port'];
  if(weatherLimit(s))return ['風・波が強いか海況未確認です','Strong wind, rough sea or conditions unknown'];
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
const waterTime=q=>3.45+(q.key==='rapid'?(q.base.y+1.07)/.9+.2:2.6);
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
  const tipY=q.base.y+1+4.8*Math.cos(angle)-2.12*Math.sin(angle);
  const single=q.key==='rapid',water=waterTime(q),h=q.base.y+.73+.34*f(.6,1.15);
  const y=single?Math.max(0,h-payout(t-3.45,q.base.y+1.07)):h*(1-f(3.45,water));
  const detach=f(water+.8,water+2.05),away=f(water+2.6,cycle(q));
  const eye=single?1.97:1.10,hookY=y+eye+detach*(tipY-eye-.98);
  return {angle,tipY,tipX:reach(angle),y,hookY,detach,away,painter:1-f(water+2.05,water+2.6),
    single,lash:1-f(.35,.6)};
}
export function davitLabel(q){
  const t=q.stroke;
  if(q.phase==='ride')return null;
  if(q.phase==='back')return ['航跡を戻る','Retracing track'];
  const elapsed=t-waterTime(q),single=q.key==='rapid';
  if(q.phase==='lift')return elapsed>2.6?['引き寄せ','Coming alongside']:elapsed>2.05?['ペインターを取る','Securing painter']:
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
export function launchBoat(s,key){
  if(tenderBlock(s)||!tenders(s.own.spec).includes(key)||s.tender)return false;
  const b=s.own,[,,length,beam,max,lag,radius]=types[key];
  for(const dir of [1,-1]){
    if(s.mooring?.side===dir)continue;
    const side=b.spec.beam*.5*dir,aft=b.spec.length*.13;
    const c=Math.cos(b.heading),n=Math.sin(b.heading);
    const sx=b.x+side*c-aft*n,sz=b.z+side*n+aft*c,r=dir*(reach(swing)+2.4);
    const q={key,spec:{length,beam},max,lag,radius,dir,heading:b.heading,stroke:0,
      base:{sx,sz,x:sx+r*c,z:sz+r*n,h:b.heading,y:Math.min(5,Math.max(2.9,b.spec.beam*.17))},path:[],phase:'lower',t:0,
      y:0,speed:0,throttle:0,helm:0,turn:0,clock:0,dist:0};
    let clear=true;
    for(let d=reach(swing)-beam/2;d<=Math.abs(r)+beam/2;d+=.5){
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
  if(q?.phase==='ride'){q.phase='back';q.t=0;q.speed=q.throttle=q.helm=0;}
}
export function tenderStep(s,dt){
  const q=s.tender;if(!q)return;
  const b=s.own;
  q.t+=dt;q.clock+=dt;
  if(q.phase==='lower'||q.phase==='lift'){
    const duration=cycle(q);
    q.stroke=Math.min(duration,Math.max(0,q.stroke+(q.phase==='lift'?-dt:dt)));
    place(q);
    if(q.stroke===0&&q.phase==='lift')delete s.tender;
    else if(q.stroke===duration&&q.phase==='lower'){q.phase='ride';q.t=0;}
    return;
  }
  if(q.phase==='back'){
    // Return over the outbound track. Do not tow the boat through the quay.
    let budget=dt*Math.max(5,Math.min(100,q.path.length*.12));
    while(budget>0){
      const target=q.path.at(-1)??q.base,d=Math.hypot(q.x-target.x,q.z-target.z);
      const f=d?Math.min(1,budget/d):1;
      q.x+=(target.x-q.x)*f;q.z+=(target.z-q.z)*f;
      q.heading+=Math.atan2(Math.sin(target.h-q.heading),Math.cos(target.h-q.heading))*f;
      budget-=d;
      if(f===1){if(!q.path.length){q.phase='lift';q.t=0;break;}q.path.pop();}
    }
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
