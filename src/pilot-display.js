import {world} from '#area-data';
import {bridgeGain} from './bridge-mix.js';
import {auditLabels,fieldKeys,routeReviews,rulesFor,statusText} from './regulatory-audit.js';
import {boardingFlagSource} from './passage-audit.js';
import {courseText} from './passage.js';
import {KNOT} from './units.js';
import {LIMIT} from './simulation.js';
import {limitText} from './passage-rules.js';
import {tugBlock} from './tug.js';
import {regions} from './world.js';
import {waterDimensions} from './harbour-space.js';
import {tokyoFairwayGuide} from './tokyo-fairways.js';

const explanation='※本来はここで水先人が乗船するため減速します。本シミュレーターでは乗船済みとして開始します';
const fieldsEn=['Speed','Compulsory pilotage','Traffic / VTS','Dimensions, draft & UKC','Boarding position'];
function element(parent,tag,text,cls){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}
function source(parent,url,text){
  const a=element(parent,'a',text);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
}
export function rulesButton(btn,mode,en,getEstimate){
  const r=rulesFor(mode);
  btn.textContent=(mode==='bayTokyo'?(en?'Channels · ':'航路図・'):'')+statusText(r,en)+'  ›';
  btn.dataset.review=r.status;
  btn.onclick=()=>{
    const d=element(document.body,'dialog','','portReview'),t=(j,e)=>en?e:j;
    d.setAttribute('aria-labelledby','reviewName');
    const header=element(d,'header');
    element(header,'b',t('法規の確認状況','Regulatory review')).id='reviewName';
    element(header,'button',t('閉じる','Close')).onclick=()=>d.close();
    if(mode==='bayTokyo')tokyoFairwayGuide(d,en);
    for(const a of routeReviews(mode)){
      element(d,'h2',a.name);
      element(d,'strong',statusText(a,en));
      if(a.extra)element(d,'p',a.extra);
      for(const [i,key] of [...fieldKeys,'signal','report'].entries()){
        const f=a.fields[key]??a[key];
        if(!f)continue;
        const row=element(d,'section');
        const title=element(row,'div');
        element(title,'b',en?(fieldsEn[i]??(key==='signal'?'Signals':'Reporting')):(auditLabels[key]??(key==='signal'?'行先信号':'事前通報')));
        if(!f.url){element(row,'small',t('未確認','Unverified'));continue;}
        element(title,'span',t('確認済み','Checked'));
        source(title,f.url,t('出典 ↗','Source ↗'));
        element(row,'p',f.note);
        for(const [j,url] of (f.sources??[]).entries())if(url!==f.url)source(row,url,t(' 関連資料 ',' Reference ')+(j+1)+' ↗ ');
        for(const alt of f.alternatives??[]){
          element(row,'p',alt.note);
          if(alt.url&&alt.url!==f.url)source(row,alt.url,t('出典 ↗','Source ↗'));
        }
      }
    }
    const physical=getEstimate?.(),dim=physical?.space??waterDimensions[mode];
    if(dim){
      element(d,'h3',t('入港の可否 · 物理的な推定','Physical fit · estimate'));
      if(physical?.message)element(d,'p',physical.message,physical.blocked?'difficult':'');
      const rows=[['depth','水深','Depth'],['width','水路幅','Width'],['basin','回頭径','Turning diameter']];
      for(const [k,j,e] of rows){
        const n=dim[k];
        element(d,'p',t(j,e)+'　'+(n==null?t('判定保留','Not assessed'):Number(n.toFixed(3))+' m'+(waterDimensions[mode]?.[k]!=null?'':t('（海岸線から推定）',' (model estimate)'))));
      }
      if(dim.url)source(d,dim.url,dim.note+' ↗');
      element(d,'p',t('収録した海岸線から参考線の横断幅と終点周辺の回頭余地を概算。潮位の個別補正はケアンズのみ。試算で問題がなくても安全な通航を保証しません。','Chart geometry is approximate. Only Cairns uses tide corrections here. Fit does not guarantee safe passage.'));
    }
    if(regions[mode]?.nz||['sunda','malacca','suva','portmoresby','honiara'].includes(mode)){
      const c=world[mode]?.credits;
      if(c){
        element(d,'h3',t('海岸・景観・航路の出典','Coast, scenery and routes'));
        for(const key of ['coast','database','elevation','ortho','route','geometry','equipment','aids','shoals'])
          if(c[key])element(d,'p',c[key]);
        const links={license:'OSM',source:'Mapzen',channelSource:'航路',tssSource:'TSS',aidsSource:'灯標',ngaLightsSource:'NGA',portSource:'港湾',equipmentSource:'岸壁設備',volcano:'火山'};
        for(const [key,label] of Object.entries(links))if(/^https:\/\//.test(c[key]))source(d,c[key],label+' ↗ ');
        for(const [label,url] of Object.entries(c.sources??{}))if(/^https:\/\//.test(url))source(d,url,label+' ↗ ');
      }
    }
    if(r.fields.boarding.verified){
      element(d,'h3',t('水先人の乗船','Pilot boarding'));
      element(d,'p',t('収録範囲内の対象船・入航開始時のみ。区間練習・出港・適合する乗船点がない場合は通常の開始位置です。助言は演習用です。','Inbound exercises with a suitable in-chart station only. Advice is simulated.'));
      element(d,'p',t(explanation,'Normally you slow here to embark a pilot. In this exercise the pilot is already on board.'));
      source(d,boardingFlagSource,t('国際信号旗 H · 水先人乗船中 ↗','International Code of Signals · H ↗'));
    }
    element(d,'p',t('各項目は記載範囲での確認です。未確認は制限なしを意味しません。実航海には使用不可。','Only the stated scopes were checked. Unverified does not imply unrestricted. Not for navigation.'));
    d.onclose=()=>d.remove();d.showModal();
  };
}

// Keep display state separate from navigation, replay, alerts and scoring.
// An event has to clear and recur. The cooldown is not a reminder timer.
const histories=new WeakMap();
const repeatDelay=300,displaySeconds=8;
export function pilotAdvice(sim,leg,en=false,level='minimal',wall=sim.time){
  if(!sim.pilotStation||sim.ended||sim.cover){
    histories.delete(sim);
    return '';
  }
  const now=sim.time,normal=level==='normal',b=sim.own;
  let h=histories.get(sim);
  if(!h||now<h.time){
    h={time:now,seen:new Map(),last:-Infinity,shown:-Infinity};
    histories.set(sim,h);
  }
  h.time=now;
  // At most one currently relevant cue. Never accumulate a backlog at speed.
  let event;
  if(sim.contactAlert){
    event=['traffic','接近船あり。最接近距離と避航の要否を確認。','Closing traffic. Check CPA and assess whether to manoeuvre.'];
  }
  const limit=sim.zone.limit?(sim.west?sim.west.speedLimit:LIMIT):null;
  const sog=!!sim.west?.limitSOG;
  // Announce an actual zone transition only, never repeat a speed order.
  if(!event&&limit>0&&h.limit!==undefined&&limit!==h.limit&&
      (normal||(sog?sim.sog:Math.abs(b.speed)/KNOT)>=limit-.5)){
    const value=limitText(sim.mode,limit);
    event=['speed:'+value+':'+sog,'ここからは'+(sog?'対地':'対水')+value+'以内に。',
      'Speed limit now '+value+(sog?' SOG.':' STW.')];
  }
  h.limit=limit;
  // Preview the bend, not each tiny change between surveyed points.
  if(!event&&leg?.next!=null&&leg.turnDistance!=null&&b.speed>0&&
     leg.turnDistance<=Math.max(2*b.spec.length,b.speed*(normal?120:90))){
    const turn=(leg.next-leg.current+540)%360-180;
    if(Math.abs(turn)>=(normal?3:8)){
      const next=courseText(leg.next)+' T';
      event=['turn:'+next,'まもなく'+(turn<0?'左':'右')+'へ変針。次の参考針路 '+next,
        'Bend to '+(turn<0?'port':'starboard')+' ahead. Next course '+next];
    }
  }
  const end=sim.west?.path?.at(-1);
  if(!event&&end&&regions[sim.mode]?.port&&!sim.tugs?.boats?.length&&
     Math.hypot(b.x-end.x,b.z-end.z)<b.spec.length*(normal?5:3)&&!tugBlock(sim)){
    event=['tugs','接岸前にタグボートの使用を検討してください。','Consider tug assistance before berthing.'];
  }
  // Existing safety banners take precedence. A separate message should
  // never obscure them or repeat a warning already on the bridge.
  const quiet=level==='none'||sim.over||sim.shallowWarning;
  // At high multipliers don't flicker through successive captions. The
  // warning instruments below operate independently of this reading time.
  const key=event?.[0],urgent=key==='traffic';
  if(quiet||wall-h.shown>=displaySeconds||h.active?.[0]==='traffic'&&!urgent)h.active=null;
  if(!event||quiet||now-(h.seen.get(key)??-Infinity)<repeatDelay)h.consumed=key;
  if(!quiet&&event&&key!==h.consumed&&(urgent||
     wall-h.shown>=displaySeconds&&now-h.last>=(normal?20:60))){
    h.active=event;
    h.consumed=key;
    h.seen.set(key,now);
    h.last=now;
    h.shown=wall;
  }
  return h.active?.[en?2:1]??'';
}

export function pilotPanel(){
  const $=id=>document.getElementById(id);
  const panel=element(document.body,'aside','','pilotCaption');
  panel.hidden=true;
  const head=element(panel,'b'),text=element(panel,'span'),status=$('pilotStatus');
  const level=$('pilotLevel'),voice=$('pilotVoice'),speech=window.speechSynthesis;
  const storageKey='uraga.pilot.advice';
  try{
    const saved=localStorage.getItem(storageKey);
    if(['minimal','normal','none'].includes(saved))level.value=saved;
  }catch{/* Settings can still be changed for this session. */}
  let last,language,utterance;
  const localVoice=()=>speech?.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(language?'en':'ja'));
  const cancel=()=>{
    if(utterance){utterance=null;speech.cancel();}
  };
  const sync=()=>{
    voice.disabled=level.value==='none'||!localVoice();
    if(voice.disabled)voice.checked=false;
    if(!voice.checked)cancel();
    if(level.value==='none')panel.hidden=true;
  };
  // Speech is explicit, local-only and never restored on a new page.
  voice.checked=false;
  voice.onchange=sync;
  level.onchange=()=>{
    try{localStorage.setItem(storageKey,level.value);}catch{}
    sync();
  };
  speech?.addEventListener('voiceschanged',sync);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  sync();
  const update=(sim,leg,en,estimate)=>{
    if(last!==sim||language!==en){
      cancel();
      last=sim;language=en;sync();
      rulesButton($('portAudit'),sim.scenario??sim.mode,en,()=>estimate(sim));
      status.hidden=!sim.pilotStation;
      if(!status.hidden){
        const label=(en?'H · Pilot aboard':'H旗　水先人乗船中')+(sim.pilotStation.estimated?(en?' · approx.':'（区域内・推定）'):'');
        head.textContent=status.textContent=label;
        status.title=en?'Pilot already aboard. Adjust advice in sound settings.':explanation+'。助言は音声設定で変更できます。';
      }
    }
    const advice=pilotAdvice(sim,leg,en,level.value,performance.now()/1000);
    if(!advice){panel.hidden=true;cancel();return;}
    if(!panel.hidden&&text.textContent===advice)return;
    cancel();
    panel.hidden=false;
    panel.dataset.topic=histories.get(sim)?.active?.[0]?.split(':')[0]??'';
    text.textContent=advice;
    if(!voice.checked||!bridgeGain('ambient')||document.hidden||speech?.speaking||speech?.pending||$('ambienceToggle').getAttribute('aria-pressed')==='true')return;
    const v=localVoice();
    if(!v)return;
    const u=new SpeechSynthesisUtterance(advice);
    u.voice=v;u.lang=v.lang;u.volume=bridgeGain('ambient')*Number($('ambienceVolume').value)/100;
    u.onend=u.onerror=()=>{if(utterance===u)utterance=null;};
    utterance=u;
    speech.speak(u);
  };
  update.cancel=cancel;
  return update;
}

