import {createWatch} from './sound-watch.js';
import {signalContext,stopHorns} from './whistle.js';
import {issueHorn} from './bridge.js';
import {bridgeGain,updateBridgeMix} from './bridge-mix.js';
import {alarms,priorities,patterns,makeEffects,telegraphCue,telegraphTime} from './bridge-effects.js';

const key='uraga.bridgeAudio.v1';
const defaults={enabled:true,volume:32,telegraph:true,telegraphLevel:75,auto:false,whistle:true,alarm:true,
  call:true,watch:false,watchMinutes:3,ambient:true,ambientLevel:22,foilTurbine:true,foilJet:true};
const minutes=[3,6,9,12];
export function soundOptions(stored){
  const settings={...defaults};
  for(const [k,v] of Object.entries(defaults)){
    if(typeof v==='boolean'&&typeof stored?.[k]==='boolean')settings[k]=stored[k];
  }
  for(const k of ['volume','ambientLevel','telegraphLevel']){
    if(Number.isFinite(stored?.[k]))settings[k]=Math.max(0,Math.min(100,Math.round(stored[k])));
  }
  if(minutes.includes(stored?.watchMinutes))settings.watchMinutes=stored.watchMinutes;
  return settings;
}
function load(){
  try{return soundOptions(JSON.parse(localStorage.getItem(key)));}catch{return soundOptions();}
}
const sections={
  telegraph:['機関テレグラフ','Engine telegraph'],whistle:['汽笛・号鐘','Whistle & bell'],
  alarm:['船橋警報','Bridge alerts'],call:['呼出','Calls'],
  watch:['当直警報','Watch alarm'],ambient:['環境音','Ambience'],
  foilTurbine:['水中翼船・タービン','Jetfoil · turbines'],foilJet:['水中翼船・噴射','Jetfoil · waterjets']
};
const calls={phone:['電話','Telephone'],call:['機関室呼出','Engine room']};
const watchNames=[['当直確認','Watch check'],['船橋','Bridge'],['船長など','Master / backup'],['他の要員','Further crew']];
const title=['船橋の音','Bridge sounds'];
const idFor=k=>'bridge'+k[0].toUpperCase()+k.slice(1);
const hornNames={...patterns,bell:['錨泊・号鐘','Anchor bell']};
const $=id=>document.getElementById(id);

// Compare ordered power, never shaft response, actual speed or RPM.
export function engineBell(){
  let last,port,starboard,pending=null;
  return (sim,running,includeAuto=false,now=performance.now(),manual=false)=>{
    const b=sim?.own;
    if(!b){last=null;pending=null;return false;}
    const auto=!manual&&!!(sim.automatic||sim.ocean?.pilot||sim.visit?.auto);
    const o=b.docking?.order;
    const order=b.pivot||b.throttle||0;
    const left=o?.port??o?.main??order;
    const right=o?.starboard??o?.pod??o?.main??(b.pivot?-b.pivot:order);
    const baseline=last!==b||!running||(auto&&!includeAuto);
    const changed=left!==port||right!==starboard;
    last=b;port=left;starboard=right;
    if(baseline||!auto){
      pending=null;
      return !baseline&&changed;
    }
    // Automatic controllers ramp a command over many updates. Announce
    // only a settled change, and cancel it on takeover or pause.
    if(changed)pending=now+240;
    if(pending===null||now<pending)return false;
    pending=null;
    return true;
  };
}

