import {micsSites} from './marine-mics.js';
import {portCameras} from './marine-ports.js';

const coast=(lon,lat,ja,en,area,id)=>({
  lon,lat,ja,en,id,radius:12,region:'jp',source:['横須賀市','Yokosuka City'],
  url:'https://www.city.yokosuka.kanagawa.jp/camera/area_0'+area+'/index.html'
});
export const marineCameras=[
  coast(139.717,35.244,'浦賀港','Uraga Port',2,'K427DZ2lT7g'),
  coast(139.659,35.284,'横須賀港・ヴェルニー公園','Yokosuka · Verny Park',1,'n63yRhCRvHg'),
  coast(139.714,35.225,'久里浜海岸','Kurihama coast',2,'klqiayelF5E'),
  coast(139.703,35.265,'馬堀海岸','Mabori coast',2,'_s_M1EPmWuI'),
  coast(139.685,35.276,'うみかぜ公園','Umikaze Park',1,'atpdGsW41QQ'),
  ...portCameras,
  {lon:-74.04,lat:40.67,ja:'ニューヨーク港',en:'New York Harbor',radius:18,region:'world',
   source:['PTZtv','PTZtv'],url:'https://www.nyharborwebcam.com/'},
  ...micsSites.map(([key,ja,en,lon,lat,district,alias])=>({
    ja,en,lon,lat,district,alias,region:'jp',radius:alias?.includes('Tsugaru')?82:alias?.includes('Tsushima')?55:24,
    source:['海上保安庁','Japan Coast Guard'],url:'https://camera.mics.kaiho.mlit.go.jp/camstream/'+key+'/'
  }))
];

