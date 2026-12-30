// Named portable checkpoints. Never serialise AIS records, URLs, device paths,
// shared charts, executable state, the live ship registry or camera references.
const prefix='uraga.book.v1.';
const numeric=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const scalar=x=>typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=280;
const subset=(obj,keys)=>Object.fromEntries(keys.filter(k=>scalar(obj?.[k])).map(k=>[k,obj[k]]));
const stateKeys='x z heading speed yawRate harbourSway throttle helm rudder actualRudder rudderVelocity thrust shaft neutralTime portThrust starboardThrust starboardShaft starboardNeutralTime accepted steamRequest steamWait'.split(' ');
const wxKeys='temp wind from precipitation interval windMS windDir windDirection windSpeed wave swell waveHeight humidity visibility rain snow cloud pressure pressureMSL kind mode windGust gust code direction period waveDir weatherCode temperature'.split(' ');
const ownKeys='entered exited crossedE offSide outside earlyExit normal wrong arrived started quarter lap travel turn stage segment at progress nextIndex waypoint'.split(' ');
const oceanKeys='lat lon at until epoch heading order speed helm rudder yaw driftX driftZ snow icing elapsed index pilot start end rate goal segment weather phenomenon season rejoining pilot pivoting tender heel windage addedMass done dock'.split(' ');
export function boatFrame(boat){return subset(boat,stateKeys);}
export function gameEntry(s,{id,key,part,weather,drift}){
  return {kind:'bridge',id,key,part:+part,weather,drift,epoch:s.epoch,time:s.time,
    drive:s.own.spec.propulsion199,own:boatFrame(s.own),trip:subset(s.trip,ownKeys),
    west:subset(s.west,ownKeys),wx:subset(s.feed?.weather,wxKeys),free:!!s.freeSailing};
}
export function restoreGame(s,entry){
  const a=entry.own;
  if(!validEntry(entry)||entry.kind!=='bridge')throw Error('保存内容が不正です');
  Object.assign(s.own,boatFrame(a));
  s.epoch=entry.epoch;s.time=entry.time;s.frameRemainder=0;
  Object.assign(s.trip,subset(entry.trip,ownKeys));
  if(s.west)Object.assign(s.west,subset(entry.west,ownKeys));
  if(s.feed?.weather)s.feed.weather=Object.freeze({...s.feed.weather,...subset(entry.wx,wxKeys)});
  s.trail=[{x:a.x,z:a.z}];s.freeSailing=!!entry.free;
}
export function seaEntry(s,opts){
  // The approach can be resumed on open water. Mooring is re-established on arrival.
  return {kind:'ocean',id:s.id,key:s.ship.id,epoch:s.epoch,options:subset(opts,
      'start end season formation role mode manual weather phenomenon easy rate permit lightSnow water'.split(' ')),
    state:subset(s,oceanKeys),iceState:subset(s.iceState,['timer','release','channel'])};
}
export function validEntry(a){
  if(!a||typeof a!=='object'||!/^[a-zA-Z0-9_-]{1,100}$/.test(a.id)||!/^[a-zA-Z0-9_-]{1,60}$/.test(a.key)||!numeric(a.epoch,-2209080000000,4102444800000))return false;
  if(a.kind==='bridge'||a.kind==='world'){
    const b=a.own;
    if(!(numeric(b?.x,-1e8,1e8)&&numeric(b.z,-1e8,1e8)&&numeric(b.heading,-1e5,1e5)&&numeric(b.speed,-80,80)&&numeric(b.rudder,-65,65)&&numeric(b.throttle,-1.1,1.1)&&numeric(a.time,0,1e9)))return false;
    if(a.kind==='world')return a.id==='world'&&a.key==='container'&&numeric(a.x,0,1)&&numeric(a.y,0,1);
    return Number.isInteger(a.part)&&numeric(a.part,0,9999)&&['fair','rain','rough','auto','fog'].includes(a.weather);
  }
  const s=a.state,o=a.options;
  return a.kind==='ocean'&&s&&o&&numeric(s.lat,-90,90)&&numeric(s.lon,-180,180)&&numeric(s.at,0,1e8)&&
    numeric(s.speed,-20,65)&&numeric(s.heading,-360,720)&&numeric(s.order,-5,65)&&numeric(s.rudder,-36,36)&&s.epoch===a.epoch&&
    Number.isInteger(s.index)&&s.start===o.start&&s.end===o.end&&Number.isInteger(o.start)&&o.start>=0&&Number.isInteger(o.end)&&o.end>o.start;
}
export function decodeEntry(text){
  if(typeof text!=='string'||text.length>200000)throw Error('容量を確認してください');
  const v=JSON.parse(text,(k,value)=>{
    if(['__proto__','constructor','prototype'].includes(k)||typeof value==='number'&&!numeric(value,-1e13,1e13))throw Error('保存形式が違います');
    return value;
  });
  if(v?.version!==1||typeof v.name!=='string'||v.name.length>48||!numeric(v.at,0,1e13)||!validEntry(v.data))throw Error('この航海記録は読み込めません');
  return v;
}
export function saveEntry(data,name,auto=false){
  if(!validEntry(data))throw Error('航行中に保存してください');
  const at=Date.now(),record=JSON.stringify({version:1,at,data,name:String(name||data.id).trim().slice(0,48)});
  const slot=prefix+(auto?'auto.'+data.kind:'user.'+at);
  localStorage.setItem(slot,record);
  return slot;
}
export function automatic(getData,signal){
  const save=()=>{try{const v=getData();if(v)saveEntry(v,'自動保存　'+v.id,true);}catch{}};
  const timer=setInterval(save,45000);
  window.addEventListener('pagehide',save,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();},{signal});
  signal?.addEventListener('abort',()=>clearInterval(timer),{once:true});
  return save;
}
export function openRecords(getData,restore){
  const box=document.createElement('dialog');box.id='atlasSaveBox';
  box.innerHTML='<div><strong>航海の保存・再開</strong><button>閉じる</button></div><small>このブラウザで45秒ごとに自動保存。再開時、周囲の交通と海況は再構成されます。接続中の係留・荷役は引き継ぎません。</small><section></section><p role="status"></p><article></article>';
  const output=box.querySelector('p'),rows=box.querySelector('article'),bar=box.querySelector('section');
  const say=t=>output.textContent=t;
  box.querySelector('button').onclick=()=>box.close();
  const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{
    try{await fn(b);}catch(e){say(e?.message||'読み書きに失敗しました');}
  };return b;};
  if(getData){
    const name=document.createElement('input');name.maxLength=42;name.placeholder='記録名を入力';name.setAttribute('aria-label','記録名');
    const row=document.createElement('div');row.append(name,btn('新規保存',()=>{
      saveEntry(getData(),name.value);say('この端末に保存しました');name.value='';draw();
    }));bar.append(row);
  }
  const file=document.createElement('input');file.type='file';file.accept='application/json,.json';
  file.onchange=async()=>{
    try{
      const f=file.files[0];if(!f||f.size>200000)throw Error('200 KB以内の航海記録を選んでください');
      const item=decodeEntry(await f.text());saveEntry(item.data,item.name);say('航海記録を追加しました');draw();
    }catch(e){say('読込失敗　'+e.message);}finally{file.value='';}
  };
  bar.append(file,btn('ファイルから読み込む',()=>file.click()));
  function draw(){
    const entries=[];rows.replaceChildren();
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);if(!k?.startsWith(prefix))continue;
        try{entries.push([k,decodeEntry(localStorage.getItem(k))]);}catch{}
      }
    }catch{say('この端末では保存機能を利用できません');}
    if(!entries.length)rows.textContent='まだ保存した航海はありません';
    for(const [key,v] of entries.sort((a,b)=>b[1].at-a[1].at)){
      const group=document.createElement('section'),row=document.createElement('div'),label=document.createElement('span');
      label.textContent=v.name;
      const meta=document.createElement('small');meta.textContent=v.data.id+' · '+v.data.key+'　'+new Date(v.at).toLocaleString('ja-JP');
      row.append(label);
      if(restore)row.append(btn('再開',async b=>{b.disabled=true;try{await restore(v.data);box.close();}finally{b.disabled=false;}}));
      row.append(btn('書出',()=>{
        const link=document.createElement('a');link.download='uraga-'+v.at+'.json';
        link.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000);
      }),btn('削除',b=>{if(b.textContent==='削除'){b.textContent='確定';return;}localStorage.removeItem(key);draw();}));
      group.append(row,meta);rows.append(group);
    }
  }
  draw();document.body.append(box);box.onclose=()=>box.remove();box.showModal();
}
