import {LONG_BLAST,soundHorn,stopHorns} from './whistle.js';
import {overtakingSignals,routeSignalTable,signalAreas} from './route-signal-table.js';
import {inTeachingArea,selfIntent} from './route-signal-plan.js';
import {paintHoist} from './route-flag-paint.js';
import {reportPanel} from './vts-reports.js';
import {jpReporting} from './jp-route-audit.js';

export function flagText(flags,en=false){
  return flags[0]+(en?' SUB ':'代・')+flags.slice(1).split('').join(en?' ':'・');
}
const soundText=pattern=>Array.from(pattern,c=>c==='-'?'━':'●').join(' ');
export function availableSounds({row,canOvertake,twoLong},day){
  const options=[];
  if(row&&day<.5)row.sounds.forEach((pattern,i)=>{
    const phase=row.sounds.length<2?['行先','Intent']:i===0?['行先・前段','Intent 1']:['行先・後段','Intent 2'];
    options.push({pattern,label:phase});
  });
  if(twoLong)options.push({pattern:'--',label:['川崎・対象船は指定水域で長音2回','Kawasaki · two long blasts']});
  if(canOvertake){
    options.push({pattern:overtakingSignals.starboard,label:['相手の右舷側を追越し','Pass on her starboard']});
    options.push({pattern:overtakingSignals.port,label:['相手の左舷側を追越し','Pass on her port']});
  }
  return options;
}

// Real seconds, independent of simulated time. Each change of route, scene or
// day/night state cancels the remaining blasts. A gap is for drill playback.
export function signalPlayer(blast=soundHorn,stop=stopHorns,wait=setTimeout,clear=clearTimeout){
  let timer;
  function cancel(){
    if(timer===undefined)return;
    clear(timer);timer=undefined;stop();
  }
  function start(ship,pattern,progress){
    cancel();
    let n=0;
    function next(){
      timer=undefined;
      if(n>=pattern.length){progress(null);return;}
      const duration=pattern[n]==='-'?LONG_BLAST:1;
      if(!blast(ship,duration)){progress(-1);return;}
      progress(++n);
      timer=wait(next,1000*(duration+(n===pattern.length?0:1)));
    }
    next();
  }
  return {start,cancel,get busy(){return timer!==undefined;}};
}

