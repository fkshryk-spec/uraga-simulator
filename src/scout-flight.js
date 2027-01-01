// Non-combat visual simulation only. In particular the stall, launch, weather,
// recovery and timing rules are fictional. All distances in ship coordinates.
import {KNOT} from './units.js';
const g=9.80665,D=Math.PI/180,turn=2*Math.PI;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const approach=(v,goal,step)=>v+clamp(goal-v,-step,step);
const wrap=a=>((a%turn)+turn)%turn;
const signed=a=>wrap(a+Math.PI)-Math.PI;
// Public type tables https://www.combinedfleet.com/ijna/ (c6n,d4y,e13a,f1m,e15k,e16a).
// D4Y1 is a proxy for the reconnaissance derivative. F1M2 cruise is approximate.
// Climb is altitude gain / tabulated time. Stall is a game estimate with CLmax=2.
export const scouts=[
  ['彩雲','C6N1',11,12.50,329,210,6000/489,4500,25.5],
  ['二式艦上偵察機','D4Y1-C',10.22,11.50,298,230,3000/314,3650,23.6],
  ['零式水上偵察機','E13A1a',11.30,14.50,203,120,3000/365,3640,36],
  ['零式観測機','F1M2',9.50,11,200,155,5000/576,2550,29.5],
  ['紫雲','E15K1',11.59,14,253,160,10,4100,30],
  ['瑞雲','E16A1',10.83,12.81,237,180,3000/280,3900,28],
  // E-2 family proxy: https://www.midway.org/visit/aircraft-gallery/e-2-hawkeye
  // Area and climb for the game only.
  ['早期警戒機','E-2D',17.60,24.56,350,256,12,19536,65]
].map(([name,en,length,span,max,cruise,climb,mass,area],i)=>({
  name,en,length,span,max,cruise,climb,float:i>=2&&i<=5,stall:Math.sqrt(mass*g/(1.225*area))/KNOT
}));

