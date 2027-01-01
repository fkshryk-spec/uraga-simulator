// Optional anonymous tug assistance. Never accept a vector, position,
// heading, command or collision result from the other player's simulation.
import {createAsd} from './asd-physics.js';
import {canTow} from './asd-targets.js';
import {gl} from './ghost-language.js';
import {KNOT} from './units.js';

const stations=['','bow','mid','stern'];
const limit=6*KNOT, lease=1350, maxSkew=1700;
const clamp=(x,n)=>Math.max(-n,Math.min(n,x));
const isTug=p=>p.model==='tug'&&p.length===36&&p.beam===10;
const slow=(v,eps=0)=>Math.hypot(v.vx,v.vz)<=limit+eps;
const key=s=>typeof s==='string'&&/^[a-f0-9]{16}$/.test(s);

// A second, bounded packet after an ordinary pose. The request number and
// receiver's grant identify this pairing only. They do not authenticate a
// player on a public channel. Old versions ignore the negative discriminator.
// [sender,-2,poseTime,partner,request,grant,kind,station,side,push,shear,pull]
// kind = 0 release, 1 offer/sample, 2 receiver grant. Only whole kN.
export function readTow(row,a,id,now,wall=Date.now()){
  if(!Array.isArray(a)||a.length!==12||a[1]!==-2||!row?.solid||row.silenced)return false;
  const [sender,,time,target,request,grant,kind,station,side,push,shear,pull]=a;
  const p=row.next;
  if(!key(sender)||sender!==p.id||!key(target)||target!==id||sender===target||
    ![time,request,grant,kind,station,side,push,shear,pull].every(Number.isSafeInteger)||
    time!==p.time||time<= (row.tow?.time??0)||Math.abs(time-wall)>maxSkew||now-row.at>lease||
    p.rate!==1||!slow(p,.008)||request<=0||grant<0||kind<0||kind>2||
    station<0||station>=stations.length||Math.abs(side)!==(station?1:0)||
    push<0||push>600||Math.abs(shear)>Math.ceil(.42*push)||pull<0||pull>695||pull&&!station||
    kind!==0&&!canTow(p)||kind===1&&!isTug(p)||kind===2&&!grant||kind!==1&&station||
    (kind!==1||!grant)&&(push||shear||pull))return false;
  row.tow={time,request,grant,kind,station,side,push,shear,pull,at:now};
  return true;
}

// Reconstruct fender normal, line lead and both lever arms relative to our
// own hull. Existing local helm/engine integration provides water resistance.
export function applyTow(boat,ship,heading,v,g,m,dt,showLine=false){
  if(!canTow(boat,ship)||!canTow(g))return false;
  const {target:b,contact:c,line:l}=createAsd({
    tug:g,target:{spec:ship,heading,...v,yawRate:boat.yawRate||0},
    station:stations[m.station]||'mid',side:m.side||1
  });
  const sn=Math.sin(heading),cs=Math.cos(heading);
  const cx=sn*b.cgForward+cs*b.cgStarboard,cz=-cs*b.cgForward+sn*b.cgStarboard;
  const dx=g.vx-v.vx+b.yawRate*(c.z-cz),dz=g.vz-v.vz-b.yawRate*(c.x-cx);
  const closing=dx*c.nx+dz*c.nz,slip=dz*c.nx-dx*c.nz;
  if(c.compression>.55||c.gap<.4&&(closing>1.55||Math.abs(slip)>2||c.end==='side')&&
    (closing>0||c.compression>0||m.push)||m.station&&(l.crossing||l.distance>30))return false;
  // Allow for centimetre rounding and a small interpolation lag only.
  const pressing=c.gap<.3&&c.end!=='side';
  const x=pressing?m.push*c.nx-m.shear*c.nz:0,z=pressing?m.push*c.nz+m.shear*c.nx:0;
  const tx=-m.pull*l.nx,tz=-m.pull*l.nz;
  const moment=(c.x-cx)*z-(c.z-cz)*x+(l.b.x-cx)*tz-(l.b.z-cz)*tx;
  const fx=x+tx,fz=z+tz;
  if(![fx,fz,moment,dt].every(Number.isFinite))return false;
  // Store local offsets to this tug, not coordinates from the wire. The
  // session converts the tug centre to world coordinates after this step.
  if(showLine&&m.station)g.towLine={ax:l.a.x-g.x,az:l.a.z-g.z,bx:l.b.x-g.x,bz:l.b.z-g.z,
    length:b.length,beam:b.beam,tension:m.pull};
  if(dt<=0||(!fx&&!fz&&!moment))return true;
  // Bounded impulses, including for small craft. A paused/background frame
  // cannot apply a backlogged series of impulses to catch up.
  const step=Math.min(.16,dt),dv=step/Math.max(b.mass,Math.hypot(fx,fz)/.24);
  if(Math.hypot(v.vx+fx*dv,v.vz+fz*dv)>limit)return false;
  boat.speed+=(fx*sn-fz*cs)*dv;
  const sway=(fx*cs+fz*sn)*dv;
  if(boat.docking)boat.docking.sway+=sway;
  else boat.harbourSway=(boat.harbourSway||0)+sway;
  boat.yawRate=b.yawRate+clamp(moment/b.inertia,.008)*step;
  return true;
}

function sample(a,grant){
  const c=a.contact,l=a.line,station=a.connected?stations.indexOf(l?.station):0;
  const push=grant?clamp(Math.round(c?.normal||0),600):0;
  return [station,station?l?.side:0,push,clamp(Math.round(c?.shear||0),Math.round(.42*push)),
    grant&&station?Math.round(l?.tension||0):0];
}

