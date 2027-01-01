import {supplyPanel} from './bunker-service.js';
import {departurePanel} from './departure-panel.js';
import {berthStatus,demand,effect,cargoStatus,releaseLines,canAdjustAlongside,adjustAlongside} from './coastal-berth.js';
import {workLabel,castSequence,workTime,approachGuide} from './mooring-work.js';
import {indicated} from './orders.js';
import {quayReadout} from './quay-readout.js';
import {linePanel} from './line-panel.js';

export function thrusterControls(spec,tr){
  if(!spec?.coastal499)return '';
  return spec.joystick?tr('スラスター連動・ジョイスティック横移動','Thruster · joystick crab'):
    tr('船首スラスター・左右ボタン','Bow thruster · port/starboard buttons');
}
export function thrusterCondition(sim,tr){
  if(sim.anchor)return tr('投錨中は使用不可','Unavailable at anchor');
  if(!sim.berthFace&&!sim.ghostRaft)return tr('岸壁付近・4 kt未満で使用可','Near a quay, below 4 kt');
  if(!effect(sim.own.speed))return tr('4 kt未満で使用可','Slow to below 4 kt');
  return tr('操作可','Ready');
}

// The integrated joystick is fitted only on the steel/general cargo variant.
// A retained setting lets a single pointer tend the helm and telegraph too.
// Never carry it across a pause, hidden panel, or restored voyage.
export function berthPanel(engine,helm){
  const readout=quayReadout();
  const box=document.createElement('section');
  const dash=document.getElementById('dash'),tools=document.getElementById('seaTools');
  // The phone's view/chart buttons sit above the controls, even when folded.
  // Neither the cargo notice nor the low-speed joystick may cover those taps.
  const controlTop=()=> (tools?.offsetHeight?tools:dash).getBoundingClientRect().top;
  box.id='berth499';box.className='panel';box.hidden=true;
  box.innerHTML=`<div class="pad"><button class="stick" type="button"><i></i></button></div>
    <div class="berthText"><strong></strong><small></small><div class="berthKeys">
    <button type="button" data-dir="-1"></button><button type="button" data-dir="1"></button></div>
    <div class="berthAdjust"><label for="jet499"></label>
    <input id="jet499" type="range" min="-100" max="100" step="1" value="0">
    <span></span><button type="button">0</button></div>
    <details><summary></summary>
      <div class="berthAdjust"><label for="creep499"></label>
        <input id="creep499" type="range" min="-3.9" max="3.9" step="0.1" value="0">
        <span></span><button type="button">0</button></div>
      <div class="berthAdjust"><label for="helm499"></label>
        <input id="helm499" type="range" min="-35" max="35" step="1" value="0">
        <span></span><button type="button">0</button></div>
    </details>
    <output></output></div>`;
  const panel=document.createElement('section'),line=document.createElement('b'),cast=document.createElement('button');
  panel.id='moorPanel';panel.className='panel';panel.hidden=true;
  cast.type='button';cast.id='castOff';
  const adjust=document.createElement('button');
  adjust.id='berthAdjust';adjust.type='button';adjust.hidden=true;
  let adjustable;
  adjust.onclick=()=>{if(adjustable)adjustAlongside(adjustable);};
  panel.append(line,cast,adjust);
  const lines=linePanel(panel);
  const service=supplyPanel(panel,cast),unberth=departurePanel(panel,cast,line);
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
  const jet=box.querySelector('#jet499'),zero=box.querySelector('.berthAdjust button');
  const value=box.querySelector('.berthAdjust span'),label=box.querySelector('.berthAdjust label');
  let current=null,stickPress=null,turnPress=null;
  function setTurn(fraction){
    if(!current)return;
    const h=current.berthing;
    if(current.own.spec.joystick)demand(current,h?.x,h?.y,fraction);
    else demand(current,fraction);
  }
  jet.oninput=()=>setTurn(jet.valueAsNumber/100);
  box.querySelectorAll('input').forEach(bar=>{
    bar.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()};
  });
  zero.onclick=()=>setTurn(0);
  const details=box.querySelector('details'),summary=details.querySelector('summary');
  function fineControl(id,command){
    const bar=box.querySelector(id),row=bar.parentNode;
    const caption=row.querySelector('label'),val=row.querySelector('span'),neutral=row.querySelector('button');
    bar.oninput=()=>command(bar.valueAsNumber);
    neutral.onclick=()=>command(0);
    return (title,setting,text)=>{
      set(caption,title);set(val,text);
      const bounded=Math.max(+bar.min,Math.min(+bar.max,setting));
      if(bar.valueAsNumber!==bounded)bar.value=bounded;
      bar.setAttribute('aria-valuetext',text);
      neutral.setAttribute('aria-label',title+' 0');
    };
  }
  const adjustSpeed=fineControl('#creep499',engine),adjustHelm=fineControl('#helm499',helm);
  function release(press){
    if(!press)return;
    delete press.btn.dataset.pressed;
    if(press===stickPress){
      stickPress=null;
      knob.style.transform='';
      demand(current,0,0,current.berthing?.twist);
    }else if(press===turnPress){
      turnPress=null;
      setTurn(0);
    }
  }
  function reset(){
    if(!current)return;
    release(stickPress);release(turnPress);
    if(current.berthing?.x||current.berthing?.twist)demand(current);
  }
  function input(x,y){
    if(!current)return;
    const a=Math.max(1,Math.hypot(x,y));
    x/=a;y/=a;
    if(Math.abs(x)<.11)x=0;
    if(Math.abs(y)<.11)y=0;
    demand(current,x,y,current.berthing?.twist);
    knob.style.transform='translate('+x*107+'%,'+(-y*107)+'%)';
  }
  function steer(e){
    if(e.pointerId!==stickPress?.pointer)return;
    const r=stick.getBoundingClientRect();
    input((e.clientX-r.left-r.width/2)/(r.width*.36),(r.top+r.height/2-e.clientY)/(r.height*.36));
  }
  for(const btn of [stick,left,right]){
    const pressed=()=>btn===stick?stickPress:turnPress;
    btn.addEventListener('pointerdown',e=>{
      if(!current||pressed()||e.button!==0)return;
      e.preventDefault();btn.setPointerCapture(e.pointerId);btn.dataset.pressed='1';
      const press={pointer:e.pointerId,btn};
      if(btn===stick){stickPress=press;steer(e);}
      else{turnPress=press;setTurn(+btn.dataset.dir);}
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(k,e=>{
      const press=pressed();
      if(press?.btn===btn&&press.pointer===e.pointerId)release(press);
    });
    btn.addEventListener('keydown',e=>{
      const key=e.key,axis={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[key];
      if(!current||!(btn===stick?axis:key===' '||key==='Enter'))return;
      e.preventDefault();e.stopPropagation();
      if(pressed())return;
      btn.dataset.pressed='1';
      if(axis){stickPress={key,btn};input(...axis);}
      else{turnPress={key,btn};setTurn(+btn.dataset.dir);}
    });
    btn.addEventListener('keyup',e=>{if(e.key===pressed()?.key)release(pressed())});
    btn.addEventListener('blur',()=>{if(pressed()?.btn===btn)release(pressed())});
  }
  stick.addEventListener('pointermove',steer);
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  function placeControls(){
    if(panel.hidden&&box.hidden)return;
    const top=controlTop(),side=box.classList.contains('aside');
    if(!panel.hidden){
      const extra=!box.hidden&&!side?box.offsetHeight:0;
      const margin=tools?.offsetHeight&&!extra?5:17;
      const bottom=Math.round(innerHeight-top+extra+margin)+'px';
      if(panel.style.bottom!==bottom)panel.style.bottom=bottom;
    }
    if(!box.hidden){
      const chart=document.getElementById('chart');
      const bottom=Math.round(innerHeight-(side?Math.min(top,chart.getBoundingClientRect().top||top):top)+9)+'px';
      if(box.style.bottom!==bottom)box.style.bottom=bottom;
    }
  }
  // Opening a different tab can resize the dashboard between simulation frames.
  if(dash&&typeof ResizeObserver!=='undefined')new ResizeObserver(placeControls).observe(dash);
  const set=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  return function refresh(sim,tr,enabled){
    const hasGaps=readout(sim,tr,enabled);
    const working=sim.departure&&sim.departure.phase!=='clear';
    const show=enabled&&!working&&sim.own.spec.coastal499&&!sim.ended&&!sim.anchor&&(sim.berthFace||sim.ghostRaft?.phase==='approach')&&effect(sim.own.speed)>0;
    const cargo=cargoStatus(sim),stateNow=berthStatus(sim);
    const notice=messages[cargo==='ready'&&sim.mooring?.work&&workTime(sim)<32?'pending':cargo],secured=!!sim.mooring;
    const hard=stateNow==='hard',gap=sim.berthFace?.gap;
    const close=!hasGaps&&gap<18&&Math.abs(sim.own.speed)<2.1;
    const raft=(sim.mooring??sim.berthFace)?.edge?.raftId!=null;
    const approach=raft&&gap<=90?tr('目差し係留 · 船間距離は推定','Rafting · gaps estimated'):approachGuide(sim,tr);
    adjustable=enabled&&canAdjustAlongside(sim)?sim:null;
    panel.hidden=!enabled||sim.ended!=null||!(hard||notice||secured||close||approach||sim.departure||adjustable);
    moored=secured?sim:null;
    lines(sim,tr,set,!panel.hidden);
    const side=show&&innerWidth>=1000&&innerHeight>=620;
    if(!panel.hidden){
      const bits=[hard&&tr('強い接触・減速してください','Firm contact · slow down'),
        secured?(raft?tr('目差し係留 · ','Rafting · '):'')+workLabel(sim,tr):
          close?(raft?tr('船間 約 ','Between ~'):tr('岸壁まで 約 ','Quay ~'))+gap.toFixed(1)+' m':approach,
        notice&&tr(...notice)];
      panel.classList.toggle('warning',hard||!!cargo&&!['ready','pending'].includes(cargo));
      cast.hidden=!secured;set(cast,sim.mooring?.work?.release!=null?tr('即時解除','Release now'):tr('もやいを外す','Cast off'));
      const task=service(sim,tr,set);
      if(task)bits[1]=task+(secured?'':' · '+(gap??0).toFixed(1)+' m');
      adjust.hidden=!adjustable||!!task;
      if(!adjust.hidden){
        cast.hidden=true;
        set(adjust,sim.castOff?tr('自動係留を再開','Resume auto lines'):tr('手動で位置調整','Keep manoeuvring'));
        if(sim.castOff)bits[1]=tr('自動係留を保留中','Auto lines paused');
        else if(!secured&&!bits[1])bits[1]=tr('停船後に自動係留','Auto-moor when stopped');
      }
      const work=sim.mooring?.work,elapsed=workTime(sim);
      if(!task&&!sim.departure&&work?.guardTugs&&work.release==null&&elapsed>=5&&elapsed<32)
        bits.push(tr('操船休止・離岸選択まで','Held · unberth in ')+Math.ceil(32-elapsed)+tr('秒','s'));
      set(line,bits.filter(Boolean).join('　'));
      unberth(sim,tr,set);
      if(work?.manual){cast.hidden=true;adjust.hidden=true;}
    }
    gear.hidden=!sim.own.spec.coastal499||!!sim.ended||sim.atPark===true;
    if(!gear.hidden){
      set(mode,thrusterControls(sim.own.spec,tr));
      set(condition,thrusterCondition(sim,tr));
      gear.classList.toggle('ready',!!show);
    }
    if(current&&(sim!==current||!show)){reset();details.open=false;}
    current=show?sim:null;
    box.hidden=!show;
    if(!show)return placeControls();
    const joy=!!sim.own.spec.joystick;
    const state=berthStatus(sim);
    box.classList.toggle('aside',side);
    set(summary,tr('主機・舵の微調整','Fine engine & helm'));
    if(details.open){
      const kt=indicated(sim.own),deg=sim.own.helm;
      adjustSpeed(tr('主機','Eng'),kt,kt.toFixed(1)+' kt');
      adjustHelm(tr('舵角','Helm'),deg,(deg<0?tr('左','L '):deg>0?tr('右','R '):'')+Math.abs(deg)+'°');
    }
    box.classList.toggle('combined',joy);
    const h=sim.berthing;
    const pct=Math.round(100*((joy?h?.twist:h?.x)??0));
    const text=(pct<0?tr('左','L '):pct>0?tr('右','R '):'')+Math.abs(pct)+'%';
    set(label,joy?tr('回頭','Turn'):tr('船首','Bow'));
    if(jet.valueAsNumber!==pct)jet.value=pct;
    set(value,text);
    value.dataset.side=pct<0?'port':pct>0?'starboard':'neutral';
    jet.setAttribute('aria-valuetext',text);
    jet.title=tr('指示を保持・主機と舵はそのまま','Hold setting · keep engine and helm orders');
    zero.title=tr('スラスター指示を中立に戻す','Neutralize thruster order');
    zero.setAttribute('aria-label',zero.title);
    set(name,joy?tr('接岸スラスター・ジョイスティック','Docking joystick'):tr('船首スラスター','Bow thruster'));
    set(hint,tr('ボタンは長押し・バーは保持','Hold button · slider stays set'));
    stick.title=tr('左右で横移動・前後で微速','L/R crab · Up/down creep');
    stick.setAttribute('aria-label',stick.title);
    set(left,joy?tr('↶ 左回頭','↶ Port'):tr('◀ 船首 左','◀ Bow port'));
    set(right,joy?tr('右回頭 ↷','Stbd ↷'):tr('船首 右 ▶','Bow stbd ▶'));
    const tag={hard:tr('接触が強めです・減速を','Firm contact · Slow down'),
      touch:tr('防舷材に接触','Fender contact'),rest:tr('接岸・停止','Alongside · Stopped'),
      close:tr('岸壁まで 約','Quay ~')+Math.round(sim.berthFace?.gap??0)+' m'}[state];
    set(status,(sim.ghostRaft?tr('目差し接近','Coming alongside'):tag)+tr('  ·  推定','  ·  est.'));
    status.classList.toggle('warn',state==='hard');
    placeControls();
  };
}