const labels={
  park:['格納','Stowed'],ready:['発進待機','Ready'],launch:['甲板滑走','Deck run'],
  flight:['飛行','In flight'],return:['帰投','Returning'],approach:['着艦進入','Final approach'],
  brake:['制動索・停止','Arrested landing'],water:['着水・滑走','Splashdown'],
  taxi:['舷側へ移動','Taxi to ship'],alongside:['フック待ち','Awaiting hook'],hoist:['揚収・収容','Hoisting'],
  area:['発着不可海域','Outside flight area'],wind:['艦首を風上へ','Turn into wind'],
  strong:['甲板風が強すぎます（40 kt超）','Deck wind exceeds 40 kt'],
  speed:['甲板風不足（目安25 kt）','Deck wind below 25 kt'],wave:['波高超過','Sea too rough'],
  stall:['失速注意','Stall'],goAround:['進入やり直し','Go around'],hook:['舷側でフックを掛ける','Hook alongside']
};
const prep=[['格納庫から搬出','Roll out'],['甲板移動','Tow'],['点検','Checks'],['風向確認','Wind check']];
const rail=[['軌条で移送','Rail transfer'],['射出準備','Catapult ready'],['出力確認','Run up'],['旗の合図','Flag signal']];
export function scoutStatus(s,en=false){
  const water=scouts[s.index].float;
  const label=s.phase==='prepare'?(water?rail:prep)[s.stage]:
    (water||s.index===6)&&s.phase==='launch'?['射出','Catapult']:
    water&&s.phase==='approach'?['着水進入','Water approach']:labels[s.phase];
  return label[en?1:0];
}
export function scoutWarning(s,en=false){return labels[s.warning]?.[en?1:0]??'';}
export function parkedScout(index=0){
  return {index:scouts[index]?index:0,phase:'park',x:0,y:0,z:0,yaw:0,bank:0,kt:0,vs:0,seconds:0,
    remaining:0,warning:'',stage:0,slip:0,radius:0,track:null,heading:null};
}
function enter(s,phase){
  s.phase=phase;s.seconds=0;s.remaining=phase==='prepare'?120:0;
  s.warning='';s.track=null;
}
export function scoutBlock(c,water){
  if(!c.allowed)return 'area';
  if(water&&!(c.wave>=0&&c.wave<=1.5))return 'wave';
  if(c.windKt>40)return 'strong';
  if(!Number.isFinite(c.windKt)||c.windKt<0||c.windKt>=1&&!(Math.abs(signed(c.bearing*D))<=30*D+1e-9))return 'wind';
  return !water&&c.windKt<25?'speed':'';
}
function move(s,distance){
  s.x+=distance*Math.sin(s.yaw);
  s.z-=distance*Math.cos(s.yaw);
}
// Two tangent turns joined by a straight leg, ending aligned with the mother ship.
// Both possible turn directions are compared. Rate is integrated in simulated time.
function track(s,x,z,r){
  const paths=[1,-1].map(k=>{
    const dx=x+k*r-s.x-k*r*Math.cos(s.yaw),dz=z-s.z-k*r*Math.sin(s.yaw);
    const heading=Math.atan2(dx,-dz),line=Math.hypot(dx,dz);
    const first=r*wrap(k*(heading-s.yaw)),last=r*wrap(-k*heading);
    return {k,r,first,line,last,total:first+line+last};
  });
  return paths[0].total<paths[1].total?paths[0]:paths[1];
}
function follow(s,d){
  const p=s.track;
  for(const leg of ['first','line','last']){
    if(d<=0||p[leg]<=0)continue;
    const ds=Math.min(d,p[leg]),da=leg==='line'?0:p.k*ds/p.r;
    s.yaw+=da/2;move(s,da?2*p.r*Math.sin(Math.abs(da)/2):ds);s.yaw+=da/2;
    p[leg]-=ds;p.total-=ds;d-=ds;
    s.radius=da?p.r:0;
  }
  s.yaw=signed(s.yaw);
}
function fly(s,c,f,dt){
  const bank=clamp(c.manual?c.bank||0:0,-65,65)*D;
  s.bank=approach(s.bank,bank,dt*24*D);
  s.slip=approach(s.slip,(bank-s.bank)*.2,dt*8*D);
  s.kt=approach(s.kt,clamp(c.manual?c.throttle??f.cruise:f.cruise,0,f.max),dt*6);
  const stalled=s.kt<f.stall/Math.sqrt(Math.cos(s.bank));
  const target=c.manual?c.climb||0:(240-s.y)/6;
  s.vs=approach(s.vs,stalled?-f.climb:clamp(target,-1.5*f.climb,f.climb),dt*4);
  s.y=Math.max(1,s.y+dt*s.vs);
  if(s.y===1&&s.vs<0)s.vs=0;
  const v=Math.sqrt(Math.max(0,(s.kt*KNOT)**2-s.vs**2));
  const omega=stalled||v<1?0:g*Math.tan(s.bank)/v;
  s.radius=omega?Math.abs(v/omega):0;
  s.yaw=signed(s.yaw+omega*dt);
  const from=(c.bearing||0)*D,w=(c.windKt||0)*KNOT;
  s.x+=dt*(v*Math.sin(s.yaw+s.slip)-w*Math.sin(from));
  s.z+=dt*(-v*Math.cos(s.yaw+s.slip)+w*Math.cos(from));
  s.warning=stalled?'stall':!c.allowed?'area':'';
}
function advance(s,dt,c,f){
  const {deck,length:L,width=30}=c,water=f.float;
  const x=-width*.5-8.8,z=L*.28,run=water?1.4:s.index===6?2.8:7;
  const landX=water?x-38:0,landZ=water?z+245:z,surface=water?0:deck;
  const finalKt=f.stall*1.32;
  const held=scoutBlock(c,water);
  s.seconds+=dt;
  const t=s.seconds;
  if(s.phase==='prepare'){
    s.remaining=Math.max(0,120-t);
    s.stage=Math.min(3,Math.floor(t/30));
    s.z=(water?.28:s.index===6?-.08:.35)*L*Math.min(1,t/60);
    s.x=water?(c.railX??-width*.20)*Math.min(1,t/60):0;
    s.yaw=water?-Math.PI*.5*Math.min(1,t/60):0;
    if(!c.allowed){Object.assign(s,parkedScout(s.index),{y:deck,warning:'area'});return;}
    if(t>=120-1e-8){enter(s,'ready');s.warning=held;}
  }else if(s.phase==='launch'){
    if(held){enter(s,'ready');s.warning=held;s.kt=0;s.x=water?(c.railX??-width*.20):0;s.z=(water?.28:s.index===6?-.08:.35)*L;return;}
    const u=Math.min(t/run,1);
    s.kt=finalKt*u;
    if(water)s.x=(c.railX??-width*.20)-finalKt*KNOT*run*.5*u*u;
    else s.z=L*(s.index===6?-.08-.31*u*u:.35-.74*u*u);
    if(u>=1-1e-8){enter(s,'flight');s.vs=f.climb*.7;}
  }else if(s.phase==='flight')fly(s,c,f,dt);
  else if(s.phase==='return'){
    s.kt=approach(s.kt,finalKt*1.32,dt*6);
    s.slip=0;
    const speed=Math.max(12,s.kt*KNOT-(c.windKt||0)*KNOT*.3);
    follow(s,speed*dt);
    s.bank=approach(s.bank,s.radius?s.track.k*Math.atan(speed*speed/(g*s.radius)):0,dt*.45);
    s.vs=clamp((surface+65-s.y)/Math.max(dt,s.track.total/speed),-f.climb*1.5,f.climb);
    s.y+=dt*s.vs;
    s.warning=held;
    if(s.track.total<1e-6){
      s.yaw=s.bank=s.radius=0;
      if(held){enter(s,'flight');s.warning=held;}
      else enter(s,'approach');
    }
  }else if(s.phase==='approach'){
    if(held){enter(s,'flight');s.warning=held;return;}
    s.kt=approach(s.kt,finalKt,dt*4);
    const speed=Math.max(10,(s.kt-c.windKt*Math.cos(c.bearing*D))*KNOT);
    const remain=Math.max(0,s.z-landZ);
    s.vs=(surface-s.y)*speed/Math.max(.01,remain);
    s.z-=Math.min(remain,speed*dt);
    s.y+=s.vs*Math.min(dt,remain/speed);
    if(s.z<=landZ+1e-6){
      enter(s,water?'water':'brake');
      s.y=surface;s.x=landX;s.z=landZ;s.kt=finalKt;s.vs=0;
    }
  }else if(s.phase==='brake'){
    const u=Math.min(1,t/4);
    s.kt=finalKt*(1-u);
    s.z=z-.44*L*u*(2-u);
    if(u===1)Object.assign(s,parkedScout(s.index),{y:deck});
  }else if(s.phase==='water'){
    const u=Math.min(1,t/10);
    s.kt=finalKt*(1-u)+6*u;
    s.z=landZ-KNOT*10*(finalKt*u+(6-finalKt)*u*u/2);
    if(u===1)enter(s,'taxi');
  }else if(s.phase==='taxi'){
    const distance=Math.hypot(x-s.x,z-s.z);
    const angle=signed(Math.atan2(x-s.x,s.z-z)-s.yaw);
    const steer=c.manual?clamp((c.bank||0)/35,-1,1):clamp(angle*3,-1,1);
    const target=c.manual?8*clamp((c.throttle||0)/f.max,0,1):
      Math.min(6,distance*.65)*Math.max(0,Math.cos(angle));
    s.yaw=signed(s.yaw+steer*dt*.45);
    s.kt=approach(s.kt,target,dt*2);
    move(s,s.kt*KNOT*dt);
    s.x=Math.min(x,s.x);
    if(distance<=3&&s.kt<=3){
      enter(s,'alongside');s.x=x;s.z=z;s.yaw=0;s.kt=0;s.warning='hook';
    }
  }else if(s.phase==='hoist'){
    s.y=Math.min(deck+2,(deck+2)*t/10)-2*clamp((t-17)/3,0,1);
    s.x=x*(1-clamp((t-10)/7,0,1));
    if(t>=20)Object.assign(s,parkedScout(s.index),{y:deck});
  }
}

