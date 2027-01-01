import {gl} from './ghost-language.js';
import {signalContext} from './whistle.js';
import {bridgeGain,bridgeOutput} from './bridge-mix.js';

// Stable numeric IDs. Do not send the labels or allow custom content.
const groups=[
  ['信号','Signals',[1,2,3]],
  ['挨拶','Greeting',[4]],['避航','Passing',[5,6,7,8,9,10]],
  ['漁業','Fishing',[11]],['注意','Caution',[12]],['感謝','Thanks',[13]]
];
const codes=[null,['汽笛','Horn'],['信号旗','Signal flag'],['灯火','Light'],
  ['こんにちは','Hello'],['避けます','Giving way'],['進路維持','Holding course'],
  ['右に避けます','Turning right'],['左に避けます','Turning left'],['減速します','Slowing down'],
  ['停船します','Stopping'],['漁具展開中','Gear deployed'],['接近注意','Keep clear'],['ありがとう','Thank you']];
const methods=['set','gill','longline','pots','trawl','pair','purse','raft','drift','komase','dive'];
const isCode=k=>Number.isInteger(k)&&k>0&&k<codes.length;
export const callLabel=(k,en)=>isCode(k)?codes[k][en?1:0]:'';
export function signalLimiter(){
  let next=0,burst=[];
  const repeat=new Map();
  function wait(k,now){return Math.max(0,next-now,(repeat.get(k)??0)-now);}
  return {wait,take(k,now){
    if(!isCode(k)||wait(k,now)>0)return false;
    repeat.set(k,now+12000);
    burst=burst.filter(t=>now-t<10000);
    burst.push(now);
    next=now+(burst.length>=3?10000:1500);
    return true;
  }};
}

// The extra packet belongs to one exact accepted pose, so a reconnect,
// stale packet or lost pose cannot bring a ship back. The normal packet
// still carries heading, speed and the vessel descriptor for older clients.
export function readGear(data){
  if(!Array.isArray(data)||data.length<3||data.length>11||data.length%2===0)return;
  for(const n of data)if(!Number.isInteger(n))return;
  const [i,on,range,...pairs]=data;
  if(!methods[i]||on<0||on>1||range<0||range>2000||!on&&pairs.length)return;
  const buoys=[];
  for(let n=0;n<pairs.length;n+=2){
    if(Math.hypot(pairs[n],pairs[n+1])>2001)return;
    buoys.push([pairs[n],pairs[n+1]]);
  }
  return {method:methods[i],deployed:!!on,range,buoys};
}
function packGear(f){
  if(!f||typeof f.deployed!=='boolean'||!Array.isArray(f.buoys))return null;
  const data=[methods.indexOf(f.method),+f.deployed,Math.round(f.range)];
  if(f.deployed)for(const point of f.buoys.slice(0,4))data.push(Math.round(point[0]),Math.round(point[1]));
  return readGear(data)?data:null;
}
export function readExtra(row,a,now,hide){
  if(!row||a.length!==5||a[1]!==-1||a[0]!==row.next.id||a[2]!==row.next.time||
    row.extraAt===a[2]||now-row.at>3000||a[3]!==0&&!isCode(a[3]))return;
  const gear=a[4]===null?null:readGear(a[4]);
  if(gear===undefined)return;
  row.extraAt=a[2];row.gear=gear;row.gearUntil=now+6000;
  if(!a[3]||hide||row.silenced)return;
  row.limit??=signalLimiter();
  if(row.limit.take(a[3],now)){
    row.call=a[3];row.until=now+4500;row.fresh=true;
  }
}