export function towControls(el,signal,notice){
  const note=document.createElement('small');
  note.style.cssText='display:block;line-height:1.55';
  const label=()=>{note.textContent=gl('曳船支援では対象の一時ID・同意状態・索の位置と力を共有します。互いに実体化し、低速・等倍で近づき、支援を受ける側が許可すると自船に力が働きます。','Tug assistance shares the temporary partner ID, permission, tow point and loads. Both players must enable collision, approach slowly at normal time and have the assisted ship accept.');};
  label();window.addEventListener('uraga-language',label,{signal});el.append(note);
  const bar=document.createElement('div'),text=document.createElement('span');
  const yes=document.createElement('button'),no=document.createElement('button');
  bar.className='ghostTowHUD';bar.hidden=true;
  bar.style.cssText='position:fixed;top:23%;left:50%;transform:translateX(-50%);z-index:11090;width:max-content;max-width:92vw;padding:6px 10px;color:#fff;background:#062739f2;border:1px solid #6ccfc0;border-radius:10px;font:600 13px/1.5 system-ui;text-align:center';
  yes.type=no.type='button';yes.style.cssText=no.style.cssText='margin-left:6px;min-height:34px';
  bar.append(text,yes,no);document.body.append(bar);
  let pair=null,out=null,sent=null,pending=false;
  const release=(unsafe=false)=>{
    if(!pair)return;
    const r=pair.row;
    if(!pair.sending&&pair.grant){r.solid=false;r.last=null;}
    if(!pair.sending)r.declined=pair.request;
    pair=out=null;bar.hidden=true;pending=!!sent;
    if(unsafe)notice(gl('接触・曳索に注意。曳船支援を停止しました。','Check contact and towline. Assistance stopped.'));
  };
  const reset=()=>{release();bar.hidden=true;pair=out=sent=null;pending=false;};
  yes.onclick=()=>{if(pair&&!pair.sending&&!pair.grant){pair.grant=Date.now();pending=true;}};
  no.onclick=()=>release();
  function frame({s,ship,list,peers,v,heading,rate,now,dt,play,hosted,north,shared}){
    const a=s.asdAssist;
    out=null;
    for(const g of list)g.towAccepted=false;
    const wall=Date.now();
    const live=(g,r)=>g.solid&&!r.silenced&&canTow(g)&&g.rate===1&&slow(g,.008)&&
      (!g.raft||g.raft.phase==='clear')&&now-r.at<=lease&&Math.abs(wall-g.time)<=maxSkew&&
      g.d<=(ship.length+g.length)/2+32;
    const fresh=m=>m&&now-m.at<=lease&&Math.abs(wall-m.time)<=maxSkew;
    if(!shared||!play||north||rate!==1||!slow(v)||hosted||s.ghostRaft||
      (a?(!isTug(ship)||a.stopped||!a.id):(!canTow(s,ship)||!canTow(s.own,ship)||s.mooring||s.moored||s.dock||s.anchor||s.ended))){
      release();return;
    }
    if(pair&&(pair.sending!==!!a||a&&a.id!==pair.id||peers.get(pair.id)!==pair.row))release();
    const g=list.find(g=>{
      const r=peers.get(g.id),m=r.tow;
      if(!live(g,r))return false;
      if(a)return g.id===a.id;
      return isTug(g)&&(!pair||pair.id===g.id)&&fresh(m)&&m.kind===1&&r.declined!==m.request;
    });
    if(!g){release();return;}
    const row=peers.get(g.id),m=row.tow;
    if(!pair){
      pair={id:g.id,row,sending:!!a,request:a?wall:m.request,grant:0};
      pending=!!a;
    }
    if(a){
      const ack=fresh(m)&&m.request===pair.request&&m.kind===2?m.grant:0;
      if(pair.grant&&ack!==pair.grant){release();return;}
      pair.grant=ack;g.towAccepted=!!ack;
      out=[g.id,pair.request,ack,1,...sample(a,ack)];
      return g.id;
    }
    if(m.request!==pair.request||m.grant&&m.grant!==pair.grant){release();return;}
    const caption=(g.alias||gl('曳船','Tug'))+' · '+(pair.grant?gl('曳船支援中','Assistance enabled'):gl('押し引きを許可しますか？','Allow tug assistance?'));
    if(bar.hidden||text.textContent!==caption){
      bar.hidden=false;yes.hidden=!!pair.grant;text.textContent=caption;
      yes.textContent=gl('許可','Accept');no.textContent=pair.grant?gl('解除','Release'):gl('断る','Decline');
    }
    if(!pair.grant)return;
    const matched=m.time===g.time&&m.grant===pair.grant;
    if(!applyTow(s.own,ship,heading,v,g,m,matched?dt:0,matched)){release(true);return;}
    g.towAccepted=true;
    out=[g.id,pair.request,pair.grant,2,0,0,0,0,0];
    return g.id;
  }
  return {frame,reset,get pending(){return pending;},
    clear(id){if(pair?.id===id)release();},
    get active(){return !!pair?.grant;},
    extra(pose){
      pending=false;
      const packet=out??(sent&&[sent[0],sent[1],0,0,0,0,0,0,0]);
      sent=out;
      return packet?[pose[0],-2,pose[1],...packet]:null;
    },
    dispose(){reset();bar.remove();}
  };
}
