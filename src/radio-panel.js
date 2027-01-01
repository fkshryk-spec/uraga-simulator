import {bridgeGain} from './bridge-mix.js';
import {radioState,setRadioEnabled,stillRelevant,martisMenu,martisRequest} from './radio.js';
import {timeFmt} from './coordinates.js';
import {shipClock} from './feeds.js';

const topics={
  martis:['東京マーチス・模擬','Tokyo MARTIS · simulation'],gate:['入域線・履歴のみ','Entry line · log only'],
  course:['進行方向','Direction'],limit:['案内・制限区間（履歴のみ）','Speed zone · log only'],
  speed:['速力','Speed'],traffic:['他船接近','Traffic']
};
export function setupRadio({getSim,english}){
  const tr=(ja,en)=>english()?en:ja;
  const $=name=>document.getElementById('radio'+name);
  const openButton=$('Open');
  const panel=document.createElement('section');
  panel.id='radioPanel';
  panel.className='panel';panel.hidden=true;
  panel.setAttribute('aria-labelledby','radioTitle');
  panel.innerHTML=`
    <div class="vhfTop">
      <b id="radioTitle"></b>
      <button type="button" id="radioReceive"></button>
      <button type="button" id="radioClose">×</button>
    </div>
    <div id="radioMartis" hidden>
      <div id="radioSector"></div>
      <div id="radioActions">
        <button type="button" id="radioCall16"></button>
        <button type="button" id="radioCall13"></button>
        <button type="button" id="radioInfo"></button>
        <button type="button" id="radioEntry"></button>
        <button type="button" id="radioAis"></button>
        <button type="button" id="radioEnd"></button>
      </div>
    </div>
    <div id="radioLog" role="log" aria-live="polite"></div>
    <div class="vhfFoot">
      <button type="button" id="radioCaptions"></button>
      <button type="button" id="radioVoice"></button>
    </div>
    <small id="radioDisclaimer"></small>`;
  const subtitle=document.createElement('button');
  subtitle.type='button';subtitle.id='radioSubtitle';subtitle.hidden=true;
  subtitle.setAttribute('aria-live','polite');
  document.body.append(panel,subtitle);
  openButton.setAttribute('aria-controls',panel.id);
  openButton.setAttribute('aria-expanded','false');
  const log=$('Log'),speech=window.speechSynthesis;
  let sim,lang,logKey,lastId,checked=-Infinity,nextCaption=0,shownAt=0,shown;
  let enabled=true,captions=false,voiceOn=false,voiceActive=false;
  // Only restore an explicit caption opt-in. Speech always starts muted.
  try{
    enabled=localStorage.getItem('uraga.vhf.receive')!=='off';
    captions=localStorage.getItem('uraga.vhf.captions')==='on';
  }catch{}
  const save=(key,value)=>{
    try{localStorage.setItem('uraga.vhf.'+key,value?'on':'off');}catch{}
  };
  const text=m=>english()?m.textEn:m.text;
  const topic=m=>tr(...topics[m.kind]);
  let stationKey='';
  function station(){
    const m=enabled&&sim&&martisMenu(sim);
    const key=m?[english(),m.id,m.connected,m.ais,m.crossing,m.report].join('/'):'';
    if(key===stationKey)return;
    stationKey=key;
    $('Martis').hidden=!m;
    if(!m)return;
    $('Sector').textContent=tr('東京マーチス（模擬）','Tokyo MARTIS (sim)')+' · '+tr(...m.label)+(m.connected?' · CH14':'');
    for(const n of ['16','13']){
      $('Call'+n).hidden=m.connected;
      $('Call'+n).textContent='CH'+n+tr(' 呼出',' call');
    }
    $('Info').hidden=$('End').hidden=!m.connected;
    $('Info').textContent=tr('航行情報','Traffic info');
    $('End').textContent=tr('交信終了','End call');
    $('Entry').hidden=!m.connected||!m.report||m.ais;
    $('Entry').textContent=m.crossing?tr('入域通報','Entry report'):tr('入域通報例','Report example');
    $('Ais').hidden=!m.report;
    toggle('Ais',tr('適正AIS想定','Assume valid AIS'),m.ais);
  }
  for(const [id,op] of Object.entries({Call16:'call16',Call13:'call13',Info:'info',Entry:'entry',Ais:'ais',End:'end'})){
    $(id).onclick=()=>{
      if(!sim||sim!==getSim()||panel.hidden||!enabled)return;
      martisRequest(sim,op);checked=-Infinity;update();
    };
  }
  const voice=()=>speech?.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().startsWith(english()?'en':'ja'));
  function toggle(name,label,value){
    const btn=$(name);
    btn.setAttribute('aria-pressed',String(value));
    btn.textContent=label+(value?' ON':' OFF');
  }
  function controls(){
    $('Title').textContent=tr('国際VHF','VHF radio');
    $('Close').ariaLabel=tr('無線を閉じる','Close radio');
    $('Disclaimer').textContent=tr('自船向け模擬情報。外部通信・相手船との合意なし。','Simulated notices only. No transmission or passing agreement.');
    toggle('Receive',tr('受信','Receive'),enabled);
    $('Captions').disabled=!enabled;
    toggle('Captions',tr('字幕','Subtitles'),enabled&&captions);
    const available=!!voice();
    if(!available||!enabled){voiceOn=false;silence();}
    $('Voice').disabled=!available||!enabled;
    toggle('Voice',tr('音声','Voice'),voiceOn);
    $('Voice').title=available?'':tr('この端末に日本語の読み上げ音声がありません','No English voice on this device');
  }
  function silence(){
    if(voiceActive)speech?.cancel();
    voiceActive=false;
  }
  function speak(msg){
    if(!voiceOn||!bridgeGain('voice')||voiceActive||speech?.speaking||speech?.pending)return;
    const v=voice();
    if(!v)return;
    const u=new SpeechSynthesisUtterance(text(msg));
    u.voice=v;u.lang=v.lang;u.rate=1;u.volume=bridgeGain('voice');
    u.onend=u.onerror=()=>{voiceActive=false;};
    voiceActive=true;speech.speak(u);
  }
  function clearCaption(){
    shown=null;subtitle.hidden=true;
  }
  $('Voice').onclick=()=>{voiceOn=!voiceOn;controls();if(!voiceOn)silence();};
  $('Captions').onclick=()=>{
    captions=!captions;save('captions',captions);
    if(!captions)clearCaption();
    controls();
  };
  $('Receive').onclick=()=>{
    enabled=!enabled;save('receive',enabled);setRadioEnabled(sim,enabled);
    if(!enabled)clearCaption();
    controls();station();
  };
  speech?.addEventListener('voiceschanged',controls);
  function place(){
    if(panel.hidden)return;
    let top=document.getElementById('training')?.getBoundingClientRect().top||70;
    // Portrait devices place the pilot and clearance warning over the VHF
    // call buttons. Keep both controls usable rather than burying an alert.
    const rect=panel.getBoundingClientRect();
    for(const id of ['apControl','spanWarning']){
      const box=document.getElementById(id)?.getBoundingClientRect();
      if(box?.height&&box.left<rect.right&&box.right>rect.left)top=Math.max(top,box.bottom+5);
    }
    const dash=document.getElementById('dash')?.getBoundingClientRect();
    const limit=innerHeight<520&&dash?.left>170?innerHeight-8:Math.min(innerHeight-8,(dash?.top||innerHeight)-7);
    panel.style.top=top+'px';
    panel.style.maxHeight=Math.max(155,Math.min(innerHeight-top-6,limit-top))+'px';
  }
  function bottom(){
    if(!panel.hidden)log.scrollTop=log.scrollHeight;
  }
  window.addEventListener('resize',()=>{place();bottom();});
  function close(){
    panel.hidden=true;clearCaption();
    document.body.classList.remove('vhfActive');
    openButton.setAttribute('aria-expanded','false');
  }
  function reset(){
    close();silence();
    sim=getSim();if(sim)setRadioEnabled(sim,enabled);
    checked=-Infinity;logKey=undefined;nextCaption=0;
    // Restored messages belong to the log only.
    lastId=sim&&radioState(sim).messages.at(-1)?.id;
    delete subtitle.dataset.key;log.replaceChildren();
  }
  function paintLog(messages){
    const list=document.createDocumentFragment();
    for(const m of messages){
      const row=document.createElement('div'),head=document.createElement('b'),body=document.createElement('span');
      const epoch=(sim.epoch||0)+1000*m.time;
      const clock=sim.west?.route?.chart?shipClock(epoch,sim.mode).slice(-8):timeFmt.format(epoch);
      head.textContent=clock+'　'+topic(m);
      body.textContent=text(m);
      row.append(head,body);
      list.append(row);
    }
    if(!messages.length)list.append(tr('航路・速力・他船接近の情報があると、ここに表示します。','Route, speed and nearby traffic notices will appear here.'));
    log.replaceChildren(list);
    bottom();requestAnimationFrame(bottom);
  }
  function caption(now){
    if(!shown)return;
    if(now-shownAt>=8000||!panel.hidden||!stillRelevant(sim,shown)){
      clearCaption();return;
    }
    const key=shown.id+'-'+english();
    if(subtitle.dataset.key!==key){
      subtitle.dataset.key=key;
      subtitle.dataset.topic=shown.kind;
      const header=document.createElement('span'),ch=document.createElement('b');
      ch.textContent=tr('模擬VHF','Simulated VHF');
      header.append(ch,topic(shown));
      const primary=document.createElement('strong');
      primary.textContent=text(shown);
      subtitle.replaceChildren(header,primary);
      subtitle.title=tr('国際VHFの履歴と設定を開く','Open VHF notices and settings');
    }
    const deck=document.getElementById('dash').getBoundingClientRect();
    let limit=deck.top;
    if(innerWidth<=680){
      for(const id of ['chart','views','rate']){
        const rect=document.getElementById(id).getBoundingClientRect();
        if(rect.height)limit=Math.min(limit,rect.top);
      }
    }
    subtitle.style.bottom=Math.max(12,innerHeight-limit+8)+'px';
    subtitle.hidden=false;
  }
  function update(){
    const now=performance.now(),s=getSim();
    openButton.hidden=!!s?.own?.spec?.cutter;
    if(!s||s.own?.spec?.cutter||s.ended||document.body.classList.contains('launching')){
      if(!panel.hidden||!subtitle.hidden||voiceActive){close();silence();}
      return;
    }
    if(s!==sim)reset();
    if(now-checked<200)return;
    checked=now;
    if(lang!==english()){lang=english();silence();controls();}
    const {messages}=radioState(sim),msg=messages.at(-1);
    if(lastId!==msg?.id){
      lastId=msg?.id;
      // At high time scales keep the log, never queue old speech or captions.
      if(enabled&&msg&&now>=nextCaption&&stillRelevant(sim,msg)&&
          !document.body.matches('.watching,.clean,.parked,.navChartOpen,.chartOnly')){
        if(captions&&panel.hidden){shown=msg;shownAt=now;}
        nextCaption=now+12000;speak(msg);
      }
    }
    caption(now);
    if(panel.hidden)return;
    if(innerWidth<=850)place();
    station();
    const key=lang+'-'+lastId;
    if(logKey!==key){paintLog(messages);logKey=key;}
  }
  function open(){
    if(getSim()?.own?.spec?.cutter)return;
    if(getSim()!==sim)reset();
    panel.hidden=false;clearCaption();
    document.body.classList.add('vhfActive');
    openButton.setAttribute('aria-expanded','true');
    logKey=undefined;checked=-Infinity;
    place();controls();update();
  }
  openButton.onclick=()=>panel.hidden?open():close();
  $('Close').onclick=close;
  subtitle.onclick=open;
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
  return {reset,update,silence,isOpen:()=>!panel.hidden,close};
}
