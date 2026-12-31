// Approximate viewing locations, not survey coordinates or fields of view.
// Yokosuka's municipal directory links to the embedded streams by video ID.
// Other operators retain the player and its controls on their own sites.
const coast=(lon,lat,ja,en,area,id)=>({
  lon,lat,ja,en,id,radius:12,source:['横須賀市','Yokosuka City'],
  url:'https://www.city.yokosuka.kanagawa.jp/camera/area_0'+area+'/index.html'
});
const jcg=(lon,lat,ja,en,office,radius=18)=>({
  lon,lat,ja,en,radius,source:['海上保安庁','Japan Coast Guard'],
  url:'https://www6.kaiho.mlit.go.jp/n/'+office+'/livecamera.html'
});
export const marineCameras=[
  coast(139.717,35.244,'浦賀港','Uraga Port',2,'K427DZ2lT7g'),
  coast(139.659,35.284,'横須賀港・ヴェルニー公園','Yokosuka · Verny Park',1,'n63yRhCRvHg'),
  coast(139.714,35.225,'久里浜海岸','Kurihama coast',2,'klqiayelF5E'),
  coast(139.703,35.265,'馬堀海岸','Mabori coast',2,'_s_M1EPmWuI'),
  coast(139.685,35.276,'うみかぜ公園','Umikaze Park',1,'atpdGsW41QQ'),
  jcg(139.69,35.43,'横浜港・本牧信号所','Yokohama · Honmoku','03kanku/yokohama'),
  jcg(138.84,34.60,'石廊埼灯台','Irozaki Lighthouse','03kanku/shimoda'),
  jcg(136.98,34.58,'伊良湖水道・伊勢湾海上交通センター','Irago · Ise Bay VTS','04kanku/nagoya'),
  jcg(136.88,35.09,'名古屋港ガーデンふ頭','Nagoya · Garden Pier','04kanku/nagoya'),
  jcg(136.90,34.28,'大王埼灯台','Daio Saki Lighthouse','04kanku/toba'),
  jcg(135.04,34.62,'明石海峡・江埼レーダー施設','Akashi Strait · Esaki','05kanku/kobe'),
  jcg(135.23,34.67,'神戸第二信号所','Kobe No. 2 Signal Station','05kanku/kobe'),
  jcg(135.41,34.64,'大阪灯台','Osaka Lighthouse','05kanku/osaka'),
  jcg(130.96,33.96,'関門海峡海上交通センター','Kanmon Strait VTS','07kanku/moji'),
  jcg(140.61,41.74,'葛登支岬灯台','Kattoshi Lighthouse','01kanku/hakodate',30),
  jcg(127.68,26.22,'那覇・第十一管区海上保安本部','Naha · JCG District 11','11kanku/naha'),
  {lon:-74.04,lat:40.67,ja:'ニューヨーク港',en:'New York Harbor',radius:18,
   source:['PTZtv','PTZtv'],url:'https://www.nyharborwebcam.com/'}
];

export function nearbyCameras(lon,lat){
  const rad=Math.PI/180;
  return marineCameras.map(c=>{
    const h=Math.sin((lat-c.lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(c.lat*rad)*Math.sin((lon-c.lon)*rad/2)**2;
    return {...c,km:12742*Math.asin(Math.sqrt(Math.min(1,h)))};
  }).filter(c=>c.km<=c.radius).sort((a,b)=>a.km-b.km);
}

export function cameraPanel(root,tr,signal){
  const wrap=document.createElement('div');
  wrap.id='obsMarine';
  tr.html(wrap,t=>`
    <button id="seaOpen" aria-expanded="false" aria-controls="seaPanel">
     <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="M15 10l7-4v12l-7-4"/></svg>
     ${t('海のライブカメラ','Harbor cameras')}</button>
    <section class="glass" id="seaPanel" hidden aria-label="${t('海のライブカメラ','Harbor cameras')}">
      <div class="row"><b id="seaArea"></b><button class="push" id="seaClose" aria-label="${t('閉じる','Close')}">×</button></div>
      <select id="seaChoices" aria-label="${t('付近のカメラ','Nearby cameras')}"></select>
      <div id="seaVideo"></div>
      <div id="seaNote"></div>
      <div class="row"><a id="seaProvider" target="_blank" rel="noopener noreferrer"></a>
      <button id="seaPlay" class="push">${t('映像を開く','Show video')}</button></div>
    </section>`);
  root.append(wrap);
  const get=id=>wrap.querySelector('#sea'+id);
  const open=get('Open'),panel=get('Panel'),choices=get('Choices'),play=get('Play'),video=get('Video');
  let list=[],location=[],loaded;
  function stop(){
    video.replaceChildren();
    loaded=null;
  }
  function close(){
    stop();panel.hidden=true;open.hidden=false;open.setAttribute('aria-expanded','false');
  }
  function render(){
    if(panel.hidden)return;
    const index=Math.max(0,choices.selectedIndex),c=list[index];
    get('Area').textContent=tr(...location);
    choices.replaceChildren(...list.map((cam,i)=>new Option(tr(cam.ja,cam.en)+' · '+tr('約','~')+cam.km.toFixed(1)+' km',i)));
    choices.selectedIndex=c?index:-1;
    choices.hidden=!c;
    const link=get('Provider');
    link.hidden=!c;
    play.hidden=!c?.id||!!video.firstChild;
    if(c){
      link.href=c.url;
      link.textContent=tr(...c.source)+tr('の配信ページ ↗',' · Open site ↗');
    }
    const note=get('Note');
    if(!c)note.textContent=tr('この付近に登録した海のカメラはありません。','No marine cameras listed nearby.');
    else if(!c.id)note.textContent=tr('配信元で上記のカメラを選択してください。映像・音量・時刻は配信元でご確認ください。','Choose the camera at the source. Video, audio and time are managed there.');
    else if(!play.hidden)note.textContent=tr('YouTube に接続します。初期は消音。','Connects to YouTube. Starts muted.');
    else note.textContent=(loaded?tr('プレイヤー読込 ','Player loaded ')+loaded+' JST':tr('読込中','Loading'))+
      tr(' · 撮影時刻は未確認。音量は映像内で操作。配信停止時は一覧へ。',' · Capture time unknown. Use player audio controls or check the source if offline.');
  }
  open.onclick=()=>{
    panel.hidden=false;open.hidden=true;open.setAttribute('aria-expanded','true');render();get('Close').focus({preventScroll:true});
  };
  get('Close').onclick=()=>{close();open.focus({preventScroll:true});};
  wrap.onkeydown=e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();get('Close').click();}};
  choices.onchange=()=>{stop();render();};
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
      render();
    };
    frame.src='https://www.youtube-nocookie.com/embed/'+c.id+'?mute=1&playsinline=1&controls=1&autoplay=1';
    video.append(frame);render();
  };
  tr.onChange(render);
  signal.addEventListener('abort',close,{once:true});
  wrap.hidden=true;
  return (lon,lat,names)=>{
    stop();
    if(!names){close();wrap.hidden=true;return;}
    location=names;list=nearbyCameras(lon,lat);
    choices.replaceChildren();wrap.hidden=false;render();
  };
}