export function setupBridgeSounds({getSim,english}){
  const options=load(),step=createWatch(),changed=engineBell(),effects=makeEffects();
  const ambient=$('ambiencePanel'),slider=$('ambienceVolume'),mute=$('ambienceToggle');
  const quick=document.createElement('button');
  quick.id='bridgeMasterQuick';quick.type='button';
  quick.onclick=()=>$('bridgeSoundsEnable').click();
  ambient.prepend(quick);
  const open=document.createElement('button');
  open.id='bridgeSoundsOpen';open.type='button';open.setAttribute('aria-controls','bridgeSoundsPanel');
  open.setAttribute('aria-expanded','false');
  $('ambienceStatus').after(open);
  const panel=document.createElement('section'),alert=document.createElement('section');
  panel.id='bridgeSoundsPanel';panel.className='panel';panel.hidden=true;
  panel.setAttribute('aria-labelledby','bridgeSoundsTitle');
  alert.id='bridgeAlert';alert.className='panel';alert.setAttribute('aria-live','polite');alert.hidden=true;
  document.body.append(panel,alert);
  let en,owner,timer,previewWatch=false,activeWatch=-1,activeAlert='',expires=0,watchTimer;
  let message='',paused=true,orderTimer;
  const metric=$('engineMetric');
  const tr=(a,b)=>en?b:a;
  const label=a=>tr(a[0],a[1]);
  function save(){
    try{localStorage.setItem(key,JSON.stringify(options));}
    catch{status(tr('保存不可・この画面でのみ有効','Storage unavailable · this session only'));}
  }
  function status(text){
    message=text;
    $('bridgeSoundStatus').textContent=text;
  }
  function haltHorn(){
    clearTimeout(timer);timer=null;
    stopHorns();
  }
  function halt(){
    haltHorn();effects.stop();
    clearTimeout(orderTimer);
    metric.classList.remove('orderPending');
  }
  function order(sim,running,manual=false){
    if(sim?.own?.spec?.cutter)return;
    const live=running&&!document.hidden&&!sim.ended;
    if(!changed(sim,live,options.auto&&options.telegraph&&bridgeGain('telegraph')>0,performance.now(),manual))return;
    const code=telegraphCue(sim.own.spec);
    // Brief automatic acknowledgement, never contingent on audio permission.
    clearTimeout(orderTimer);
    metric.classList.add('orderPending');
    orderTimer=setTimeout(()=>metric.classList.remove('orderPending'),1000*telegraphTime(code));
    if(!options.telegraph)return;
    const ok=effects.play('telegraph',code);
    status(label(sections.telegraph)+(ok?'':tr(' · 消音中または再生不可',' · Muted or unavailable')));
  }
  function draw(){
    en=!!english();open.textContent=label(title)+' ›';
    const check=(id,k,name)=>'<label><input type="checkbox" autocomplete="off" id="'+id+'" data-mix="'+k+'"'+(options[k]?' checked':'')+'><span>'+name+'</span></label>';
    const button=(code,name)=>'<button type="button" data-bridge-sound="'+code+'">'+name+'</button>';
    const group=(name,content)=>'<div class="bsGroup"><h3>'+name+'</h3><div class="bsKeys">'+content+'</div></div>';
    const buttons=rows=>Object.entries(rows).map(([k,v])=>button(k,label(v))).join('');
    panel.innerHTML=`
      <div class="bsTop"><h2 id="bridgeSoundsTitle">${label(title)}</h2>
      <button type="button" id="bridgeSoundsClose">${tr('閉じる','Close')}</button></div>
      <div class="bsMaster">${check('bridgeSoundsEnable','enabled',tr('全体','Master'))}
      <input id="bridgeSoundsVolume" aria-label="${tr('全体音量','Master volume')}" type="range" min="0" max="100" value="${options.volume}">
      <output id="bridgeSoundLevel" for="bridgeSoundsVolume">${options.volume}%</output></div>
      <div class="bsEngine">
        <div class="bsSwitch">${check('bridgeTelegraph','telegraph',label(sections.telegraph))}
        ${button('telegraph',tr('試聴','Preview'))}</div>
        <div class="bsLevel"><label for="bridgeTelegraphLevel">${tr('ブザー音量','Buzzer level')}</label>
        <input type="range" id="bridgeTelegraphLevel" min="0" max="100" value="${options.telegraphLevel}">
        <output id="bridgeTelegraphValue" for="bridgeTelegraphLevel">${options.telegraphLevel}%</output></div>
        <div class="bsAuto">${check('bridgeAuto','auto',tr('自動操舵の機関指令でも鳴らす','Include autopilot engine orders'))}</div>
        <p id="bridgeBellNote"></p>
      </div>
      <div class="bsOptions">${Object.entries(sections).filter(([k])=>k!=='telegraph').map(([k,a])=>check(idFor(k),k,label(a))).join('')}</div>
      <div class="bsWatch"><label for="bridgeWatchMinutes">${tr('無操作','Idle')}</label>
      <select id="bridgeWatchMinutes">${minutes.map(n=>'<option value="'+n+'"'+(n===options.watchMinutes?' selected':'')+'>'+n+tr(' 分',' min')+'</option>').join('')}</select>
      <button id="bridgeWatchReset" type="button">${tr('当直確認','Reset watch')}</button></div>
      <div class="bsStatus"><output id="bridgeSoundStatus" aria-live="polite"></output>
      <button id="bridgeSoundsStop" type="button">${tr('音を停止','Stop cue')}</button></div>
      ${group(tr('汽笛・号鐘を鳴らす','Sound whistle or bell'),buttons(hornNames))}
      <p>${tr('短音1秒・長音4.2秒。霧中信号と号鐘は1組ずつ。100m以上の船では号鐘の後にどらを鳴らします。','Short 1 s · prolonged 4.2 s. One group per tap. Ships of 100 m or more add a gong after the bell.')}</p>
      ${group(tr('呼出','Calls'),buttons(calls))}
      ${group(tr('船橋警報の試聴','Preview bridge alerts'),buttons(alarms))}
      <p>${tr('注意は通常無音。補助音は試聴時だけです。異常の試聴で故障は発生しません。','Cautions are normally silent. Optional cue for preview only. Tests do not trigger faults.')}</p>
      ${group(tr('当直警報の試聴','Preview watch alarm'),watchNames.slice(1).map((a,i)=>button('watch'+(i+1),(i+1)+' · '+label(a))).join(''))}
      <p>${tr('当直は実時間。無操作が続くと画面表示、15秒後、30秒後、120秒後に段階音。すべて端末内の合成音です。','Real time. A visual watch check is followed by sounds after 15, 30 and 120 seconds. All sounds are simulated locally.')}</p>`;
    describeBell();
    levels();
    status(message||tr('音量は控えめに','Start at low volume'));
    showAlert();
  }
  function describeBell(){
    const ferry=telegraphCue(getSim()?.own?.spec)==='ferryBell';
    $('bridgeBellNote').textContent=(ferry?tr('フェリー用','Ferry'):tr('一般用','Standard'))+
      tr('の合成音。発令から応答までを短い1音で表現します。',' synthesized buzzer. One short sound simulates order and reply.');
  }
  function showAlert(){
    const watch=activeWatch>=0,code=activeAlert;
    alert.hidden=!watch&&!code;
    if(alert.hidden)return;
    alert.dataset.severity=code?alarms[code][2]:watch&&activeWatch?'alarm':'caution';
    const lines=[];
    if(code)lines.push(label(priorities[alarms[code][2]])+' · '+label(alarms[code]));
    if(watch)lines.push(label(sections.watch)+' '+activeWatch+' · '+label(watchNames[activeWatch]));
    alert.innerHTML='<span>'+lines.join('<br>')+'</span><button type="button" id="bridgeAlertAck">'+tr('確認','Acknowledge')+'</button>';
  }
  function clearWatch(){
    activeWatch=-1;effects.stop('watch');clearTimeout(watchTimer);previewWatch=false;showAlert();
  }
  function notify(code,stage,preview=false){
    let text,kind,tone;
    if(code==='watch'){
      if(stage<0){clearWatch();return;}
      clearTimeout(watchTimer);activeWatch=stage;previewWatch=preview;
      kind='watch';tone='watch'+stage;
      text=label(sections.watch)+' '+stage+' · '+label(watchNames[stage]);
      if(preview)watchTimer=setTimeout(clearWatch,4600);
    }else{
      activeAlert=code;expires=performance.now()+6500;
      kind='alarm';tone=alarms[code][2];
      text=label(priorities[tone])+' · '+label(alarms[code]);
    }
    const audible=code==='watch'?stage>0:tone!=='caution'||preview;
    const played=audible&&effects.play(preview&&kind==='watch'?'preview':kind,tone);
    const prefix=preview?tr('試聴 · ','Preview · '):'';
    status(prefix+text+(audible&&!played?tr(' · 無音',' · Silent'):''));
    showAlert();
  }
  function acknowledge(){
    step.reset();clearWatch();activeAlert='';
    effects.stop('alarm');effects.stop('preview');showAlert();
    status(tr('確認しました','Acknowledged'));
  }
  function close(){
    panel.hidden=true;open.setAttribute('aria-expanded','false');
  }
  function levels(){
    quick.textContent=tr('音全体','Master sound')+' · '+(options.enabled?tr('入','On'):tr('切','Off'));
    quick.setAttribute('aria-pressed',String(options.enabled));
    $('ambienceOpen').classList.toggle('mixMuted',!options.enabled||!options.volume);
    for(const id of ['bridgeSoundsVolume','bridgeTelegraphLevel']){
      const input=$(id);
      input.style.setProperty('--level',input.value+'%');
      input.setAttribute('aria-valuetext',input.value+'%');
    }
  }
  function mix(){
    levels();
    updateBridgeMix(options);
    if(!bridgeGain('whistle'))haltHorn();
    for(const k of ['call','telegraph','alarm','watch','whistle','preview'])if(!bridgeGain(k))effects.stop(k);
    if(!options.watch&&!previewWatch)step.reset();
  }
  function manual(code){
    const sim=getSim();
    if(!sim?.own||sim.ended)return;
    signalContext();
    effects.stop('preview');
    if(alarms[code])return notify(code,0,true);
    if(code.startsWith('watch'))return notify('watch',Number(code.slice(-1)),true);
    const name=label(hornNames[code]??calls[code]??sections.telegraph);
    const result=ok=>status(name+(ok?'':tr(' · 消音中または再生不可',' · Muted or unavailable')));
    if(hornNames[code]){
      haltHorn();effects.stop('whistle');
      if(code==='bell')return result(effects.play('whistle',sim.own.spec.length>=100?'bellGong':'bell'));
      const blasts=patterns[code][2];
      function play(i){
        if(document.hidden||getSim()!==sim||sim.ended||sim.own!==owner&&owner)return;
        const seconds=blasts[i];
        const {played}=issueHorn(sim,seconds);
        status(name+' · '+(i+1)+'/'+blasts.length+(played?'':tr(' · 無音',' · Silent')));
        if(i+1<blasts.length)timer=setTimeout(()=>play(i+1),(seconds+(code==='fogStopped'?2:.38))*1000);
      }
      return play(0);
    }
    result(code==='telegraph'?effects.play('telegraph',telegraphCue(sim.own.spec)):effects.play('call',code));
  }
  function ambientChanged(){
    options.ambient=mute.getAttribute('aria-pressed')!=='true';
    options.ambientLevel=+slider.value;
    $('bridgeAmbient').checked=options.ambient;
    mix();save();
  }
  function syncAmbient(){
    if(options.ambient===(mute.getAttribute('aria-pressed')==='true'))mute.click();
  }
  draw();mix();
  if(+slider.value!==options.ambientLevel){
    const desired=options.ambient;
    slider.value=String(options.ambientLevel);slider.dispatchEvent(new Event('input'));
    options.ambient=desired;
  }
  syncAmbient();
  mute.addEventListener('click',ambientChanged);
  slider.addEventListener('input',ambientChanged);
  $('launchSound').addEventListener('change',ambientChanged);
  open.onclick=()=>{
    describeBell();
    ambient.hidden=true;$('ambienceOpen').setAttribute('aria-expanded','false');
    open.setAttribute('aria-expanded','true');panel.hidden=false;
    panel.scrollTop=0;
    signalContext();
  };
  panel.addEventListener('input',e=>{
    const bell=e.target.id==='bridgeTelegraphLevel';
    if(!bell&&e.target.id!=='bridgeSoundsVolume')return;
    options[bell?'telegraphLevel':'volume']=Number(e.target.value);
    $(bell?'bridgeTelegraphValue':'bridgeSoundLevel').textContent=e.target.value+'%';
    mix();save();
  });
  panel.addEventListener('change',e=>{
    const target=e.target,k=target.dataset.mix;
    if(k){
      options[k]=target.checked;
      if(k==='ambient')syncAmbient();
      if(k==='watch'){step.reset();clearWatch();}
      if(target.checked)signalContext();
    }else if(target.id==='bridgeWatchMinutes'){
      options.watchMinutes=Number(target.value);
      step.reset();clearWatch();
    }else return;
    mix();save();
  });
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='bridgeSoundsClose')close();
    else if(b.id==='bridgeWatchReset')acknowledge();
    else if(b.id==='bridgeSoundsStop'){halt();status(tr('停止','Stopped'));}
    else if(b.dataset.bridgeSound)manual(b.dataset.bridgeSound);
  });
  alert.addEventListener('click',acknowledge);
  panel.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden&&!panel.contains(e.target)&&!alert.contains(e.target))close();
    if(e.target.closest?.('#hornLong,#hornShort'))clearTimeout(timer);
  },true);
  document.addEventListener('keydown',e=>{if(e.code==='KeyB')clearTimeout(timer);},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
  window.addEventListener('pagehide',halt);
  return {order,leave(){
    halt();close();clearWatch();step.reset();activeAlert='';showAlert();
    changed(null,false);owner=null;paused=true;
  },update(sim,dtSec,running){
    if(en!==!!english()){message='';draw();}
    if(owner!==sim?.own){
      owner=sim?.own;halt();step.reset();activeAlert='';clearWatch();close();
    }
    const active=!!running&&!document.hidden&&!sim?.ended&&!sim?.own?.spec?.cutter;
    if(paused!==!active){paused=!active;if(paused)halt();}
    if(activeAlert&&performance.now()>=expires){activeAlert='';showAlert();}
    order(sim,active);
    step(sim,dtSec,active,options,notify);
  }};
}
