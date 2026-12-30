import {gl,venue} from './ghost-language.js';
import {requestPersistence,shipKey,shipSlot,shipSlotReady,saveShipValue} from './device-store.js';
import {shipKeys} from './ghost-keys.js';
import {aliasWords, validAlias} from './ghost-alias.js';

// A rendezvous is a local bearing and clock. The planned destination and
// time stay on the user's device. A code can be passed on out of band.
const places=[
  ['浦賀水道沖',35.218,139.781],['浦賀港沖',35.2371,139.7279],
  ['横浜・大さん橋沖',35.455,139.66],['芝浦ふ頭沖',35.64,139.764]
];
const jst=ms=>new Date(ms+32400000).toISOString().slice(0,16);
export function meetCode(pos,time){
  if(!pos||!Number.isFinite(time)||time<946684800000||time>=4102444800000||
    !Number.isFinite(pos.lat)||!Number.isFinite(pos.lon)||pos.lat<=-60||pos.lat>85||Math.abs(pos.lon)>180)return '';
  return 'U1/'+Math.floor(time/60000)+'/'+Math.round(pos.lat*10000)+'/'+Math.round(pos.lon*10000);
}
export function readMeet(code){
  if(typeof code!=='string'||!/^U1\/\d{8}\/[-]?\d{1,6}\/[-]?\d{1,7}$/.test(code))return;
  const [,minutes,a,b]=code.split('/'),time=Number(minutes)*60000,lat=a/1e4,lon=b/1e4;
  if(meetCode({lat,lon},time)!==code)return;
  const place=places.find(p=>p[1]===lat&&p[2]===lon)?.[0]??lat+'°, '+lon+'°';
  return {time,lat,lon,place};
}
export function toMeet(m,pos,now){
  const dl=(m.lon-pos.lon)*Math.PI/180,p=pos.lat*Math.PI/180,q=m.lat*Math.PI/180;
  const a=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(dl/2)**2;
  const km=12742*Math.asin(Math.sqrt(Math.min(1,a)));
  const bearing=Math.atan2(Math.sin(dl)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(dl));
  const minutes=Math.ceil((m.time-now)/60000);
  const when=gl(minutes>0?'あと'+minutes+'分':minutes>=-10?'集合中':'開始から'+(-minutes)+'分',minutes>0?'In '+minutes+' min':minutes>=-10?'Meeting now':(-minutes)+' min since start');
  const range=km<.2?gl('集合場所付近',"Near meetup point"):(Math.round(bearing*180/Math.PI)+360)%360+'° · '+km.toFixed(1)+' km';
  return venue(m.place)+'　'+when+'　'+range;
}
const row='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0';
const field='background:#062231;color:#ecfffc;border:1px solid #568590;border-radius:7px;padding:7px;min-height:36px;min-width:0;max-width:100%;font:500 15px system-ui;flex:1 1 150px;color-scheme:dark;box-sizing:border-box';
export function meetControls(el,q,getPosition,signal){
  el.insertAdjacentHTML('beforeend',`
   <div style="margin:8px 0 0;font-size:13px;border-top:1px solid #65d3cb47;padding-top:6px">
   <strong>表示名</strong>　<span data-ghost-result role="status">匿名</span>
   <div style="${row}"><input data-ghost-name aria-label="任意の表示名" style="${field}" placeholder="例　urasim_maru1" autocomplete="off" spellcheck="false" autocapitalize="off">
     <button type="button" data-ghost-apply>適用</button><button type="button" data-ghost-clear>匿名に戻す</button></div>
   <details><summary style="cursor:pointer;color:#95e8dc">使える言葉とルール</summary>
   <small>登録語を1〜3語。区切りは半角空白、_ - . ' 。末尾に番号1〜99を付けられます。禁止の組み合わせは使えません。半角20文字まで。実名や連絡先は入力しないでください。</small>
   <div style="max-height:96px;overflow:auto;color:#b8d8e1">${aliasWords.join(' · ')}</div></details>
   <details style="margin-top:6px"><summary data-ghost-event style="cursor:pointer;color:#95e8dc">集合場所と時刻を決める</summary>
   <small>現実の日本時間で設定します。参加者は同じ海域でコードを読み込み、開始時に接続して自船を表示してください。周辺の参加者以外の船も見えます。</small>
   <div style="${row}"><select aria-label="集合場所" data-ghost-place style="max-width:100%">${places.map(([p],i)=>'<option value="'+i+'">'+p+'</option>').join('')}<option value="here">今の自船位置</option></select>
   <input type="datetime-local" aria-label="集合日時（日本時間）" data-ghost-time style="${field}"><button type="button" data-ghost-plan>設定</button></div>
   <div style="${row}"><input data-ghost-code aria-label="集合コード" placeholder="集合コード" autocomplete="off" spellcheck="false" style="${field}">
   <button type="button" data-ghost-join>読み込む</button><button type="button" data-ghost-copy>コピー</button><button type="button" data-ghost-reset>解除</button></div>
   <small data-ghost-info role="status"></small></details></div>`);
  let alias='',meet,last=0;
  const fieldName=q('name'),result=q('result'),info=q('info'),code=q('code'),date=q('time');
  const badge=document.createElement('div');
  badge.dataset.ghostOwn='';
  badge.style.cssText='position:fixed;z-index:11008;left:50%;transform:translateX(-50%);top:clamp(66px,10%,112px);text-align:center;padding:6px 10px;border-radius:8px;background:#062235df;color:#cdfff7;pointer-events:none;white-space:pre-line;max-width:92vw;font:600 13px/1.45 system-ui';
  badge.hidden=true;document.body.append(badge);
  const storeKey='uraga.ghost.alias';
  function message(){
    result.style.color='#ace9db';
    const slot=shipSlot();
    result.textContent=(slot.startsWith('r')?'':gl('保存枠 ','Slot ')+slot+' · ')+
      (alias?alias+gl('（共有時に公開）',' (public while sharing)'):gl('匿名','Anonymous'));
  }
  function load(){
    const slot=shipSlot();
    try{alias=validAlias(localStorage.getItem(shipKey(storeKey)));}catch{}
    fieldName.value=alias;fieldName.removeAttribute('aria-invalid');message();
    shipSlotReady.then(id=>{if(id!==slot&&fieldName.isConnected&&!fieldName.value)load();});
  }
  window.addEventListener('uraga-language',()=>{
    message();
    if(meet)q('event').textContent=venue(meet.place)+' · '+jst(meet.time).replace('T',' ')+' JST';
    else q('event').textContent=gl('集合場所と時刻を決める','Plan a meetup');
    info.textContent='';
  },{signal});
  function apply(){
    const value=fieldName.value;
    if(value&&!validAlias(value)){
      result.style.color='#ffd185';result.textContent=gl('この名前は使えません。別の登録語で入力してください。現在は',"Name blocked. Try other listed words. Current name · ")+(alias||gl('匿名',"Anonymous"));
      fieldName.setAttribute('aria-invalid','true');return false;
    }
    alias=validAlias(value);fieldName.removeAttribute('aria-invalid');
    message();
    try{
      saveShipValue(storeKey,alias||null);
      if(alias)requestPersistence();
    }catch{result.textContent+=gl(' · この航海のみ',' · This voyage only');}
    return true;
  }
  q('apply').onclick=apply;
  const closeKeys=shipKeys(fieldName.parentElement,fieldName,result,apply);
  q('clear').onclick=()=>{fieldName.value='';apply();closeKeys();};
  date.value=jst(Date.now()+600000);
  function set(codeValue){
    const next=readMeet(codeValue);
    if(!next){info.textContent=gl('場所・日時または集合コードを確認してください。',"Check the place, date or meetup code.");return;}
    meet=next;code.value=codeValue;date.value=jst(meet.time);
    const idx=places.findIndex(p=>p[0]===meet.place);
    if(idx>=0)q('place').value=String(idx);
    else q('place').value='here';
    const label=venue(meet.place)+' · '+date.value.replace('T',' ')+' JST';
    q('event').textContent=label;
    info.textContent=gl('集合コードを参加者に伝えてください。自動接続・移動はしません。',"Share the code with your group. Joining does not connect or move your ship.");
    last=0;
  }
  q('plan').onclick=()=>{
    const p=places[q('place').value];
    set(meetCode(p?{lat:p[1],lon:p[2]}:getPosition(),Date.parse(date.value+':00+09:00')));
  };
  q('join').onclick=()=>set(code.value.trim());
  q('copy').onclick=async()=>{
    if(!meet||code.value!==meetCode(meet,meet.time)){info.textContent=gl('先に設定または読み込みをしてください。',"Set or load a meetup first.");return;}
    try{await navigator.clipboard.writeText(code.value);info.textContent=gl('集合コードをコピーしました。',"Meetup code copied.");}
    catch{code.select();info.textContent=gl('選択されたコードをコピーしてください。',"Copy the selected code.");}
  };
  q('reset').onclick=()=>{meet=null;code.value='';info.textContent='';q('event').textContent=gl('集合場所と時刻を決める',"Plan a meetup");last=0;};
  return {
    load,
    get alias(){return alias;},
    draw(pos,sharing,now){
      if(!pos||!meet&&(!sharing||!alias)){badge.hidden=true;last=0;return;}
      if(now-last<300&&last)return;
      const text=[sharing&&alias?gl('自船　',"Own ship  ")+alias:'',meet?toMeet(meet,pos,Date.now()):''].filter(Boolean).join('\n');
      if(text!==badge.textContent)badge.textContent=text;
      badge.hidden=false;last=now;
    },
    end(){badge.hidden=true;closeKeys();q('reset').onclick();},
    dispose(){badge.remove();}
  };
}
