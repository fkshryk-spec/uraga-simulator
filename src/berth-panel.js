import {berthStatus,demand,effect} from './coastal-berth.js';

// The integrated joystick is fitted only on the steel/general cargo variant.
// Hold-to-operate inputs are never restored from a previous voyage.
export function berthPanel(){
  const box=document.createElement('section');
  box.id='berth499';box.className='panel';box.hidden=true;
  box.innerHTML=`<div class="pad"><button class="stick" type="button"><i></i></button></div>
    <div class="berthText"><strong></strong><small></small><div class="berthKeys">
    <button type="button" data-dir="-1"></button><button type="button" data-dir="1"></button></div>
    <output></output></div>`;
  document.body.append(box);
  const stick=box.querySelector('.stick'),knob=stick.firstChild;
  const left=box.querySelector('[data-dir="-1"]'),right=box.querySelector('[data-dir="1"]');
  const name=box.querySelector('strong'),hint=box.querySelector('small'),status=box.querySelector('output');
  let current=null,active=null;
  function release(){
    if(active){
      const {btn}=active;delete btn.dataset.pressed;
      active=null;
      demand(current);
    }
    knob.style.transform='';
  }
  function input(btn,x,y,twist){
    if(!current)return;
    const a=Math.max(1,Math.hypot(x,y));
    x/=a;y/=a;
    if(Math.abs(x)<.11)x=0;
    if(Math.abs(y)<.11)y=0;
    demand(current,x,y,twist);
    knob.style.transform='translate('+x*107+'%,'+(-y*107)+'%)';
  }
  function steer(e){
    if(e.pointerId!==active?.pointer||active.btn!==stick)return;
    const r=stick.getBoundingClientRect();
    input(stick,(e.clientX-r.left-r.width/2)/(r.width*.36),(r.top+r.height/2-e.clientY)/(r.height*.36),0);
  }
  for(const btn of [stick,left,right]){
    btn.addEventListener('pointerdown',e=>{
      if(!current||active||e.button!==0)return;
      e.preventDefault();btn.setPointerCapture(e.pointerId);btn.dataset.pressed='1';
      active={pointer:e.pointerId,btn};
      if(btn===stick)steer(e);
      else if(current.own.spec.joystick)input(btn,0,0,+btn.dataset.dir);
      else input(btn,+btn.dataset.dir,0,0);
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(k,e=>{
      if(e.pointerId===active?.pointer)release();
    });
    btn.addEventListener('keydown',e=>{
      const key=e.key,axis={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[key];
      if(!current||!(btn===stick?axis:key===' '||key==='Enter'))return;
      e.preventDefault();e.stopPropagation();
      if(active)return;
      active={key,btn};btn.dataset.pressed='1';
      if(axis)input(btn,...axis,0);
      else if(current.own.spec.joystick)input(btn,0,0,+btn.dataset.dir);
      else input(btn,+btn.dataset.dir,0,0);
    });
    btn.addEventListener('keyup',e=>{if(e.key===active?.key)release()});
    btn.addEventListener('blur',release);
  }
  stick.addEventListener('pointermove',steer);
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  const set=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  return function refresh(sim,tr,enabled){
    const show=enabled&&sim.own.spec.coastal499&&!sim.ended&&!sim.anchor&&sim.berthFace&&effect(sim.own.speed)>0;
    if(sim!==current||!show)release();
    current=show?sim:null;
    box.hidden=!show;
    if(!show)return;
    const joy=!!sim.own.spec.joystick;
    const state=berthStatus(sim);
    box.classList.toggle('combined',joy);
    set(name,joy?tr('接岸  ·  ジョイスティック','Berthing · Joystick'):tr('接岸  ·  バウスラスター','Berthing · Bow thruster'));
    set(hint,joy?tr('前後で微速　左右で横移動','Fore/aft · Slow　L/R · Crab'):tr('押している間、船首を移動','Hold to move the bow'));
    stick.setAttribute('aria-label',hint.textContent);
    set(left,joy?tr('↶ 左回頭','↶ Port'):tr('◀ 船首 左','◀ Bow port'));
    set(right,joy?tr('右回頭 ↷','Stbd ↷'):tr('船首 右 ▶','Bow stbd ▶'));
    const tag={hard:tr('接触が強めです・減速を','Firm contact · Slow down'),
      touch:tr('防舷材に接触','Fender contact'),rest:tr('接岸・停止','Alongside · Stopped'),
      close:tr('岸壁まで 約','Quay ~')+Math.round(sim.berthFace.gap)+' m'}[state];
    set(status,tag+tr('  ·  推定','  ·  est.'));
    status.classList.toggle('warn',state==='hard');
    const dash=document.getElementById('dash');
    const bottom=Math.round(innerHeight-dash.getBoundingClientRect().top+9)+'px';
    if(box.style.bottom!==bottom)box.style.bottom=bottom;
  };
}
