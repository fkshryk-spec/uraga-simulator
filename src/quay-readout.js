import {KNOT} from './units.js';
import {nearbyQuays} from './quay-edges.js';
import {hullGap,renderedFenders} from './hull-gap.js';
import {lineGaps} from './line-contact.js';
import {alongsideMotion} from './alongside.js';
import {dockingGear,DOCK_ENTRY_KT} from './docking-drive.js';

// Use the same oriented rectangle as makeCoast.ground. At each end cast
// abeam, from the outboard corner, onto finite quay faces. A quay ending
// amidships must not give an invented reading for the overhanging end.
export function quayClearance(boat,side,edges){
  const {x,z,heading,spec:{beam,length}}=boat;
  const c=Math.cos(heading),s=Math.sin(heading);
  const clearance=fore=>{
    let best=Infinity;
    for(const e of edges){
      const dx=e.u-e.x,dz=e.v-e.z;
      const len=dx*s-dz*c;
      if(!len||Math.abs(len)<.7*Math.hypot(dx,dz))continue;
      if(e.nx!=null&&side*(c*e.nx+s*e.nz)>=0)continue;
      const t=(fore-(e.x-x)*s+(e.z-z)*c)/len;
      if(t< -1e-8||t>1+1e-8)continue;
      const dist=side*((e.x-x+t*dx)*c+(e.z-z+t*dz)*s)-beam/2;
      if(dist>=-1e-6&&dist<=300)best=Math.min(best,Math.max(0,dist));
    }
    return Number.isFinite(best)?best:null;
  };
  return {side,bow:clearance(length/2),stern:clearance(-length/2)};
}

export function berthingRange(sim){
  const b=sim.own,f=sim.mooring??sim.berthFace;
  if(!f||sim.ended||Math.abs(b.speed)>DOCK_ENTRY_KT*KNOT)return null;
  if(!sim.mooring&&(f.gap>150||f.across>.7))return null;
  // Once alongside, a station beyond the end of this face must not
  // silently substitute a different quay across the harbour.
  const finite=!!sim.mooring||f.parallel&&f.gap<30||f.edge.raftId!=null;
  const edges=finite?[f.edge]:nearbyQuays(sim,Math.max(300,b.spec.length+200));
  const reading=hullGap(b,f.side,edges.includes(f.edge)?edges:[f.edge,...edges],f.work?.padSlots?'section':false);
  reading.finite=finite;
  if(f.work?.padSlots){
    const room=sim.departure?null:lineGaps(b,f).auxiliary;
    if(room!=null)reading.auxiliary=room;
  }else if(renderedFenders.has(f)&&reading.source==='mesh')reading.auxiliary=renderedFenders.get(f);
  return [reading.bow,reading.mid,reading.stern,reading.fender].every(v=>v==null)?null:reading;
}