export function nearbyCameras(lon,lat){
  const rad=Math.PI/180;
  return marineCameras.map(c=>{
    const h=Math.sin((lat-c.lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(c.lat*rad)*Math.sin((lon-c.lon)*rad/2)**2;
    return {...c,km:12742*Math.asin(Math.sqrt(Math.min(1,h)))};
  }).filter(c=>c.km<=c.radius).sort((a,b)=>a.km-b.km);
}

const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/崎/g,'埼');
export function filterCameras(scope,local,query,embedded){
  const words=normalize(query.trim()).split(/\s+/);
  return (scope==='near'?local:marineCameras).filter(c=>{
    if(scope==='mics'?!c.district:scope!=='near'&&scope!=='all'&&scope!==c.region)return false;
    if(embedded&&!c.id)return false;
    const text=normalize([c.ja,c.en,c.alias,...c.source,c.district?'第'+c.district+'管区 MICS':''].join(' '));
    return words.every(w=>text.includes(w));
  });
}

export function cameraPanel(root,tr,signal,locate,mark){
  const wrap=document.createElement('div');
  wrap.id='obsMarine';
  tr.html(wrap,t=>`
    <button id="seaOpen" aria-expanded="false" aria-controls="seaPanel">
     <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="M15 10l7-4v12l-7-4"/></svg>
     ${t('海のライブカメラ','Harbor cameras')}</button>
    <section class="glass" id="seaPanel" hidden aria-label="${t('海のライブカメラ','Harbor cameras')}">
      <div class="row"><b id="seaArea"></b><span id="seaCount" class="push"></span><button id="seaClose" aria-label="${t('閉じる','Close')}">×</button></div>
      <div class="row"><select id="seaScope" aria-label="${t('地域','Region')}">
        <option value="near">${t('付近','Nearby')}</option>
        <option value="all">${t('すべて','All')}</option>
        <option value="jp">${t('国内','Japan')}</option>
        <option value="world">${t('海外','Overseas')}</option>
        <option value="mics">${t('海保','JCG')}</option>
      </select>
      <input type="search" id="seaSearch" autocomplete="off" placeholder="${t('港・海峡・灯台','Port or strait')}" aria-label="${t('カメラを検索','Search cameras')}"></div>
      <div class="row"><label><input type="checkbox" id="seaOnly"> ${t('小窓で再生できる候補のみ','Embedded players only')}</label>
      <button class="push" id="seaMap" title="${t('対象地域の目安に移動','Locate approximate viewing area')}">${t('地図へ','Locate')}</button></div>
      <select id="seaChoices" aria-label="${t('カメラ選択','Choose camera')}"></select>
      <div id="seaVideo"></div>
      <div id="seaNote" aria-live="polite"></div>
      <div class="row"><a id="seaProvider" target="_blank" rel="noopener noreferrer"></a>
      <button id="seaPlay" class="push">${t('映像を開く','Show video')}</button></div>
      <small id="seaAttribution">${t('地点・座標を編集　出典','Edited locations from')} <a href="https://camera.mics.kaiho.mlit.go.jp/camportal/cameralist.html" target="_blank" rel="noopener noreferrer">${t('海上保安庁 海の安全情報','JCG MICS')} ↗</a></small>
    </section>`);
  root.append(wrap);
  const get=id=>wrap.querySelector('#sea'+id);
  const open=get('Open'),panel=get('Panel'),choices=get('Choices'),play=get('Play'),video=get('Video');
  const scope=get('Scope'),search=get('Search'),only=get('Only');
  let list=[],local=[],location,loaded;
  function stop(){
    video.replaceChildren();loaded=null;panel.scrollTop=0;
  }
  function close(){
    stop();mark(null);panel.hidden=true;open.hidden=false;open.setAttribute('aria-expanded','false');
  }
  function details(){
    const c=list[choices.selectedIndex],link=get('Provider'),note=get('Note');
    mark(c);
    link.hidden=get('Map').hidden=!c;
    get('Attribution').hidden=!c?.district;
    play.hidden=!c?.id||!!video.firstChild;
    if(!c){
      note.textContent=scope.value==='near'&&!local.length?
        tr('付近に登録はありません。「すべて」でほかの海域を探せます。','No cameras nearby. Select All to browse other areas.'):
        tr('該当なし。地域や検索条件を変えてください。','No matches. Try changing the region or filters.');
      return;
    }
    link.href=c.url;
    link.textContent=tr(...c.source)+' ↗';
    if(c.still)note.textContent=tr('公式の静止画・音声なし。画像の欠落や更新遅延があります。','Official stills, no audio. Images may be missing or outdated.');
    else if(c.unverified)note.textContent=tr('公式案内のみ。接続・配信状況は未確認です。','Official listing. Connection and availability unverified.');
    else if(!c.id)note.textContent=(c.district?tr('第'+c.district+'管区 · ','District '+c.district+' · '):'')+
       tr('配信元で見る。配信状況・音量・撮影時刻は現地ページで確認してください。','Open the provider for availability, audio and capture time.');
    else if(!play.hidden)note.textContent=tr('YouTube に接続します。初期は消音。','Connects to YouTube. Starts muted.');
    else note.textContent=(loaded?tr('プレイヤー読込 ','Player loaded ')+loaded+' JST':tr('読込中','Loading'))+
      tr(' · 撮影時刻は未確認。音量は映像内で操作。配信停止時は下のリンクへ。',' · Capture time unknown. Use player controls or check the source if offline.');
  }
  function render(reset=false){
    if(panel.hidden)return;
    const near=scope.value==='near';
    get('Area').textContent=near&&location?tr(...location):tr('海のライブカメラ','Harbor cameras');
    list=filterCameras(scope.value,local,search.value,only.checked);
    const preferred=near?list.findIndex(c=>c.id):-1;
    const index=reset?Math.max(0,preferred):Math.max(0,choices.selectedIndex);
    choices.replaceChildren(...list.map((cam,i)=>new Option(
      tr(cam.ja,cam.en)+(near?' · '+tr('約','~')+cam.km.toFixed(1)+' km':'')+(cam.id?' ▶':' ↗'),i)));
    choices.selectedIndex=list.length?index:-1;
    choices.hidden=!list.length;
    get('Count').textContent=list.length+tr(' 件',list.length===1?' result':' results');
    details();
  }
  function filter(){stop();render(true);}
  function resetScope(){
    scope.options[0].disabled=!location;
    scope.value=location?'near':'all';
    search.value='';only.checked=false;
    filter();
  }
  open.onclick=()=>{
    panel.hidden=false;open.hidden=true;open.setAttribute('aria-expanded','true');resetScope();get('Close').focus({preventScroll:true});
  };
  get('Close').onclick=()=>{close();open.focus({preventScroll:true});};
  wrap.onkeydown=e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();get('Close').click();}};
  scope.onchange=filter;
  search.oninput=filter;
  search.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();};
  only.onchange=filter;
  choices.onchange=()=>{stop();details();};
  get('Map').onclick=()=>{const c=list[choices.selectedIndex];if(c)locate(c.lon,c.lat);};
  play.onclick=()=>{
    const c=list[choices.selectedIndex];
    if(!c?.id||video.firstChild)return;
    const frame=document.createElement('iframe');
    frame.title=tr(c.ja,c.en);
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.allow='autoplay; fullscreen';
    frame.onload=()=>{
      if(video.firstChild!==frame)return;
      loaded=new Date().toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour12:false});
      details();
    };
    frame.src='https://www.youtube-nocookie.com/embed/'+c.id+'?mute=1&playsinline=1&controls=1&autoplay=1';
    video.append(frame);details();
    if(panel.scrollHeight>panel.clientHeight)panel.scrollTop=video.offsetTop-2;
  };
  tr.onChange(()=>render());
  signal.addEventListener('abort',close,{once:true});
  return (lon,lat,names)=>{
    location=names;local=names?nearbyCameras(lon,lat):[];
    if(!names)close();
    resetScope();
  };
}

// The badge identifies the selected viewing area, not a surveyed camera position.
export function cameraBadge(ctx,project,c,avoid){
  if(!c)return;
  const xy=project(c.lon,c.lat);
  if(!xy)return;
  const [x,y]=xy;
  if(!Number.isFinite(x+y))return;
  avoid.push([x-15,y-31,x+15,y+5]);
  ctx.save();ctx.translate(x,y-17);
  ctx.fillStyle='#0b3444';ctx.strokeStyle='#9af9ed';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;
  ctx.fillRect(-7,-4,9,8);
  ctx.beginPath();ctx.moveTo(3,-2);ctx.lineTo(7,-4);ctx.lineTo(7,4);ctx.lineTo(3,2);ctx.fill();
  ctx.beginPath();ctx.moveTo(-4,11);ctx.lineTo(4,11);ctx.lineTo(0,17);ctx.fill();
  ctx.restore();
}
