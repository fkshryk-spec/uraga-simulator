import {radioState,setRadioEnabled} from './radio.js';
import {timeFmt} from './coordinates.js';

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
      <strong id="radioChannel">CH 13</strong><button id="radioClose" type="button">×</button>
    </div>
    <div id="radioLog" role="log" aria-live="polite"></div>
    <div class="vhfFoot">
      <button type="button" id="radioReceive"></button>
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
  let sim,lang,logKey,lastId,checked=-Infinity,nextCaption=0,shownAt=0,pair;
  let enabled=true,voiceOn=false,voiceActive=false;
  const text=m=>english()?m.textEn:m.text;
  const who=m=>english()?m.speakerEn:m.speaker;
  const voice=(en=english())=>speech?.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().startsWith(en?'en':'ja'));
  function controls(){
    $('Title').textContent=tr('国際VHF　交信履歴','VHF · Ship traffic');
    $('Close').ariaLabel=tr('無線を閉じる','Close radio');
    $('Disclaimer').textContent=tr('模擬交信・外部への送受信なし','Simulated dialogue · No radio connection');
    $('Receive').setAttribute('aria-pressed',String(enabled));
    $('Receive').textContent=tr('受信','Receive')+(enabled?' ON':' OFF');
    const available=!!(voice()||voice(true));
    if(!available||!enabled)voiceOn=false;
    $('Voice').disabled=!available||!enabled;
    $('Voice').setAttribute('aria-pressed',String(voiceOn));
    $('Voice').textContent=!available?tr('端末音声なし','No local voice'):
      tr('読み上げ','Voice')+(voiceOn?' ON':' OFF');
  }
  function silence(){
    if(voiceActive)speech?.cancel();
    voiceActive=false;
  }
  function speak(messages){
    if(!voiceOn||voiceActive)return;
    for(const m of messages){
      const en=english()||m.international,v=voice(en);
      if(!v)continue;
      const u=new SpeechSynthesisUtterance(en?m.textEn:m.text);
      u.voice=v;u.lang=v.lang;u.rate=1;
      u.onend=u.onerror=()=>{voiceActive=speech.speaking||speech.pending;};
      voiceActive=true;speech.speak(u);
    }
  }
  $('Voice').onclick=()=>{voiceOn=!voiceOn;controls();if(!voiceOn)silence();};
  $('Receive').onclick=()=>{
    enabled=!enabled;setRadioEnabled(sim,enabled);
    if(!enabled){pair=null;subtitle.hidden=true;silence();}
    controls();
  };
  speech?.addEventListener('voiceschanged',controls);
  function place(){
    if(panel.hidden)return;
    const top=document.getElementById('training')?.getBoundingClientRect().top||70;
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
    panel.hidden=subtitle.hidden=true;
    document.body.classList.remove('vhfActive');
    openButton.setAttribute('aria-expanded','false');
    pair=null;
  }
  function reset(){
    close();silence();
    sim=getSim();if(sim)setRadioEnabled(sim,enabled);
    checked=-Infinity;logKey=lastId=undefined;nextCaption=0;
    delete subtitle.dataset.key;log.replaceChildren();
  }
  function paintLog(messages){
    const list=document.createDocumentFragment();
    for(const m of messages){
      const row=document.createElement('div'),head=document.createElement('b'),body=document.createElement('span');
      if(m.id%2===0)row.className='vhfReply';
      const clock=timeFmt.format((sim.epoch||0)+1000*m.time);
      head.textContent=clock+' · CH '+m.channel+' · '+who(m)+'\n';
      body.textContent=text(m);
      row.append(head,body);
      if(m.international&&!english()){
        const en=document.createElement('em');en.lang='en';en.textContent=m.textEn;row.append(en);
      }
      list.append(row);
    }
    if(!messages.length)list.append(tr('交信履歴はありません','No messages yet'));
    log.replaceChildren(list);
    bottom();requestAnimationFrame(bottom);
  }
  function caption(now){
    if(!pair||now-shownAt>=14000||!panel.hidden){subtitle.hidden=true;pair=null;return;}
    const msg=pair[now-shownAt<7000?0:1];
    const key=msg.id+'-'+english();
    if(subtitle.dataset.key!==key){
      subtitle.dataset.key=key;
      const header=document.createElement('span'),ch=document.createElement('b'),participants=document.createElement('span');
      ch.textContent='CH '+msg.channel;
      participants.textContent=who(msg)+'  →  '+(english()?msg.recipientEn:msg.recipient);
      header.append(ch,participants);
      const primary=document.createElement('strong');
      primary.textContent=english()?msg.bodyEn:msg.body;
      subtitle.replaceChildren(header,primary);
      if(msg.international&&!english()){
        const en=document.createElement('em');en.lang='en';en.textContent=msg.bodyEn;subtitle.append(en);
      }
      subtitle.title=tr('国際VHFの交信履歴を開く','Open VHF log');
    }
    // Keep both lines just above the actual instrument panel, including folded layouts.
    const deck=document.getElementById('dash').getBoundingClientRect();
    let limit=deck.top;
    if(innerWidth<=680){
      for(const id of ['chart','views','rate']){
        const panel=document.getElementById(id).getBoundingClientRect();
        if(panel.height)limit=Math.min(limit,panel.top);
      }
    }
    subtitle.style.bottom=Math.max(12,innerHeight-limit+8)+'px';
    subtitle.hidden=false;
  }
  function update(){
    const now=performance.now(),s=getSim();
    if(!s||s.ended||document.body.classList.contains('launching')){
      if(!panel.hidden||!subtitle.hidden||voiceActive){close();silence();}
      return;
    }
    if(s!==sim)reset();
    if(now-checked<200)return;
    checked=now;
    if(lang!==english()){lang=english();silence();controls();}
    const {messages}=radioState(sim),id=messages.at(-1)?.id;
    if(lastId!==id){
      lastId=id;
      if(enabled&&messages.length>=2&&now>=nextCaption){
        pair=messages.slice(-2);shownAt=now;
        // At high time scales keep the whole log but never queue hours of speech.
        nextCaption=now+18000;speak(pair);
      }
    }
    caption(now);
    if(panel.hidden)return;
    const key=lang+'-'+lastId;
    if(logKey!==key){paintLog(messages);logKey=key;}
  }
  function open(){
    if(getSim()!==sim)reset();
    panel.hidden=false;subtitle.hidden=true;
    document.body.classList.add('vhfActive');
    openButton.setAttribute('aria-expanded','true');
    logKey=undefined;checked=-Infinity;
    place();controls();update();
  }
  openButton.onclick=()=>panel.hidden?open():close();
  $('Close').onclick=close;
  subtitle.onclick=open;
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
  return {reset,update,isOpen:()=>!panel.hidden,close};
}