export function stepScout(s,dt,c,command=''){
  const f=scouts[s.index],held=scoutBlock(c,f.float);
  if(c.danger?.(s,c,f,held))return s;
  if(command==='reset')Object.assign(s,parkedScout(s.index));
  if(s.phase==='park'){
    s.y=c.deck;
    if(command==='prepare'){
      if(c.allowed)enter(s,'prepare');else s.warning='area';
    }
  }else if(s.phase==='ready'){
    s.warning=held;
    if(command==='launch'&&!held)enter(s,'launch');
  }else if(s.phase==='flight'){
    if(Number.isFinite(s.heading)&&Number.isFinite(c.heading)){
      const a=s.heading-c.heading,{x,z}=s;
      s.x=x*Math.cos(a)-z*Math.sin(a);s.z=x*Math.sin(a)+z*Math.cos(a);
      s.yaw=signed(s.yaw+a);
    }
    if(command==='return'){
      if(held)s.warning=held;
      else{
        enter(s,'return');
        const x=f.float?-(c.width??30)/2-46.8:0,z=c.length*.28+(f.float?245:0);
        const r=Math.max(400,(s.kt*KNOT)**2/(g*Math.tan(40*D)));
        s.track=track(s,x,z+Math.max(1100,Math.abs(s.y-c.deck)*10),r);
      }
    }
  }else if(s.phase==='alongside'){
    s.warning=held||'hook';
    if(command==='hook'&&!held)enter(s,'hoist');
  }
  s.heading=c.heading;
  if(!Number.isFinite(dt)||dt<=0)return s;
  if(s.phase==='prepare'){
    advance(s,Math.min(dt,s.remaining),c,f);
    return s;
  }
  // Consume simulated seconds once. Do not spin on an idle or paused tab.
  let left=Math.min(dt,3600);
  while(left>1e-8&&!['park','ready','alongside'].includes(s.phase)){
    const h=Math.min(.1,left);
    advance(s,h,c,f);
    if(c.danger?.(s,c,f,held))return s;
    left-=h;
  }
  return s;
}
