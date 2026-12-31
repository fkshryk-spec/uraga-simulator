import {lineEnds,leadPlan,bollardLayout,quayside} from './line-stations.js';
import {lineGaps,resolveLineContact,setLinePads} from './line-contact.js';
import {releaseLines} from './coastal-berth.js';

// Estimated station ratios, positive towards the bow. Keep the first six
// indices compatible with deferred tug departures and the existing rig pool.
const merchant=[
  [.30,-.085,'フォワードスプリング','Forward spring'],
  [.405,.525,'ヘッドライン','Head line'],
  [-.405,-.525,'スターンライン','Stern line'],
  [-.30,.085,'アフトスプリング','Aft spring'],
  [.355,.355,'フォワードブレスト','Forward breast'],
  [-.355,-.355,'アフトブレスト','Aft breast']
];
const escort=[
  [.325,.04,'2番 · 上り止め','No. 2 · checks ahead'],
  [.49,.55,'0番 · 艦首中央','No. 0 · bow centre'],
  [-.49,-.55,'7番 · 艦尾中央','No. 7 · stern centre'],
  [-.325,-.04,'5番 · 下り止め','No. 5 · checks astern'],
  [.375,.375,'1番 · 艦首横もやい','No. 1 · bow breast'],
  [-.375,-.375,'6番 · 艦尾横もやい','No. 6 · stern breast'],
  [.08,.34,'3番 · 下り止め','No. 3 · checks astern'],
  [-.08,-.34,'4番 · 上り止め','No. 4 · checks ahead']
];
const clamp=(a,n)=>Math.max(-n,Math.min(n,a));
const span=pair=>Math.hypot(pair.shore.x-pair.fairlead.x,pair.shore.z-pair.fairlead.z,pair.shore.y-pair.fairlead.y);
const range=s=>lineGaps(s.own,s.mooring).limit;
function pairs(s){
  const f=s.mooring,offset=s.level?.offset??0;
  return leadPlan(s.own,f,lineEnds(s.own,f,offset),offset);
}
export function lineControlAllowed(s){
  const m=s.mooring,w=m?.work;
  return !!w&&!s.ended&&!s.anchor&&!s.automatic&&!s.departure&&!s.ghostRaft&&m.edge.raftId==null&&
    w.release==null&&!w.pilotSecured&&!w.single&&!w.service;
}
export function beginManualLines(s){
  if(!lineControlAllowed(s))return false;
  const b=s.own,{edge:e,work:w}=s.mooring;
  if(w.manual)return false;
  const n=bollardLayout(e).count,L=b.spec.length;
  const layout=b.spec.model==='escort'?escort:merchant;
  w.stations??=layout.map(([at,to,ja,en])=>{
    const x=b.x+L*to*Math.sin(b.heading),z=b.z-L*to*Math.cos(b.heading);
    let post=0,best=Infinity;
    for(let j=0;j<n;j++){
      const p=quayside(e,(j+.5)/n,-1),d=Math.hypot(x-p.x,z-p.z);
      if(d<best){post=j;best=d;}
    }
    return {ja,en,at,post,bight:at===to};
  });
  const t=s.time-w.start;
  const rows=pairs(s).map((pair,i)=>{
    // Keep the manual controls on the receiving post and fairlead already
    // in use, even when switching from automatic handling mid-manoeuvre.
    if(layout===merchant){
      const at=((pair.fairlead.x-b.x)*Math.sin(b.heading)-(pair.fairlead.z-b.z)*Math.cos(b.heading))/L;
      Object.assign(w.stations[i],{post:pair.post,at});
    }
    const age=i<6?Math.min(5,Math.max(-1,t-5*i)):w.finished?5:-1;
    return {age,length:span(pair),slack:0,release:false};
  });
  setLinePads(b,s.mooring);
  w.manual={rows,gap:range(s),auto:false,active:rows.findIndex(r=>r.age>=0&&r.age<5)};
  w.brake=w.tending=false;
  return true;
}
export function lineAvailable(w,k,i){
  const m=w?.manual,r=m?.rows[i];
  if(!r)return false;
  if(k==='auto')return true;
  if(m.auto)return false;
  if(k==='exit')return !!m.blocked&&!!w.guardTugs&&m.rows.every(x=>x.age>=5&&!x.release);
  if(k==='clear')return m.rows.every(x=>x.age<0);
  if(k==='take')return r.age<0&&m.active<0;
  if(r.age<5||r.release)return false;
  if(k==='let')return m.active<0&&(!w.guardTugs||m.rows.some(x=>x!==r&&x.age>=5));
  return k==='ease'?r.slack<3:k==='haul';
}
export function lineOrder(s,k,i=0){
  const w=s.mooring?.work;
  if(!lineAvailable(w,k,i))return false;
  const m=w.manual,r=m.rows[i];
  if(k==='auto'){m.auto=!m.auto;m.haulTime=0;m.blocked=false;}
  if(k==='exit'){w.start=s.time-33;w.brake=true;delete w.manual;}
  if(k==='clear'){delete w.manual;releaseLines(s,true);}
  if(k==='take'){r.age=0;m.active=i;}
  if(k==='let'){r.release=true;m.active=i;}
  if(k==='ease'||k==='haul'){
    const d=span(pairs(s)[i]);
    r.length=k==='ease'?Math.max(r.length,d)+.6:Math.max(d-.65,r.length-.6);
    r.slack=Math.max(0,r.length-d);
  }
  return true;
}
// Quasi-static winch solver. Taut lines pull towards fixed posts. A slack
// line cannot push. Finite pad reactions oppose both motion and yaw.
export function manualLineStep(s,dt){
  const f=s.mooring,{work:w}=f,m=w.manual,b=s.own,L=b.spec.length;
  if(m.auto&&m.active<0){
    m.active=m.rows.findIndex(x=>x.age<0);
    if(m.active>=0)m.rows[m.active].age=0;
  }
  const allFast=m.auto&&m.active<0;
  let vx=0,vz=0,yaw=0;
  // Add tug loads to the same constrained velocity field as the winches.
  // Never release a line automatically, or apply free-running motion twice.
  if(s.tugs?.boats.length){
    const mass=b.spec.displacementTons??L*b.spec.beam*(s.draft??b.spec.draft??8)*.72*1.025;
    const {sideForce,axial,moment}=s.tugs,sh=Math.sin(b.heading),ch=Math.cos(b.heading);
    const lateral=clamp(9.80665*sideForce/(1.75*mass),.12);
    const ahead=clamp(9.80665*axial/(1.08*mass),.12);
    vx+=ch*lateral+sh*ahead;vz+=sh*lateral-ch*ahead;
    yaw+=clamp(9.80665*moment/(1.45*mass*(.255*L)**2),.18/L);
  }
  pairs(s).forEach((p,i)=>{
    const r=m.rows[i],d=span(p);
    if(m.active===i){
      if(r.release){
        r.age-=dt*2;
        if(r.age<=0){r.age=-1;r.release=false;m.active=-1;}
      }else{
        r.age=Math.min(5,r.age+dt);
        r.length=d+.22;
        if(r.age>=5)m.active=-1;
      }
    }
    if(r.age<5||r.release)return;
    if(allFast)r.length=Math.max(d-.24,Math.min(d,r.length)-dt*.15);
    r.slack=Math.max(0,r.length-d);
    const factor=Math.max(0,Math.min(.19,(d-r.length)*.76))/Math.max(.01,d);
    const x=(p.shore.x-p.fairlead.x)*factor,z=(p.shore.z-p.fairlead.z)*factor;
    vx+=x;vz+=z;
    yaw+=((p.fairlead.x-b.x)*z-(p.fairlead.z-b.z)*x)*4/(L*L);
  });
  const next={...b,x:b.x+dt*clamp(vx,.18),z:b.z+dt*clamp(vz,.18),heading:b.heading+dt*clamp(yaw,.26/L)};
  const reaction=resolveLineContact(next,f,dt);
  if(!s.coast?.ground?.(next)&&!s.coast?.outside?.(next)){
    b.x=next.x;b.z=next.z;b.heading=next.heading;
    m.reaction=reaction;
  }else m.reaction=null;
  m.gap=range(s);
  // A displayed 0.00 m may still be clear of the pads. Require an accepted
  // pose at contact, to within numerical tolerance, before applying brakes.
  if(allFast&&m.reaction&&m.gap!=null&&Math.abs(m.gap)<=1e-5){
    w.start=s.time-33;w.brake=w.finished=true;delete w.manual;
  }else if(allFast&&(m.haulTime+=dt)>75){
    m.auto=false;m.blocked=true;
  }
}
