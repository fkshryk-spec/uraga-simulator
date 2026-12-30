// Dedicated, fictional passenger-ferry exercise. No transfer to live AIS
// reports, ghost players, other cargo ships or an arbitrary quay.
export const receiverId='exercise-bunker-ferry';
function paired(sim){
  if(sim.mode!=='bunkerPractice'||sim.own.spec.appearance!=='bunker95'||sim.ended)return;
  return sim.traffic.find(t=>t.id===receiverId&&t.exercise&&t.moored&&t.active&&
    !t.observed&&!t.speed&&t.spec?.appearance==='ferry145');
}
export function supplyStatus(sim){
  const host=paired(sim);
  if(!host)return;
  const face=sim.mooring??sim.berthFace;
  if(face?.edge.raftId!==receiverId)return;
  if(sim.castOff||Math.cos(sim.own.heading-host.heading)<.98||Math.abs(sim.own.z-host.z)>7)return;
  const work=sim.mooring?.work;
  if(!work)return face.parallel&&face.gap<25?{phase:'approach',host}:null;
  if(work.release!=null)return;
  if(!work.brake)return {phase:'lines',host};
  const started=work.service;
  if(started==null)return {phase:'ready',host};
  // Use the simulation clock for both the instrument and the GLB hose.
  // The percentage is a demonstration cycle, not tonnes or a metered rate.
  const t=sim.time-started;
  const p=Math.max(0,Math.min(1,(t-6)/36));
  const reach=Math.max(0,Math.min(1,t/6,(48-t)/6));
  return {host,phase:t<6?'connect':t<42?'pump':t<48?'clear':'complete',
    p,reach:reach*reach*(3-2*reach)};
}
export function supplyAction(sim){
  const s=supplyStatus(sim);
  if(s?.phase==='ready'){sim.mooring.work.service=sim.time;return true;}
  if(s?.phase==='approach'&&!sim.anchor){
    const b=sim.own;
    if(sim.swayAssist){delete sim.swayAssist;return true;}
    if(b.throttle||b.helm||b.steady||b.docking?.powered||Math.abs(b.speed)>.12)return false;
    sim.swayAssist={v:0};return true;
  }
  return false;
}
// Optional short-range sideways assistance. The existing fender, mooring,
// grounding and contact checks still run each step. Helm/engine take priority.
export function serviceStep(sim,dt){
  if(!sim.swayAssist)return false;
  const b=sim.own,f=sim.berthFace;
  if(supplyStatus(sim)?.phase!=='approach'||sim.anchor||b.throttle||b.helm||
    b.docking?.powered||b.steady||Math.abs(b.speed)>.12){
    delete sim.swayAssist;return false;
  }
  const h=sim.swayAssist;
  const target=Math.min(.32,Math.max(0,f.gap-2.7)*.31);
  h.v+=Math.max(-.055*dt,Math.min(.055*dt,target-h.v));
  b.x-=f.nx*h.v*dt;b.z-=f.nz*h.v*dt;
  return true;
}
export function supplyPanel(panel,cast){
  const btn=document.createElement('button');
  btn.type='button';btn.id='bunkerAction';btn.hidden=true;
  panel.insertBefore(btn,cast);
  let active;
  btn.onclick=()=>{if(active)supplyAction(active);};
  return (sim,tr,set)=>{
    const s=supplyStatus(sim),phase=s?.phase;
    active=s?sim:null;
    btn.hidden=phase!=='ready'&&phase!=='approach';
    if(!s)return '';
    if(phase==='approach'){
      btn.disabled=!!(sim.anchor||sim.own.helm||sim.own.steady||sim.own.throttle||sim.own.docking?.powered||Math.abs(sim.own.speed)>.12);
      set(btn,sim.swayAssist?tr('補助を解除','Cancel assist'):tr('横寄せ補助','Assist alongside'));
      return tr('旅客フェリーへ横付け（模擬）','Alongside ferry · exercise');
    }
    if(phase==='lines')return '';
    if(phase==='ready'){btn.disabled=false;set(btn,tr('燃料補給を開始','Start bunkering'));return tr('模擬補給','Exercise');}
    if(phase==='complete')return tr('模擬補給完了 · ホース収納済み','Exercise complete · hose stowed');
    cast.hidden=true;
    if(phase==='connect')return tr('補給ホースを接続中','Connecting hose');
    if(phase==='clear')return tr('補給ホースを収納中','Stowing hose');
    return tr('燃料補給中（模擬）','Bunkering (sim.)')+' '+Math.floor(s.p*100)+'%';
  };
}
