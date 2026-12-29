import {berthStatus,demand,effect,cargoStatus,releaseLines} from './coastal-berth.js';
import {workLabel,castSequence,workTime,approachGuide} from './mooring-work.js';

export function thrusterControls(spec,tr){
  if(!spec?.coastal499)return '';
  return spec.joystick?tr('スラスター連動・ジョイスティック横移動','Thruster · joystick crab'):
    tr('船首スラスター・左右ボタン','Bow thruster · port/starboard buttons');
}
export function thrusterCondition(sim,tr){
  if(sim.anchor)return tr('投錨中は使用不可','Unavailable at anchor');
  if(!sim.berthFace)return tr('岸壁付近・4 kt未満で使用可','Near a quay, below 4 kt');
  if(!effect(sim.own.speed))return tr('4 kt未満で使用可','Slow to below 4 kt');
  return tr('操作可','Ready');
}

// The integrated joystick is fitted only on the steel/general cargo variant.
// Hold-to-operate inputs are never restored from a previous voyage.
export function berthPanel(){
  const box=document.createElement('section');
  box.id='berth499';box.className='panel';box.hidden=true;
  box.innerHTML=`<div class="pad"><button class="stick" type="button"><i></i></button></div>
    <div class="berthText"><strong></strong><small></small><div class="berthKeys">
    <button type="button" data-dir="-1"></button><button type="button" data-dir="1"></button></div>
    <output></output></div>`;
  const panel=document.createElement('section'),line=document.createElement('b'),cast=document.createElement('button');
  panel.id='moorPanel';panel.className='panel';panel.hidden=true;
  cast.type='button';cast.id='castOff';
  panel.append(line,cast);
  document.body.append(box,panel);
  let moored;
  cast.onclick=()=>{if(moored&&!castSequence(moored))releaseLines(moored);};
  const messages={
    ashibe:['芦辺港には着岸できません · 郷ノ浦新港へ','No berthing at Ashibe · use Gonoura'],
    iki:['壱岐では郷ノ浦新港だけに着岸できます','Iki · Gonoura new quay only'],
    bow:['舳先付け · 荷役不可','Bow-to · no loading'],stern:['艫付け · 荷役不可','Stern-to · no loading'],
    port:['左舷横付け · 荷役不可','Port side · no loading'],
    pending:['船尾右舷ランプ · 係留後に荷役可','Starboard stern ramp · secure lines first'],
    ready:['右舷横付け · 荷役可','Starboard alongside · loading available']
  };
  const gear=document.createElement('div');
  gear.id='thruster499';gear.hidden=true;
  const mode=document.createElement('strong'),condition=document.createElement('span');
  gear.append(mode,condition);
  const ship=document.getElementById('westShip');
  document.getElementById('westShipNote').after(gear);
  ship.setAttribute('aria-describedby','westShipNote thruster499');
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
    const cargo=cargoStatus(sim),stateNow=berthStatus(sim);
    const notice=messages[cargo==='ready'&&sim.mooring?.work&&workTime(sim)<32?'pending':cargo],secured=!!sim.mooring;
    const hard=stateNow==='hard',gap=sim.berthFace?.gap;
    const close=gap<18&&Math.abs(sim.own.speed)<2.1;
    const approach=approachGuide(sim,tr);
    panel.hidden=!enabled||sim.ended!=null||!(hard||notice||secured||close||approach);
    moored=secured?sim:null;
    if(!panel.hidden){
      const bits=[hard&&tr('強い接触・減速してください','Firm contact · slow down'),
        secured?workLabel(sim,tr):close?tr('岸壁まで 約 ','Quay ~')+gap.toFixed(1)+' m':approach,
        notice&&tr(...notice)];
      set(line,bits.filter(Boolean).join('　'));
      panel.classList.toggle('warning',hard||!!cargo&&!['ready','pending'].includes(cargo));
      cast.hidden=!secured;set(cast,sim.mooring?.work?.release!=null?tr('即時解除','Release now'):tr('もやいを外す','Cast off'));
      const extra=show?box.offsetHeight:0;
      panel.style.bottom=Math.round(innerHeight-document.getElementById('dash').getBoundingClientRect().top+extra+17)+'px';
    }
    gear.hidden=!sim.own.spec.coastal499||!!sim.ended||sim.atPark===true;
    if(!gear.hidden){
      set(mode,thrusterControls(sim.own.spec,tr));
      set(condition,thrusterCondition(sim,tr));
      gear.classList.toggle('ready',!!show);
    }
    if(sim!==current||!show)release();
    current=show?sim:null;
    box.hidden=!show;
    if(!show)return;
    const joy=!!sim.own.spec.joystick;
    const state=berthStatus(sim);
    box.classList.toggle('combined',joy);
    set(name,joy?tr('接岸スラスター・ジョイスティック','Docking joystick'):tr('船首スラスター','Bow thruster'));
    set(hint,joy?tr('左右で横移動　前後で微速','L/R crab · Up/down creep'):tr('長押しで船首を左右へ','Hold to swing the bow'));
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