export function berthInstruments(sim,tr){
  const b=sim.own,d=b.docking,g=d??dockingGear(b.spec),a=d?.actual;
  const paired=d?.kind==='twin',pod=d?.kind==='pod',electric=d?.kind==='electric',waterjets=d?.kind==='jet';
  const direction=n=>(n<0?tr('左','P'):n>0?tr('右','S'):'')+Math.abs(n);
  const angle=n=>direction(Math.round(n))+'°';
  const sideways=n=>direction(Math.round(n*100))+'%';
  const pct=n=>{const v=Math.round(n*100);return (v>0?'+':'')+v+'%'};
  const rudder=electric?angle(a.portPodAngle)+' / '+angle(a.starboardPodAngle):
    paired?angle(a.portRudder)+' / '+angle(a.starboardRudder):
    angle(a?.podAngle??a?.rudder??b.actualRudder);
  let engine=pct(a?.main??b.throttle),name=tr('主機指示','Engine order');
  if(paired||electric||waterjets){
    name=waterjets?tr('推力 左 / 右','Thrust P / S'):electric?tr('ポッド回転 左 / 右','Pod RPM % P / S'):
      d.pitch==='CPP'?tr('主機翼角 左 / 右','Pitch P / S'):tr('主軸回転 左 / 右','RPM % P / S');
    engine=pct(a.port)+' / '+pct(a.starboard);
  }else if(pod){
    name=tr('主機 / ポッド','Main / pod');
    engine+=' / '+pct(a.pod);
  }else if(d)name=d.pitch==='CPP'?tr('主機翼角比','Main pitch'):tr('主軸回転比','Main RPM %');
  else if(b.spec.twinShaft&&b.pivot){
    name=tr('推力 左 / 右','Thrust P / S');
    engine=pct(b.portThrust)+' / '+pct(b.starboardThrust);
  }
  let jets=tr('スラスター','Thruster'),jet='—';
  if(b.spec.coastal499){
    jets=b.spec.joystick?tr('横移動指示','Crab order'):tr('船首スラ指示','Bow order');
    jet=sideways(sim.berthing?.x??0);
  }else if(g?.bow){
    jets=g.stern?tr('スラ 首 / 尾','Jets F / A'):tr('船首スラ','Bow thruster');
    jet=sideways(a?.bow??0)+(g.stern?' / '+sideways(a?.stern??0):'');
  }
  const helm=electric?tr('ポッド角 左 / 右','Pod angle P / S'):paired?tr('舵角 左 / 右','Helm P / S'):
    pod?tr('ポッド角','Pod angle'):waterjets?tr('偏向角','Nozzle angle'):g?.kind==='jet'?tr('操舵角','Steering'):tr('舵角','Rudder');
  return [helm,rudder,name,engine,jets,jet];
}

export function quayReadout(){
  const box=document.createElement('section');
  box.id='quayReadout';box.hidden=true;
  const slots=[];
  for(let i=0;i<9;i++){
    const pair=document.createElement('div'),key=document.createElement('span'),value=document.createElement('b');
    slots.push(key,value);
    pair.append(key,value);
    box.append(pair);
  }
  document.body.append(box);
  const metres=n=>!Number.isFinite(n)?'—':(Math.abs(n)<.005?0:n).toFixed(Math.abs(n)<10?2:1);
  return function update(sim,tr,enabled){
    const r=enabled&&berthingRange(sim);
    box.hidden=!r;
    if(!r)return false;
    const port=r.side<0;
    box.classList.toggle('port',port);
    box.dataset.section=r.source;
    const aux=r.auxiliary!=null&&(r.fender==null||r.auxiliary<r.fender),nearest=aux?r.auxiliary:r.fender;
    box.classList.toggle('nearFender',nearest!=null&&nearest<=.10);
    const station=value=>r.finite&&value==null?tr('範囲外','N/A'):metres(value);
    const values=[tr('推定 m','Est. m'),port?tr('左舷','PORT'):tr('右舷','STBD'),
      tr('船首','Bow'),station(r.bow),tr('中央','Mid'),station(r.mid),tr('船尾','Stern'),station(r.stern),
      aux?tr('補助防舷材','Aux. pad'):tr('防舷材 最短','Fender'),metres(nearest),
      tr('対地 kt','SOG kt'),Number.isFinite(sim.groundSpeed)?(sim.groundSpeed/KNOT).toFixed(2):'—',
      ...berthInstruments(sim,tr)];
    const motion=alongsideMotion(sim);
    if(motion){
      values[0]=tr('船間 推定 m','Between m');
      values[8]=tr('接近 m/s','Closing m/s');
      values[9]=metres(motion.closing);
      values[10]=tr('横移動 m/s','Sway m/s');
      values[11]=(Math.abs(motion.sway)<.005?'':motion.sway>0?tr('右','S'):tr('左','P'))+metres(Math.abs(motion.sway));
    }
    values.forEach((text,i)=>{if(slots[i].textContent!==text)slots[i].textContent=text});
    return true;
  };
}
