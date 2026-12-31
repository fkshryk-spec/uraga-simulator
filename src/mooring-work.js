import {fenderLift} from './fender-contact.js';
import {setLinePads} from './line-contact.js';

// A short, illustrative handover. Actual orders, leads and line selection
// depend on the master, mooring plan, berth and weather.
export const leads=[
  ['前部スプリング','Forward spring',0,-1],
  ['船首索','Head line',0,1],
  ['船尾索','Stern line',1,1],
  ['後部スプリング','Aft spring',1,-1],
  ['前部ブレスト','Forward breast',0,0],
  ['後部ブレスト','Aft breast',1,0]
];
export function ropeSpec(s){
  const L=s.length;
  const mm=s.coastal499?44:s.appearance==='vlcc'||L>=320?96:L>=260?88:L>=200?75:L>=130?60:L>=90?52:L>=60?40:L>=30?32:20;
  const low=!!s.naval||!!s.military||/escort|usCarrier|usCruiser/.test(s.appearance??s.model)||L>=200;
  return {mm,low,material:low?'low-stretch synthetic':'synthetic',elastic:low?.014:.052};
}
export const ramp=(v,a,b)=>{
  const x=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return x*x*(3-2*x);
};
// Distance measured perpendicular to the berth from the side at midships.
// The two reference bands apply only to a modelled port-side approach.
export function approachGuide(sim,tr){
  const {own:b,berthFace:f}=sim,d=b.docking;
  if(!f||!d||!['single','singleDual'].includes(d.kind)||sim.mooring||sim.castOff||
     f.side!==-1||!f.parallel||f.gap>145||f.len<b.spec.length*.8)return '';
  const {length:L,beam:B,gt}=b.spec;
  const large=gt?gt>=50000:L>=250;
  if(!large&&(gt?gt<6500||gt>18000:L<125||L>185))return '';
  const angle=Math.asin(f.across)*180/Math.PI;
  const off=Math.abs((b.x-f.edge.x)*f.nx+(b.z-f.edge.z)*f.nz)-B*.5;
  const low=large?2:1,top=large?2:1.5;
  const band=Math.round(B*low)+(large?'':'–'+Math.round(B*top))+' m';
  const measured=tr('舷側中央 ','Midships ')+off.toFixed(1)+' m · '+angle.toFixed(1)+'°';
  if(off<B*low*.86)return measured+tr('　横寄せ',' · close in');
  const approach=off>B*top+1&&b.speed>.16;
  return measured+(approach?tr('　進入例 ',' · entry ')+(large?'10–15°':'15–20°'):
    tr('　平行停止の例 ',' · stop parallel ')+band);
}
export function workTime(sim){
  const w=sim.mooring?.work;
  if(!w)return -1;
  if(w.manual)return 0;
  if(w.release==null)return sim.time-w.start;
  // Keep the forward spring until the stern has been eased clear.
  const t=sim.time-w.release;
  return Math.max(0,w.sent-2.5*Math.max(0,t-(!w.pivot||t<=w.keep?0:Math.min(2.5,t-w.keep))));
}
export function castSequence(sim){
  const w=sim.mooring?.work;
  if(!w||w.manual||w.release!=null)return false;
  w.sent=Math.max(0,Math.min(30,sim.time-w.start));
  w.keep=Math.max(0,(w.sent-5)/2.5);
  w.release=sim.time;
  w.pivot=w.sent>=5?{x:sim.own.x,z:sim.own.z,h:sim.own.heading}:null;
  w.brake=false;
  return true;
}
function moveIfClear(sim,x,z,heading){
  const b=sim.own;
  const f=sim.mooring;
  if(!f.work.padSlots&&!sim.automatic&&f.edge.raftId==null&&f.work.release==null&&
      (b.spec.appearance==='ferry144'||b.spec.appearance==='ferry145'))setLinePads(b,f);
  const next={...b,x,z,heading};
  const {edge}=sim.mooring,lift=fenderLift(next,sim.mooring);
  if(lift){
    next.x+=edge.nx*lift;next.z+=edge.nz*lift;
  }
  if(sim.coast?.ground?.(next)||sim.coast?.outside?.(next))return;
  Object.assign(b,{x:next.x,z:next.z,heading});
}
// Integrate a winch speed with 2 s acceleration and deceleration ramps.
// Even the shorter pull takes 18 s for at most 2.70 m (<0.17 m/s).
// The durations are illustrative, not measured winch specifications.
function takeUp(t,start,end){
  const d=end-start,x=Math.max(0,Math.min(d,t-start));
  const s=x<2?x*x/4:x>d-2?d-2-(d-x)**2/4:x-1;
  return s/(d-2);
}
function haulAlongside(sim,w,b,t){
  const at=w.pose;
  if(!at)return;
  const f=sim.mooring.edge,L=b.spec.length;
  const phase=Math.max(0,Math.min(1,(t-3)/2));
  // Keep the start in sync with the heave-in phase of each line.
  const head=takeUp(t,8.85,30),stern=takeUp(t,13.85,31.85);
  const gap=at.travel*(head+stern)*.5;
  // Limit the motion at the actual ends, not just the two fairleads.
  // Otherwise the leading corner can sweep across a finite fender and
  // cause a sudden outward correction as that strip comes into contact.
  const turn=sim.mooring.side*at.travel*(head-stern)/L;
  const along=at.speed*(Math.min(3,t)+2*phase-2*phase**3+phase**4);
  moveIfClear(sim,at.x+Math.sin(at.h)*along-f.nx*gap,at.z-Math.cos(at.h)*along-f.nz*gap,at.h+turn);
  b.speed=at.speed*(1-ramp(t,3,5));
}
export function tendLines(sim,dt){
  const w=sim.mooring?.work;
  if(!w)return false;
  const b=sim.own;
  if(w.release!=null){
    const t=sim.time-w.release-w.keep;
    if(w.pivot&&t>0&&t<2.5+dt){
      const {x,z,h}=w.pivot,r=b.spec.length*.30;
      // Short ahead pulse against the spring; the helm deflects its wash.
      // A steerable pod supplies equivalent stern thrust on the pod ferry.
      const pulse=Math.sin(Math.PI*Math.min(1,t/2.5));
      const side=sim.mooring.side,angle=side*Math.min(b.spec.maxRudder||35,30)*Math.PI/180;
      w.ahead=.3*pulse;w.helm=angle;
      const yaw=side*Math.min(.035,1.7/b.spec.length);
      w.turn=(w.turn||0)+dt*w.ahead*Math.sin(angle)*4.2*Math.abs(yaw);
      const a=h+side*Math.min(Math.abs(yaw),Math.abs(w.turn));
      moveIfClear(sim,x+r*(Math.sin(h)-Math.sin(a)),z+r*(Math.cos(a)-Math.cos(h)),a);
    }
    return !w.pivot||t>=2.5?workTime(sim)<=0:false;
  }
  const t=sim.time-w.start;
  if(t<31.85+dt)haulAlongside(sim,w,b,t);
  if(t<30)return false;
  w.brake=t>=32;
  const change=sim.mooring.edge.raftId!=null?0:(sim.level?.offset??0)-w.offset;
  const drop=w.drop??0;
  const target=Math.hypot(5,drop+change)-Math.hypot(5,drop);
  const error=target-(w.paid??0);
  if(!w.tending&&Math.abs(error)>(ropeSpec(b.spec).low?.027:.06))w.tending=true;
  if(w.tending){
    w.paid=(w.paid??0)+Math.sign(error)*Math.min(Math.abs(error),dt*.032);
    w.motion=error>0?1:-1;
    if(Math.abs(error)<.002)w.tending=false;
  }
  w.error=target-(w.paid??0);
  if(w.tending)w.brake=false;
  return false;
}
export function workLabel(sim,tr){
  const w=sim.mooring?.work,t=workTime(sim);
  if(!w)return tr('もやい係留中','Moored');
  if(w.manual)return w.manual.auto?tr('もやい仕上げ中','Tending lines'):tr('手動もやい · 機関停止','Manual lines · engine held');
  const {low,mm}=ropeSpec(sim.own.spec);
  const size=' · '+mm+' mm'+tr(' 推定',' est.');
  if(w.release!=null){
    const elapsed=sim.time-w.release;
    if(w.pivot&&elapsed>=w.keep&&elapsed<w.keep+2.5)return tr('前部スプリング · 微速前進で船尾を振り出し','Fwd spring · ease stern out under power');
    return tr('取り放し · ','Cast off · ')+tr(...leads[Math.min(5,Math.floor(t/5))].slice(0,2));
  }
  if(t<30){
    const i=Math.max(0,Math.floor(t/5)),phase=t-i*5;
    return (i+1)+'/6　'+tr(...leads[i].slice(0,2))+' · '+(phase<1.35?tr('投げ綱','Heaving line'):phase<3.8?tr('綱取り','Haul in'):tr('巻き締め','Heave in'));
  }
  if(t<32)return tr('張りを調整 · ブレーキ','Equalising · brakes');
  if(w.tending)return w.motion>0?tr('潮位調整 · 繰り出し','Tending · pay out'):tr('潮位調整 · 巻き取り','Tending · heave in');
  return tr('係留中 · ','Moored · ')+(low?tr('低伸度繊維索','Low stretch'):tr('合成繊維索','Synthetic'))+size;
}