function soundHorn(){
  if(!bridgeGain('whistle')||document.hidden)return;
  try{
    const ctx=signalContext();if(!ctx)return;
    const t=ctx.currentTime,gain=ctx.createGain(),horn=ctx.createOscillator();
    horn.type='triangle';horn.frequency.value=243;
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.045,t+.055);
    gain.gain.setValueAtTime(.045,t+.85);gain.gain.linearRampToValueAtTime(0,t+1);
    gain.connect(bridgeOutput(ctx,'whistle'));horn.connect(gain);
    horn.onended=()=>{horn.disconnect();gain.disconnect();};
    horn.start(t);horn.stop(t+1.01);
    return ()=>{gain.disconnect();};
  }catch{} // Audio is optional.
}
export function signalControls(el,signal,peers){
  const texts=[],buttons=[],limit=signalLimiter();
  let pending=0,hadGear=false,nextSound=0,stopSound;
  function node(parent,tag,style,ja,en){
    const entry=document.createElement(tag);entry.style.cssText=style;
    if(ja)texts.push(()=>entry.textContent=gl(ja,en));
    parent.append(entry);return entry;
  }
  node(el,'small','display:block;color:#a9eadd;margin:5px 0',
    'ルーム不要。接続だけで近くの共有船が見えます。接続・自船表示とも初期オフ。自船表示中は選んだ信号・定型句と、漁業時は漁法、展開状況、範囲、ブイ位置も共有します。',
    'No room needed. Connect to see nearby shared ships. Connection and sharing start off. Sharing includes selected signals and phrases, plus fishing method, deployment, extent and buoy positions when fishing.');
  function check(ja,en){
    const label=node(el,'label','display:flex;gap:6px;align-items:center');
    const input=node(label,'input','width:1.1em;min-width:1.1em');input.type='checkbox';
    node(label,'span','',ja,en);return input;
  }
  const sound=check('相手の汽笛を聞く（初期消音）','Hear other players’ horns (muted by default)');
  const hide=check('相手の信号・定型句を非表示','Hide other players’ signals and phrases');
  const hideName=check('相手の表示名を隠す','Hide other players’ display names');
  sound.onchange=()=>{if(sound.checked){try{signalContext();}catch{}}else stopSound?.();};
  hide.onchange=()=>{
    sound.disabled=hide.checked;
    if(hide.checked){stopSound?.();for(const row of peers.values())row.call=0;}
  };
  const css='position:fixed;right:max(10px,env(safe-area-inset-right));z-index:10015;pointer-events:auto;background:#092636f7;color:#efffff;border:1px solid #598c9c;border-radius:12px;font:600 13px/1.4 system-ui';
  const toggle=node(document.body,'button',css+';top:34%;padding:9px 12px','信号','Signal');
  const menu=node(document.body,'section',css+';top:50%;transform:translateY(-50%);width:min(90vw,319px);box-sizing:border-box;max-height:75dvh;overflow:auto;overscroll-behavior:contain;padding:12px;box-shadow:0 5px 20px #02192599');
  toggle.className='ghostSignalOpen';menu.className='ghostSignalMenu';
  toggle.type='button';toggle.hidden=menu.hidden=true;
  const head=node(menu,'div','display:flex;align-items:center;justify-content:space-between');
  node(head,'strong','font-size:15px','信号と定型句','Signals & quick calls');
  const style='min-height:38px;padding:6px 9px;font:600 13px/1.4 system-ui;border-radius:8px;color:white;border:1px solid #426479;background:#15445c;cursor:pointer';
  const close=node(head,'button',style,'閉じる','Close');close.type='button';
  for(const [ja,en,keys] of groups){
    const row=node(menu,'div','display:flex;gap:5px;align-items:center;margin-top:8px');
    node(row,'span','flex:0 0 4em;font-size:12px;color:#96d6d8',ja,en);
    const box=node(row,'div','display:flex;flex-wrap:wrap;gap:4px');
    for(const key of keys){
      const button=node(box,'button',style);button.type='button';buttons.push({button,key});
      button.onclick=()=>{
        const now=performance.now();
        if(pending||toggle.hidden||menu.hidden||!limit.take(key,now))return;
        pending=key;opened(false);
      };
    }
  }
  function opened(value){menu.hidden=!value;toggle.setAttribute('aria-expanded',String(value));refresh(performance.now());}
  function refresh(now){
    const wait=Math.ceil(limit.wait(0,now)/1000);
    const label=gl('信号','Signal')+(wait?' '+wait+'s':'');
    if(toggle.textContent!==label)toggle.textContent=label;
    if(menu.hidden)return;
    for(const {button,key} of buttons){
      const left=Math.ceil(limit.wait(key,now)/1000),text=gl(...codes[key])+(left?' '+left+'s':'');
      if(button.textContent!==text){
        button.textContent=text;button.disabled=!!left;button.style.opacity=left?'.56':'1';
      }
    }
  }
  function translate(){for(const apply of texts)apply();refresh(performance.now());}
  translate();window.addEventListener('uraga-language',translate,{signal});
  toggle.onclick=()=>opened(menu.hidden);close.onclick=()=>opened(false);
  menu.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')opened(false);};
  function visible(on,now){
    toggle.hidden=!on;
    if(!on){pending=0;hadGear=false;menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
    else refresh(now);
  }
  return {
    visible,get pending(){return !!pending;},
    reset(){visible(false);stopSound?.();},
    dispose(){toggle.remove();menu.remove();stopSound?.();},
    receive(a){readExtra(peers.get(a[0]),a,performance.now(),hide.checked);},
    extra(pose,fishing){
      const gear=packGear(fishing);
      if(!gear&&!hadGear&&!pending)return;
      const extra=[pose[0],-1,pose[1],pending,gear];
      hadGear=!!gear;pending=0;
      return extra;
    },
    decorate(g,row,now){
      if(hideName.checked)g.alias='';
      if(row.gear&&now<row.gearUntil)g.fisheryShare=row.gear;
      g.silenced=!!row.silenced;
      if(row.call&&now<row.until&&!hide.checked&&!g.silenced){
        g.signalCode=row.call;
        if(row.fresh&&row.call===1&&sound.checked&&now>=nextSound&&g.d<1500){
          nextSound=now+4500;stopSound=soundHorn();
        }
        row.fresh=false;
      }else row.call=0;
    }
  };
}