export function setupRouteSignals({getSim,tr,refresh}){
  const panel=document.createElement('div');
  panel.id='routeSignals';
  panel.hidden=true;
  panel.innerHTML='<canvas id="routeHoist" hidden></canvas><div><label for="routeSignalChoice"></label><select id="routeSignalChoice"></select></div>'+
    '<div id="routeBlast"><select id="routeSoundChoice"></select><button type="button" id="routeSoundPlay"></button></div>'+
    '<small id="routeReporting" hidden></small>';
  const reporting=panel.querySelector('#routeReporting');
  document.getElementById('hornBox').before(panel);
  const reports=reportPanel(document.getElementById('hornBox'),tr);
  const css=document.createElement('style');
  css.textContent='#training #routeSignals{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:6px;padding:4px 8px;border-top:1px solid #93f6ff38;background:#113448}'+
    '#routeSignals canvas{width:21px;height:auto;grid-area:1/1/3/2;filter:drop-shadow(0 1px 1px #001926)}'+
    '#routeReporting{grid-column:1/-1;font-size:11px;color:#a7f6e8;line-height:1.35;white-space:normal}'+
    '#routeSignals>div{grid-column:2;display:flex;align-items:center;gap:4px;min-width:0}'+
    '#routeSignals label{font-size:11px;color:#a7f6e8;white-space:nowrap}'+
    '#training #routeSignals select{font-size:11px;padding:3px;min-width:0;width:0;max-width:none;flex:1;text-overflow:ellipsis;background:#163d52;border:0}'+
    '#routeSoundPlay{padding:3px 6px;background:#83ecd7;color:#062434;font-size:11px;border-radius:4px;white-space:nowrap}'+
    '#routeSoundPlay[aria-pressed=true]{color:#432b13;background:#ffde93}'+
    '#training:not(.folded):has(:is(#routeSignals,#vtsReport):not([hidden])){overflow-y:auto;max-height:calc(100dvh - 165px)}'+
    '@media(max-height:550px),(max-width:680px){#training #routeSignals{padding:2px;column-gap:2px}#routeSignals canvas{width:17px}'+
    '#training #routeSignals select,#routeSignals label,#routeSoundPlay{font-size:10px}#routeSignals label{max-width:5em;white-space:normal}}';
  document.head.append(css);
  const select=panel.querySelector('#routeSignalChoice'),sounds=panel.querySelector('#routeSoundChoice');
  const play=panel.querySelector('button'),canvas=panel.querySelector('canvas'),label=panel.querySelector('label');
  const player=signalPlayer();
  let previous,stamp,light=1,area;
  function progress(n){
    play.setAttribute('aria-pressed',String(n>0));
    play.textContent=n===-1?tr('再試行','Retry'):n?tr('停止 ','Stop ')+n+'/'+sounds.value.length:tr('吹鳴','Play');
  }
  function cancel(){player.cancel();progress(null);}
  function update(day=light){
    light=day;
    const sim=getSim();
    reports(sim);
    const state=selfIntent(sim);
    const {row,eligible,choice,port}=state;
    const en=tr(false,true);
    const route=sim.zone?.id??sim.west?.bisanLane??sim.west?.channelRule?.id??(sim.west?.tide?.inRoute?'kurushima':null);
    const key=[sim.portHoist?.flags,sim.portHoist?.ja,sim.showIntentFlag,state.area,route,choice,row?.id,eligible,port,state.canOvertake,state.twoLong,day>=.5,en,sim.cover,sim.ended].join(':');
    if(stamp===key&&previous===sim)return;
    stamp=key;previous=sim;area=state.area;
    cancel();
    panel.hidden=(!area&&!sim.portHoist)||sim.cover||sim.ended;
    if(panel.hidden)return;
    reporting.textContent=jpReporting(route,sim.own?.spec?.length,en);
    reporting.hidden=!reporting.textContent;
    const daytime=day>=.5;
    label.textContent=tr(daytime?'行先旗':'夜間',daytime?'Hoist':'Night');
    select.replaceChildren(new Option(tr('行先を選択','Select intent'),''));
    for(const d of routeSignalTable){
      if(!inTeachingArea(d,area))continue;
      select.add(new Option(flagText(d.flags,en)+'  '+tr(d.ja,d.en),d.id));
    }
    select.add(new Option(tr('該当なし','No matching intent'),'none'));
    if(sim.portHoist)select.add(new Option(tr('港の旗 · ','Port · ')+flagText(sim.portHoist.flags,en),'manual'));
    select.value=sim.portHoist?'manual':choice||row?.id||'';
    if(!eligible)select.options[0].text=tr('表示対象外','Not applicable');
    select.disabled=!eligible&&area!=='bisan';
    const name=tr(...(signalAreas[row?.area??area]??['港','Port']));
    const info=tr('行先の練習・掲揚区間は概略','Practice · Approximate display interval');
    const title=[name,info,row?flagText(row.flags,en)+' '+tr(row.ja,row.en):'',
      port?tr('港則法の進路信号は昼のみ','Port hoist by day only'):
        tr('100総トン以上・汽笛あり。総トン数不明時は練習表示','100 GT or above with whistle. Unknown GT is a practice display.')].join(' · ');
    panel.title=title;select.title=title;
    select.setAttribute('aria-label',name+' '+tr('行先信号','Route signal'));
    const active=sim.portHoist||row;
    if(active){
      const number=Number(active.id)?(en?'No. '+active.id:active.id+'号')+' · ':'';
      const detail=daytime?flagText(active.flags,en):active.sounds?.length?
        active.sounds.map(s=>Array.from(s,c=>c==='-'?tr('長','L'):tr('短','S')).join('')).join(' → '):tr('昼のみ','Day only');
      reporting.textContent=[tr('参考 ','Guide ')+number+tr(active.ja,active.en)+' · '+detail,reporting.textContent].filter(Boolean).join(' / ');
      reporting.hidden=false;
    }
    canvas.hidden=!daytime||!active;
    if(!canvas.hidden){
      paintHoist(canvas,active.flags);
      canvas.setAttribute('aria-label',flagText(active.flags,en)+' '+tr(active.ja,active.en));
    }
    sounds.replaceChildren();
    const list=availableSounds(sim.portHoist?{...state,row:null}:state,day);
    for(const {pattern,label} of list)sounds.add(new Option(tr(...label)+'  '+soundText(pattern),pattern));
    sounds.parentElement.hidden=!list.length;
    if(!daytime&&(port||sim.portHoist))label.textContent=tr('昼旗のみ','Day only');
    sounds.setAttribute('aria-label',tr('汽笛信号を選択','Select whistle signal'));
    sounds.title=tr('━ 長音　● 短音。練習用。追越しの可否は別途確認','━ Long　● Short. Practice only. Check passing restrictions.');
    play.title=tr('選んだ汽笛信号を再生','Sound selected signal');
  }
  select.addEventListener('change',()=>{
    const sim=getSim();
    sim.portHoist=null;
    sim.routeSignalSelection={area,id:select.value};
    update();refresh();
  });
  sounds.addEventListener('change',cancel);
  play.addEventListener('click',()=>{
    if(player.busy)cancel();
    else if(sounds.value)player.start(getSim().own,sounds.value,progress);
  });
  for(const id of ['hornShort','hornLong'])document.getElementById(id)?.addEventListener('click',cancel,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  return {update,cancel,isDay:()=>light>=.5};
}

