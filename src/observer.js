import {cameraPanel,cameraBadge} from './marine-cameras.js';
import css from './observer.css';
import {watchLanguage,watchPlace,needsLatin} from './watch-language.js';
import {orbitLayer,traces} from './globe-layer.js';
import {placeLabels,atlasPoints,exampleTraffic,sailingAt,trails} from './globe-labels.js';
import {globeProjection,earthZoom,smooth,flight,restricted} from './globe-geo.js';
import atlasCSS from './globe.css';
import {airAtlas} from './air-globe.js';
import {replayPanel} from './ais-replay.js';
import {wideAIS} from './ais-history.js';
import {observerAIS,observerSource,labelViewerReports,snapshotLabel} from './observer-ais.js';
import {watchMap} from './watch-map.js';
import {cubaStops,cubaFit,cubaBounds,nearCuba,inCuba,cubaClear} from './watch-cuba.js';
import {camera,clamp,mercator,latitude,longitude,wrap,metres,motion,trackPoints} from './watch-geo.js';
import {prepareHull,visibleHulls,pickHull,drawHulls,drawNames,drawTrack,labels,colors} from './watch-vessels.js';
import {islandMap,islandHit,openIsland} from './island-panel.js';
import {watchScene} from './watch-scene.js';
import {automatic,openRecords} from './atlas-store.js';
import {worldControls} from './world-voyage.js';
import {voyageClock,watchVoyage} from './voyage-clock.js';
import {withinDeadline} from './deadline.js';
import {prepareMarks,drawMarks,watchSignals} from './watch-signals.js';

import {gulfPorts} from './gulf-ports.js';
import {gulfExits,gulfHub,inlets} from './gulf-routes.js';
const globeAreas=document.currentScript.atlas.concat(gulfPorts.map(p=>({...p,
  kind:'port',id:'gulf-'+p.key+'-east',part:0})));
const gulfOverview='米国湾岸・エネルギー航路（模擬）';
function gulfLines(ctx,project){
  ctx.save();ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.setLineDash([6,4]);
  const line=(color,points)=>{
    ctx.strokeStyle=color;ctx.beginPath();
    let pen=false;
    for(const point of points){
      const xy=project(point[0],point[1]);
      if(!xy){pen=false;continue;}
      if(pen)ctx.lineTo(...xy);else ctx.moveTo(...xy);
      pen=true;
    }
    ctx.stroke();
  };
  for(const p of gulfPorts){
    // At this scale the lower Mississippi is diagrammatic.
    const approach=p.key==='plaquemines'?[[-89.25,29.15],[-89.47,28.81]]:inlets[p.key]??[];
    line('#d6f6f6ab',[[p.lon,p.lat],...approach,gulfHub]);
  }
  line('#71ffe8',[gulfHub,...gulfExits.east]);
  line('#ffd68d',[gulfHub,...gulfExits.west]);
  ctx.restore();
}
const baseStops=[
 ['浦賀水道','Uraga Channel',139.753,35.271,12.45],
 ['横須賀','Yokosuka',139.672,35.299,14.4],
 ['横浜','Yokohama',139.673,35.444,13.5],
 ['東京港','Tokyo',139.813,35.603,13.3],
 ['伊良湖水道','Irago',136.988,34.581,12.3],
 ['津軽海峡','Tsugaru',140.64,41.53,10],
 ['明石海峡','Akashi',135.022,34.611,13.1],
 ['来島海峡','Kurushima',132.998,34.121,13.15],
 ['関門海峡','Kanmon',130.96,33.95,13.15],
 ['平良港','Hirara',125.27,24.81,13],
 ['シンガポール','Singapore',103.814,1.227,12.1],
 ['高雄','Kaohsiung',120.276,22.591,13],
 ['釜山','Busan',129.065,35.103,12.8],
 ['上海・洋山','Yangshan',122.07,30.612,12.8],
 ['チャオプラヤー川','Chao Phraya',100.57,13.607,12.6],
 ['スエズ運河','Suez',32.55,29.96,12.0],
 ['ジブラルタル海峡','Gibraltar',-5.4,36.07,11.5],
 ['ドーバー海峡','Dover',1.487,51.063,10.5],
 ['ロッテルダム','Rotterdam',4.12,51.955,12.55],
 ['ボスポラス海峡','Bosporus',29.025,41.035,12.9],
 ['ダーダネルス海峡','Dardanelles',26.39,40.15,12.6],
 ['黒海西部','Constanța',28.69,44.13,12.8],
 ['ホルムズ海峡','Hormuz',56.33,26.58,10.35],
 ['ニューヨーク','New York',-74.034,40.691,13.1],
 ['パナマ運河','Panama',-79.583,8.97,12.85],
 ['マゼラン海峡','Magellan',-70.877,-53.16,11.9],
 ['シドニー','Sydney',151.228,-33.848,13.7],
 ['地球全体','Globe',139.75,35.25,2.35],
 ...cubaStops
];
const deg=a=>a==null?'—':String(Math.round(a)%360).padStart(3,'0')+'°';
const stamp=time=>new Date(time).toISOString().slice(11,19);
const times=[1,5,20,60];

function openWatch({signal,en,trackRequests,coast,home,marks,daylight,T,makeBoat,sailing,saved,spec,distanceScale,goToArea,nearFleet}){
  const stops=baseStops.slice();
  if(!sailing)stops.push([gulfOverview,'US Gulf · model energy routes',-86,19.7,3.95]);
  const points=sailing?[]:atlasPoints(stops,globeAreas);
  const gulfDeparture={...points.find(p=>p.name===gulfOverview),id:'gulf-houston-east'};
  // The regional camera centre is not a geographic feature or departure marker.
  const labelPoints=points.filter(p=>p.name!==gulfOverview);
  for(const p of points)if(p.i==null){p.i=stops.length;stops.push([p.name,watchPlace(p),p.lon,p.lat,p.kind==='area'?10.4:13.4]);}
  const aids=prepareMarks(marks);
  const tr=watchLanguage(()=>en);
  const root=document.createElement('div');
  root.id='observer';
  if(!sailing)root.classList.add('globe');
  tr.html(root,tr=>`
  <canvas id="obsCanvas" tabindex="0" aria-label="${tr('世界の船舶・観賞モード','World vessel viewer')}"></canvas>
  <div id="obsArea" class="glass row"><b>${sailing?tr('世界航行','World sailing'):tr('世界の海','Oceans')}</b>
   ${sailing?'':'<button id="obsIslands">'+tr('島名','Islands')+'</button><button id="obsEarth">'+tr('地球儀','Globe')+'</button><button id="obsTour" aria-pressed="false">'+tr('海峡ツアー','Tour')+'</button>'}
   <select id="obsPlace" aria-label="${tr('海域','Area')}"></select>
   <button id="obsMove">${tr('移動','Go to')}</button><button id="obsRefresh" title="${tr('この範囲でAISを再取得','Refresh visible AIS')}">↻</button>
   ${sailing?'':'<button id="obsHistory">'+tr('AIS履歴','Replay')+'</button><button id="obsAirRoutes">'+tr('世界空路','Air routes')+'</button>'}
  </div>
  <button id="obsSail" hidden></button>
  <section id="obsInfo" class="glass" hidden>
    <div class="row"><h2 id="obsName"></h2><button id="obsClose" class="push" aria-label="${tr('選択解除','Deselect')}">×</button></div>
    <div id="obsType"></div><div class="faint" id="obsId"></div>
    <dl><dt>${tr('対地速力','Speed')}</dt><dd id="obsSpeed"></dd><dt>${tr('対地針路','Course')}</dt><dd id="obsCourse"></dd>
    <dt>${tr('全長 × 幅','Length × beam')}</dt><dd id="obsSize"></dd>
    <dt>${tr('目的地','Destination')}</dt><dd id="obsDest"></dd></dl>
    <div id="obsTrace"></div><div id="obsTrail" class="faint"></div>
    <button id="obsFollow"></button>
  </section>
  <div id="obsStatus" class="glass"><div class="row"><strong id="obsClock"></strong><small id="obsDate" class="push"></small></div>
   <div id="obsJST"></div><span id="obsState" role="status"></span><div id="obsCount"></div><div id="obsMapStatus"></div></div>
  <div id="obsCam" class="glass">
    <button id="obsNorth" aria-label="${tr('北を上に','North up')}"><span id="obsN">N</span></button>
    <button id="obsPlus" aria-label="${tr('拡大','Zoom in')}">＋</button>
    <button id="obsMinus" aria-label="${tr('縮小','Zoom out')}">−</button>
    <button id="obsLeft" aria-label="${tr('左回転','Rotate left')}">↶</button>
    <button id="obsRight" aria-label="${tr('右回転','Rotate right')}">↷</button>
    <button id="obsTilt" aria-label="${tr('俯角切替','Tilt')}">2D</button>
  </div>
  <div id="obsLegend" class="glass">${Object.keys(labels).map(k=>'<div><i style="background:'+colors[k]+'"></i>'+tr(...labels[k])+'</div>').join('')}<small>${tr('遠景の船体は拡大表示','Distant vessels enlarged')}</small></div>
  <div id="obsHelp">${!sailing?tr('ドラッグで回転　ホイールで拡大　ダブルクリックで移動','Drag to orbit · Scroll to zoom · Double-click to fly'):tr('ドラッグで移動　右ドラッグで回転・傾斜　船を選んで追跡','Drag to move · Right-drag to orbit · Select a vessel to follow')}</div>
  <div id="obsTools" class="row glass">
    <button id="obsPause"></button><div id="obsSpeeds">${times.map(s=>'<button data-rate="'+s+'">'+s+'×</button>').join('')}</div>
    <label>${tr('船を選択','Vessels')} <select id="obsFind"></select></label>
    <button id="obsNames" aria-pressed="false">${tr('船の表示','Labels')}</button>
  </div>
  <div id="obsScale"></div>
  <div id="obsPhotoCredit"><a href="https://cloudless.eox.at" target="_blank" rel="noreferrer">EOxCloudless https://cloudless.eox.at</a> by <a href="https://eox.at" target="_blank" rel="noreferrer">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016) · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Mapzen Terrain</a> · <a target="_blank" rel="noreferrer" href="https://maps.gsi.go.jp/development/ichiran.html">${tr('国内近景に地理院タイルを加工','Japan · GSI tiles, processed')}</a></div>
  <div id="obsFooter"><span>${tr('α版　実航海には使用不可','Alpha · Not for navigation')}</span>
   ${sailing?'':'<a class="geo" target="_blank" rel="noreferrer" href="globe-data.md">GEBCO · Natural Earth · NASA</a>'}
   <a target="_blank" rel="noreferrer" href="https://openwaters.io/ais/">Open Waters AIS</a>
   <a class="push" target="_blank" rel="noreferrer" href="https://openfreemap.org/">OpenFreeMap</a>
   <a target="_blank" rel="noreferrer" href="https://openmaptiles.org/">© OpenMapTiles</a>
   <a class="osm" target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
   <button id="obsCredits">${tr('出典','Info')}</button>
  </div>
  <div id="obsMore" class="glass" hidden>
    <div class="row"><b>${tr('緯度・経度で移動','Go to coordinates')}</b><button id="obsLanguage" class="push">${tr('EN','JA')}</button><button id="obsHide" aria-label="${tr('閉じる','Close')}">×</button></div>
    ${sailing?'':'<p>'+tr('青緑の印は操船できる海域です。遠景は間引いたAIS、未取得時は架空交通と明示。履歴は検索した民間船1隻の受信点間を補間します。針路不明は枠で、古い船位は暗く示します。','Mint pins open sailing areas. Overview AIS is sampled. Simulated fallback is labelled. Replay interpolates one vessel. Frames indicate unknown course. Older reports fade.')+' <a target="_blank" rel="noreferrer" href="globe-data.md">GEBCO · NASA · Natural Earth</a></p>'}
    <form id="obsGoto"><input id="obsLat" type="number" required min="-85.05" max="85.05" step="any" aria-label="${tr('緯度','Latitude')}">
    <input id="obsLon" type="number" required min="-180" max="180" step="any" aria-label="${tr('経度','Longitude')}">
    <button>${tr('移動','Go')}</button></form>
    <p>${tr('緯度、経度の順。南緯と西経はマイナス。ドラッグで移動、右ドラッグで回転・傾斜、ホイールやピンチで拡大縮小。','Latitude, longitude. Use negatives for south and west. Drag to pan, right-drag to orbit, pinch or scroll to zoom.')}</p>
    <b>${tr('α版　実航海には使用不可','Alpha · Not for navigation')}</b>
    <p><a target="_blank" rel="noreferrer" href="https://github.com/shiwaku/mlit-plateau-bldg-pmtiles">PLATEAU 2023 LOD0</a> © MLIT Project PLATEAU / Pacific Spatial Solutions / shiwaku · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> ${tr('沿岸部を抽出・加工','Coastal subset, processed')}</p>
    <p>${tr('地形はMapzen標高、建物はOpenFreeMapの外形・高さを簡略化。衛星画像は2016年の合成画像を海岸線で切り抜き、色を調整。建物高・船種・寸法・外観には推定が含まれます。鑑賞モードでは時刻に合わせて明暗を調整します。','Mapzen relief. Simplified OpenFreeMap buildings. The 2016 satellite mosaic is masked and shaded. Building heights, ship types, dimensions and appearance may be estimated. The viewer uses approximate solar illumination.')}</p>
    <p><a target="_blank" rel="noreferrer" href="https://maps.gsi.go.jp/development/ichiran.html">${tr('国土地理院 全国最新写真（シームレス）','GSI Japan seamless aerial photos')}</a> ${tr('を近景に加工使用。岸壁・港湾設備の種類、色、配置は推定です。','processed for nearby land. Quays, equipment, colours and placement are estimates.')}</p>
    <p><a target="_blank" rel="noreferrer" href="https://openfreemap.org/">OpenFreeMap</a> · <a target="_blank" rel="noreferrer" href="https://openmaptiles.org/">© OpenMapTiles</a> · Data from <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a></p>
    <p><a target="_blank" rel="noreferrer" href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen Terrain Tiles · USGS / NOAA / Copernicus · ${tr('地域別出典','Regional credits')}</a> · <a target="_blank" rel="noreferrer" href="https://cloudless.eox.at/documentation/faq">EOxCloudless 2016 · CC BY 4.0</a></p>
    <p>${tr('AISは鑑賞時に約1分ごとに再照会。操船時は出航時のみ。取得後の動きは報告速力と針路を用いた短時間の推定で、実際の現在位置や将来の航路を示しません。船型・寸法には推定を含み、遠景は拡大しています。地図の収録範囲とAISの受信状況は異なります。','Viewer snapshots refresh approximately every minute. Sailing uses departure data. Motion is extrapolated from reports, not live or predictive. Models and sizes may be estimated. Distant ships are enlarged. Map and radio coverage vary.')}</p>
    <a href="https://openwaters.io/ais/faq/license/" target="_blank" rel="noreferrer">Open Waters AIS · ${tr('利用条件','Terms')}</a><p id="obsSources"></p>
  </div>`);
  const style=document.createElement('style');style.textContent=css+(sailing?'':atlasCSS);root.append(style);document.body.append(root);
  const el=id=>root.querySelector('#obs'+id);
  const reportState=tr.message(el('State')),reportTrace=tr.message(el('Trace'));
  el('Language').onclick=()=>document.getElementById('language')?.click();
  let marineSite;
  const marine=sailing?null:cameraPanel(root,tr,signal,(lon,lat)=>moveTo(lon,lat,11.6,-1,true),c=>{marineSite=c;});
  const atlas=sailing?null:airAtlas(root,tr,signal);
  const text=(id,value)=>{const t=el(id);if(t.textContent!==value)t.textContent=value;};
  const canvas=el('Canvas'),ctx=canvas.getContext('2d');
  const base=document.createElement('canvas'),bg=base.getContext('2d',{alpha:false});
  let pose,cam,redraw=true,hits=[],hover=null,chosen=null,follow=false,names=false;
  let rate=1,paused=false,seconds=0,at=Date.now(),last=performance.now(),raf=0;
  let ships=[],query,debounce,tilesTimer,trackQuery,trackTimer,loading=false;
  let mapStatus='',res=1,notes=new Set(),result=null;
  const map=watchMap(signal,coast,()=>redraw=true,T?.cubaShore,sailing?null:T);
  let panorama=false;
  let scene,flat=false,zoomGoal,autoTilt=true,mode3=false,transition=null,anchor;
  try{scene=watchScene(T,canvas,makeBoat,map,signal,sailing?null:nearFleet);}catch{flat=true;}
  const globe=!sailing&&scene?orbitLayer(T,scene.renderer,signal,()=>redraw=true):null;
  let replay=null;
  const duration=()=>replay?.span??1800;
  const historyUI=sailing?null:replayPanel({root,signal,tr,current:()=>chosen,leave:reset,open:r=>{
    clearTimeout(debounce);query?.abort();loading=false;trackQuery?.abort();clearTimeout(trackTimer);
    replay=r;at=r.at;seconds=0;rate=60;paused=false;
    result={total:1,ships:[r.hull]};ships=result.ships;
    notes=new Set(r.data.credits);text('Sources',[...notes].join(' '));
    el('Find').replaceChildren(new Option(r.hull.name,String(r.hull.id)));
    choose(r.hull);target(r.hull,10.5,0,1600);controls();
    state(()=>tr('過去のAIS · 受信範囲のみ','Historical AIS · reported range only'));
  }});
  if(historyUI)historyUI.slider.oninput=()=>{if(replay){seconds=+historyUI.slider.value;transition=null;controls();}};
  function endReplay(){
    if(!replay)return;
    replay=null;historyUI.close();transition=null;rate=1;paused=false;seconds=0;at=Date.now();ships=[];result=null;choose(null);controls();
  }
  if(!sailing){
    const timer=setInterval(()=>{
      if(document.hidden||!globe||paused||replay||loading||debounce||transition||rate!==1||atlas?.visible)return;
      loading=true;refresh(true);
    },62000);
    signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
  }
  const minimum=()=>globe?earthZoom(canvas.clientWidth,canvas.clientHeight):Math.max(1,Math.log2(canvas.clientWidth/512)+.1);
  const departures=globeAreas.concat(points.filter(p=>p.major&&p.id));
  let idle=!!globe,selectedPlace,projection,labelAt,islLabels,launchPlace,tour=-1,tourDue=0;
  let blockers=[],lastLayout='',lastLayoutAt=0,backgroundState;
  const path=[0,10,15,16,17,24,25,9,4,7,...points.filter(p=>p.id&&!p.major).map(p=>p.i)];
  function stopTour(){
    idle=false;tour=-1;
    el('Tour')?.setAttribute('aria-pressed','false');
  }
  function tourStep(now){
    const index=path[tour++%path.length];
    place(index,true);tourDue=now+10900;
  }
  function boundSync(){map.sync(cam);redraw=true;}
  function offer(p){
    if(!p?.id||!goToArea)p=null;
    if(launchPlace===p)return;
    launchPlace=p;el('Sail').hidden=!p;
    if(p)text('Sail',tr(p.name+'で操船へ',(p.en||p.name)+' · Sail'));
  }
  el('Sail').onclick=()=>{if(launchPlace)goToArea(launchPlace);};
  const pilot=sailing?worldControls(root,el,tr,spec,startHere):null;
  const voyage=pilot?voyageClock(.25):null;
  const ease=q=>q*q*(3-2*q);
  function pitch(z){return 74*ease(clamp((z-10.8)/4.9,0,1));}
  function target(point,z,bearing,duration=1200){
    transition={start:performance.now(),from:{...pose},point,z,bearing,duration:globe?duration:900};zoomGoal=null;flat=false;autoTilt=true;
    if(globe&&z>=10.8&&!restricted(longitude(wrap(point.x)),latitude(point.y))){
      transition.arrival=camera({...pose,x:wrap(point.x),y:point.y,zoom:z,bearing,tilt:pitch(z)},cam.width,cam.height);
      if(pose.zoom<10.8||Math.abs(transition.arrival.x-pose.x)<.0002)scene.prepare(transition.arrival);
    }
    el('Help').hidden=true;
  }
  function startHere(point=pose){
    if(!point||map.water(longitude(wrap(point.x)),latitude(point.y))===false){
      text('Launch',tr('海面を選択してください','Select water'));return;
    }
    const own=pilot.start({x:wrap(point.x),y:point.y});
    if(!own)return;
    voyage.reset();at=Date.now();seconds=0;
    choose(null);paused=false;controls();
    queue(0);
    target(own,17.15,own.heading+25);
  }
  if(pilot){
    const record=()=>pilot.record(at+seconds*1000);
    const save=automatic(record,signal);signal.addEventListener('abort',save,{once:true});
    el('Save').onclick=()=>{voyage.reset();paused=true;controls();openRecords(record);};
    el('Refresh').hidden=true;
    el('Centre').onclick=()=>{pilot.follow(true);target(pilot.own,17.15,pilot.own.heading+25);};
    el('Reset').onclick=()=>{pilot.reset();transition=null;zoomGoal=null;choose(null);pose.zoom=13.5;pose.tilt=22;view();queue();};
    el('Help').hidden=true;
  }
  function use3D(){return !!scene&&!flat&&pose.zoom>=10.8;}
  function view(){
    pose.x=wrap(pose.x);pose.y=clamp(pose.y,0,1);
    pose.zoom=clamp(pose.zoom,minimum(),18.8);
    pose.tilt=clamp(pose.tilt,0,scene?82:65);
    if(globe&&restricted(longitude(pose.x),latitude(pose.y))&&pose.zoom>7.0){
      pose.zoom=7;pose.tilt=0;zoomGoal=null;offer(null);
    }
    cam=camera(pose,canvas.clientWidth,canvas.clientHeight);
    redraw=true;
  }
  function resize(){
    res=Math.min(2,devicePixelRatio||1);
    if(panorama)pose.zoom=cubaFit(canvas.clientWidth,canvas.clientHeight);
    canvas.width=base.width=Math.round(canvas.clientWidth*res);
    canvas.height=base.height=Math.round(canvas.clientHeight*res);
    ctx.setTransform(res,0,0,res,0,0);bg.setTransform(res,0,0,res,0,0);
    view();if(!pilot?.own)queue();
  }
  function renderMap(){
    redraw=false;mapStatus=use3D()&&(!globe||cam.zoom>=11.9)||globe&&cam.zoom<6?'':map.draw(bg,cam,en);
    if(globe)el('Scale').hidden=cam.zoom<6;
    if(globe)el('Tilt').hidden=cam.zoom<10.8;
    el('N').style.transform='rotate('+(-cam.bearing)+'deg)';
    text('Tilt',scene?use3D()?'2D':'3D':pose.tilt?'2D':tr('傾斜','Tilt'));
    text('MapStatus',({loading:tr('地図を読み込み中…','Loading map…'),bay:tr('地図未取得 · 収録海岸線','Offline · local coast'),offline:tr('地図を取得できません','Map unavailable')})[mapStatus]||'');
    const mp=metres(latitude(cam.y))/cam.scale,scale=distanceScale(mp*110);
    el('Scale').innerHTML='<i style="width:'+scale.metres/mp+'px"></i>'+scale.label;
  }
  function updateTraffic(){
    for(const s of ships){
      if(s.replay)continue;
      const p=motion(s,seconds);
      if(s.stopped==null){
        if((s.checked??-1)<seconds&&s.sog>0&&seconds>0){
          const lon=longitude(wrap(p.x)),lat=latitude(p.y),cuban=inCuba(lon,lat);
          s.checked=seconds+(cuban?0:2);
          const wet=cuban&&!s.observed
            ?cubaClear(map.water,lon,lat,s.length,s.beam,s.cog,longitude(wrap(s.x)),latitude(s.y))
            :map.water(lon,lat);
          if(wet===false||restricted(lon,lat))s.stopped=seconds;
        }
        if(s.stopped==null)Object.assign(s,p);
      }
    }
  }
  function advanceWorld(now){
    if(!pilot.own||paused){
      voyage.reset(now);
      if(pilot.own&&!document.hidden)pilot.update(0);
      return;
    }
    try{
      voyage.spend(voyage.read(now),dt=>{
        const step=Math.min(dt*rate,duration()-seconds);
        pilot.update(step);
        seconds=Math.min(duration(),seconds+step);
        updateTraffic();
        if(seconds>=duration()){paused=true;controls();return false;}
      });
    }catch(error){paused=true;voyage.reset();controls();console.error(error);}
  }
  function frame(now){
    if(signal.aborted)return;
    if(pilot&&document.hidden){raf=requestAnimationFrame(frame);return;}
    if(atlas?.tick(now)){last=now;raf=requestAnimationFrame(frame);return;}
    const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
    if(pilot)advanceWorld(now);
    if(globe&&tour>=0&&!paused&&now>=tourDue)tourStep(now);
    if(globe&&tour>=0&&paused){tourDue+=dt*1000;if(transition)transition.start+=dt*1000;}
    if(globe&&idle&&!paused&&!transition&&!chosen&&pose.zoom<3.5){
      pose.x+=dt*.00124;view();
    }
    if(transition){
      const {start,from,point,z,bearing,duration}=transition;
      const f=clamp((now-start)/duration,0,1),t=ease(f);
      pose.x=from.x+(wrap(point.x-from.x+.5)-.5)*t;
      pose.y=from.y+(point.y-from.y)*t;
      pose.zoom=from.zoom+(z-from.zoom)*t;
      if(globe)Object.assign(pose,flight(from,point,z,f));
      pose.tilt=globe?pitch(pose.zoom):from.tilt+(pitch(z)-from.tilt)*t;
      pose.bearing=from.bearing+((bearing-from.bearing+540)%360-180)*t;
      view();
      if(t===1){transition=null;boundSync();if(globe)queue(120);}
      else if(globe&&z>=7&&Math.min(from.zoom,z)<12.6&&f>.12&&backgroundState!==transition){
        backgroundState=transition;
        const local=camera({...pose,x:wrap(point.x),y:point.y,zoom:Math.min(8.45,z),tilt:0,bearing:0},cam.width,cam.height);
        map.sync(local);
        if(transition.arrival&&!mode3)scene.prepare(transition.arrival);
      }
    }else if(zoomGoal!=null){
      const next=pose.zoom+(zoomGoal-pose.zoom)*(1-Math.exp(-dt*14));
      if(Math.abs(zoomGoal-next)<.005){pose.zoom=zoomGoal;zoomGoal=null;}else pose.zoom=next;
      if(autoTilt&&!flat)pose.tilt=pitch(pose.zoom);
      view();
      if(anchor&&!mode3&&!use3D()&&!follow&&!pilot?.chase&&anchor.p){
        const next=ground(anchor.i,anchor.j);
        if(next){pose.x+=anchor.p.x-next.x;pose.y+=anchor.p.y-next.y;view();}
      }
      if(zoomGoal==null){anchor=null;queue();}
    }
    if(!pilot&&!paused&&(globe||result&&ships.length)){
      seconds=Math.min(duration(),seconds+dt*rate);
      if(seconds===duration()){paused=true;controls();}
    }
    if(replay){
      const ok=historyUI.update(seconds),s=replay.hull;
      ships=ok?[s]:[];
      text('Id',ok?tr('受信 ','Report ')+stamp(s.seen)+' UTC':tr('受信なし','No report'));
      text('Speed',ok&&s.reportedSog!=null?s.sog.toFixed(1)+' kt':'—');
      text('Course',ok&&s.reportedCog!=null?deg(s.cog):'—');
      text('Type',tr(...labels[s.kind])+tr('（船型推定）',' (estimated)'));
    }
    if(!pilot)updateTraffic();
    const tracked=pilot?.chase?pilot.own:follow&&chosen;
    if(!transition&&tracked&&(Math.abs(tracked.x-pose.x)+Math.abs(tracked.y-pose.y))*cam.scale>.2){
      pose.x=tracked.x;pose.y=tracked.y;view();
      if(!tilesTimer)tilesTimer=setTimeout(()=>{tilesTimer=null;map.sync(cam);},220);
      if(!loading&&!debounce&&result?.anchor&&Math.hypot(wrap(cam.x-result.anchor.x+.5)-.5,cam.y-result.anchor.y)*cam.scale>Math.min(cam.width,cam.height)*.18)queue();
    }
    if(redraw)renderMap();
    const clock=at+seconds*1000;
    const night=daylight(clock,{lon:longitude(cam.x),lat:latitude(cam.y)})<.5;
    if(mode3!==use3D()){
      mode3=use3D();if(scene){scene.panel.hidden=!mode3&&!globe;if(!mode3){scene.clear();globe?.reset();if(transition?.arrival)scene.prepare(transition.arrival);}}
      root.classList.toggle('realView',mode3);
    }
    let project;
    if(mode3){
      projection=null;
      ctx.clearRect(0,0,cam.width,cam.height);
      const arrival=globe&&transition?.arrival&&now-transition.start>transition.duration*.4?transition.arrival:null;
      const frame3=scene.draw(cam,ships,pilot?.own,clock,arrival);
      project=frame3.project;
      hits=frame3.hits;
      if(globe&&cam.zoom<11.9&&mapStatus!=='offline'&&(mapStatus!=='loading'||map.localPath(longitude(cam.x),latitude(cam.y)))){
        ctx.save();ctx.globalAlpha=1-smooth((cam.zoom-10.8)/1.1);
        ctx.drawImage(base,0,0,cam.width,cam.height);if(night){ctx.fillStyle='#02143180';ctx.fillRect(0,0,cam.width,cam.height);}ctx.restore();
      }
      if(globe)for(const p of hits)if(p.ship.observed&&p.ship.reportedCog==null){
        ctx.save();ctx.strokeStyle='#ffd887';ctx.lineWidth=1.6;
        ctx.strokeRect(p.x-6,p.y-6,12,12);ctx.restore();
      }
      const tileState={loading:tr('地形を読み込み中','Loading terrain'),missing:tr('地図の一部を取得できません','Map incomplete'),limited:tr('画像・標高の一部を簡略表示','Simplified terrain')}[frame3.state];
      text('MapStatus',tileState||(globe?tr('遠景の船は拡大表示','Distant vessels enlarged'):tr('昼景 · 遠景の船は拡大表示','Daylight · Distant vessels enlarged')));
      ctx.save();ctx.globalAlpha=.6;
      if(!globe)drawTrack(ctx,frame3,chosen);
      ctx.restore();
      ctx.save();drawNames(ctx,cam,hits,chosen,names);ctx.restore();
    }else if(globe){
      scene.panel.hidden=false;
      projection=globe.draw(cam,clock);
      ctx.clearRect(0,0,cam.width,cam.height);
      const blend=smooth((cam.zoom-6.3)/3.65);
      if(blend&&mapStatus!=='offline'&&(mapStatus!=='loading'||cam.zoom>=10.25&&map.localPath(longitude(cam.x),latitude(cam.y)))){
        ctx.save();ctx.globalAlpha=blend;ctx.drawImage(base,0,0,cam.width,cam.height);if(night){ctx.fillStyle='#02143180';ctx.fillRect(0,0,cam.width,cam.height);}ctx.restore();
      }
      if(!projection.ready||projection.failed)text('MapStatus',projection.failed?tr('地形画像の一部を取得できません','Terrain incomplete'):tr('地形を準備中','Loading terrain'));
      project=(x,y)=>projection.project(longitude(x),latitude(y));
      hits=traces(ctx,projection,ships,clock,cam.zoom);
    }else{
    ctx.drawImage(base,0,0,cam.width,cam.height);
    if(night){ctx.fillStyle='#04122536';ctx.fillRect(0,0,cam.width,cam.height);}
    drawMarks(ctx,cam,aids,clock,night);
    hits=visibleHulls(cam,ships);
    drawHulls(ctx,cam,hits,chosen,hover,names);
    if(pilot?.own){
      const s=pilot.own,[x,y]=cam.project(s.x,s.y);
      ctx.save();ctx.translate(x,y);ctx.rotate((s.heading-cam.bearing)*Math.PI/180);
      ctx.fillStyle='#ffd06e';ctx.strokeStyle='#112638';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(10,11);ctx.lineTo(0,7);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    }
    if(globe){
      trails(ctx,project,ships,seconds,chosen,clock);
      const proj=projection?projection.project:(lon,lat)=>{const p=mercator(lon,lat);return project(p.x,p.y);};
      const gulfView=selectedPlace?.name===gulfOverview&&cam.zoom<7&&!transition;
      if(gulfView)gulfLines(ctx,proj);
      const layout=[cam.width,cam.height,!!chosen,!!launchPlace,mode3].join('/');
      if(layout!==lastLayout||now-lastLayoutAt>700){
        blockers=[...root.querySelectorAll('.glass,#obsSail,#obsHelp,#obsFooter,#obsScale'),document.getElementById('homePort')].filter(o=>o&&!o.hidden&&o.offsetWidth).map(o=>{const r=o.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];});
        lastLayout=layout;lastLayoutAt=now;
      }
      const avoid=hits.filter(p=>p.length>10).map(p=>[p.x-14,p.y-14,p.x+14,p.y+14]);
      islLabels=islandMap(ctx,{lon:longitude(cam.x),lat:latitude(cam.y),w:cam.width,h:cam.height,
        scale:256*2**cam.zoom/360,xy:proj,en,avoid:blockers.concat(avoid),outlines:!mode3});
      cameraBadge(ctx,proj,marineSite,avoid);
      labelAt=placeLabels(ctx,cam,proj,labelPoints,[...aids,...map.marks()],en,blockers.concat(avoid),selectedPlace?.name===gulfOverview?null:selectedPlace);
      text('JST',new Date(clock+32400000).toISOString().slice(5,10).replace('-','/')+'  '+stamp(clock+32400000)+' JST');
      if(!transition)offer(gulfView?gulfDeparture:chosen?sailingAt(departures,longitude(wrap(chosen.x)),latitude(chosen.y)):pose.zoom>=9?sailingAt(departures,longitude(cam.x),latitude(cam.y)):null);
    }
    if(!globe||mode3)watchSignals(ctx,cam,hits,chosen,night);
    text('Clock',stamp(clock));
    text('Date',new Date(clock).toISOString().slice(5,10).replace('-','/')+' UTC');
    text('Count',ships.length?tr('画面内 '+hits.length+' 隻 ／ '+(result?.fallback?'模擬 ':'取得 ')+result.total+' 隻',hits.length+' visible / '+result.total+(result?.fallback?' simulated':' received'))+(globe&&result?.unlocated?tr(' · 位置不明 ',' · Unlocated ')+result.unlocated:''):'');

    if(chosen)text('Trail',replay?tr('10分超の欠測をつなぎません','Gaps over 10 min omitted'):chosen.stopped!=null?tr('岸線付近で推定移動を停止','Stopped near land'):tr('黄破線 · '+(chosen.observed?'取得後の推定移動':'模擬航跡'),'Gold dashes · simulated motion'));
    raf=requestAnimationFrame(frame);
  }
  function controls(){
    text('Pause',seconds===duration()?'↺':paused?'▶':'Ⅱ');
    el('Pause').ariaLabel=seconds===duration()?tr('最初から','Rewind'):paused?tr('再生','Play'):tr('一時停止','Pause');
    const desired=replay?[1,60,300,900]:times;
    [...el('Speeds').children].forEach((b,i)=>{b.dataset.rate=desired[i];b.textContent=desired[i]+'×';});
    for(const b of el('Speeds').children)b.setAttribute('aria-pressed',+b.dataset.rate===rate);
  }
  function state(msg,alt=false){
    reportState(msg);el('State').classList.toggle('alt',alt);
  }
  function queue(ms=650){
    if(replay){clearTimeout(tilesTimer);tilesTimer=setTimeout(boundSync,120);return;}
    if(globe&&transition)return;
    if(pilot&&!pilot.own){
      clearTimeout(debounce);query?.abort();query=null;loading=false;
      ships=[];result=null;seconds=0;at=Date.now();
      state(()=>tr('自船を配置するとAISを取得','AIS loads on departure'));
      clearTimeout(tilesTimer);tilesTimer=setTimeout(()=>{tilesTimer=null;map.sync(cam);redraw=true;},100);
      return;
    }
    if(pilot&&loading)return;
    const inSnapshot=result?.anchor&&Math.abs(wrap(cam.x-result.anchor.x+.5)-.5)<(result.anchor.extent[2]-result.anchor.extent[0])*.5&&cam.y>=result.anchor.extent[1]&&cam.y<=result.anchor.extent[3];
    if((pilot?.own||paused&&inSnapshot||follow&&!chosen?.coarse)&&result&&!result.tooWide){
      clearTimeout(tilesTimer);tilesTimer=setTimeout(()=>{tilesTimer=null;map.sync(cam);redraw=true;},100);return;
    }
    clearTimeout(debounce);query?.abort();loading=true;
    state(()=>tr('表示範囲のAISを照会中…','Loading visible AIS…'));
    debounce=setTimeout(refresh,ms);
    clearTimeout(tilesTimer);tilesTimer=setTimeout(()=>{tilesTimer=null;map.sync(cam);redraw=true;},Math.min(ms,115));
  }
  function worldFleet(){
    ships=exampleTraffic(at);
    result={atlas:true,fallback:true,total:ships.length,ships,at};
    el('Find').replaceChildren(new Option(tr('一覧','List'),''),...ships.map(s=>new Option(s.name,s.id)));
    showSnapshot(result);
  }
  function showSnapshot(r){
    if(r.wide)return state(()=>tr('広域AIS · 間引き ','AIS sample ')+stamp(r.at)+' UTC'+(r.partial?tr(' · 欠測',' · gaps'):tr(' · 以後推定',' · estimated')),r.partial);
    if(r.atlas)return state(()=>tr('広域 · 架空交通　拡大でAIS取得','Simulated · Zoom for AIS'));
    if(r.tooWide)return state(()=>tr('拡大すると船が表示されます','Zoom in to load vessels'));
    if(!r.fallback)return state(()=>snapshotLabel(r,en),r.truncated);
    state(()=>r.reason==='rate'?tr('照会上限 · 架空交通','Rate limit · simulated'):r.reason==='empty'?tr('AIS該当なし · 架空交通','No AIS · simulated'):tr('AIS取得失敗 · 架空交通','AIS unavailable · simulated'),true);
  }
  async function refresh(periodic=false){
    if(replay)return;
    debounce=null;
    const ctrl=query=new AbortController(),area=cam;
    // World sailing uses one departure snapshot irrespective of camera zoom.
    const start=pilot?.own,span=start?4200/metres(latitude(start.y)):0;
    const bounds=start?[longitude(start.x-span),latitude(start.y+span),longitude(start.x+span),latitude(start.y-span)]:cubaBounds(area.bounds);
    if(nearCuba(bounds)&&map.cubaReady()){
      await Promise.race([map.cubaReady(),new Promise(resolve=>setTimeout(resolve,3000))]);
      if(ctrl.signal.aborted||signal.aborted)return;
    }
    let r=await (globe&&area.zoom<7.1?wideAIS(area,ctrl.signal):observerAIS(bounds,ctrl.signal,map.water)).catch(()=>null);
    if(ctrl.signal.aborted||signal.aborted)return;
    if(!r&&!globe){loading=false;state(()=>tr('AIS取得失敗','AIS unavailable'),true);return;}
    if(!r||globe&&(r.wide&&!r.ships.length||r.tooWide)){
      loading=false;
      if(!chosen){worldFleet();showSnapshot(result);}else state(()=>tr('AIS欠測 · 前回取得分','Missing AIS · prior report'),true);
      return;
    }
    if(periodic&&chosen?.observed&&(r.fallback||!r.ships.some(s=>s.id===chosen.id))){
      loading=false;state(()=>tr('追跡船は欠測 · 最終受信 ','Target missing · last report ')+stamp(chosen?.seen??at)+' UTC',true);return;
    }
    loading=false;
    const was=chosen,remain=follow;
    const previous=ships;
    result=r;result.total=r.ships.length;
    result.anchor=area;notes=new Set(r.credits);
    // Refresh the viewport, not the tracked ship's clock. Preserve its motion on a camera change.
    const keep=was&&was.observed===!r.fallback&&!r.tooWide;
    if(!pilot&&(!keep||periodic)){at=r.at;seconds=0;}
    if(!sailing)labelViewerReports(r.ships,keep?was:null);
    else for(const s of r.ships)if(needsLatin(s.name)){
      s.localName=s.name;
      s.name=tr(s.localName,'AIS '+s.id);
    }
    ships=keep&&r.fallback&&remain?previous:r.ships.map(s=>{
      if(keep&&s.id===was.id){
        if(periodic||was.coarse&&!s.coarse){
          const origin=mercator(s.lon,s.lat);
          Object.assign(was,prepareHull(s),origin,{origin,acquiredAt:r.at,coarse:!!s.coarse,stopped:null,checked:-1});
          text('Id',tr('受信 ','Report ')+stamp(s.seen)+' UTC');
          text('Speed',s.reportedSog==null?'—':s.sog.toFixed(1)+' kt');text('Course',s.reportedCog==null?'—':deg(s.cog));
        }
        return was;
      }
      const origin=mercator(s.lon,s.lat);
      return {...prepareHull(s),origin,...origin,acquiredAt:r.at};
    });
    if(keep&&!ships.includes(was)&&remain)ships.push(was);
    if(keep&&r.fallback)result.total=ships.length;
    if(keep&&was.observed)for(const credit of was.credits??[])notes.add(credit);
    el('Find').replaceChildren(new Option(tr('一覧','List'),''),...ships.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(s=>new Option(s.name,String(s.id))));
    text('Sources',[...notes].join(' '));
    if(!ships.includes(was))choose(null);
    else {el('Find').value=String(was.id);if(remain)follow=true;}
    showSnapshot(r);
    controls();
  }
  function place(i,auto=false){
    const [,,lon,lat,zoom]=stops[i];
    if(globe){
      if(!auto)stopTour();
      if(i===27){overview();return;}
      selectedPlace=points.find(p=>p.i===i);
      if(!selectedPlace)selectedPlace=null;
    }
    const overviewZoom=Math.log2(Math.min(canvas.clientWidth*.87,canvas.clientHeight*.68)*360/(512*24));
    moveTo(lon,lat,stops[i][0]===gulfOverview?overviewZoom:zoom,i);
  }
  function overview(){
    marine?.();
    endReplay();
    choose(null);selectedPlace=null;offer(null);
    el('Place').value='27';el('Scale').hidden=true;
    const point=mercator(139.75,35.25);
    if(!pose){pose={...point,bearing:0,tilt:0,zoom:minimum()};view();}
    else target(point,minimum(),0,2700);
    if(!result?.ships?.length||result?.fallback)worldFleet();
    controls();
  }
  function moveTo(lon,lat,zoom,stop=-1,fromCamera=false){
    endReplay();
    if(globe){
      if(restricted(lon,lat)){state(()=>tr('この場所は対象外です','Outside coverage'));return;}
      clearTimeout(debounce);query?.abort();loading=false;
      if(stop===-1){stopTour();selectedPlace=null;}
      choose(null);offer(null);
      if(!fromCamera)marine?.(lon,lat,stops[stop]?.slice(0,2)??['選択地点','Selected point']);
      el('Place').value=String(stop);
      const strait=stop>=0&&/海峡|水道|運河/.test(stops[stop][0]);
      const z=zoom===null?cubaFit(canvas.clientWidth,canvas.clientHeight):strait?Math.min(12.1,zoom):zoom>=12?Math.max(zoom,14.35):zoom;
      target(mercator(lon,lat),z,0,tour>=0?6200:2600);return;
    }
    if(!fromCamera)marine?.(lon,lat,stops[stop]?.slice(0,2));
    pilot?.reset();transition=null;zoomGoal=null;autoTilt=true;flat=false;
    choose(null);ships=[];hits=[];result=null;seconds=0;paused=false;at=Date.now();controls();
    panorama=zoom===null;
    const z=panorama?cubaFit(canvas.clientWidth,canvas.clientHeight):zoom<6?zoom:Math.max(zoom,14.35);
    pose={...mercator(lon,lat),zoom:z,bearing:0,tilt:scene?pitch(z):panorama||zoom<6?0:43};
    el('Place').value=String(stop);
    el('Find').replaceChildren(new Option(tr('一覧','List'),''));
    view();map.sync(cam);queue(220);
  }
  async function trace(s){
    if(!s.observed){reportTrace(()=>tr('架空交通 · 模擬航跡','Simulated vessel'));return;}
    const now=performance.now();
    while(trackRequests.length&&trackRequests[0]<=now-61000)trackRequests.shift();
    if(trackRequests.length>=12){
      reportTrace(()=>tr('実航跡の照会待ち','Waiting for track request'));
      trackTimer=setTimeout(()=>trace(s),Math.max(100,trackRequests[0]+61100-now));return;
    }
    const ctrl=trackQuery=new AbortController();
    reportTrace(()=>tr('過去1時間の実航跡を照会中…','Loading last hour of track…'));
    trackRequests.push(now);
    const args=new URLSearchParams({from:new Date(s.seen-3600000).toISOString(),to:new Date(s.seen+1000).toISOString(),interval:'30'});
    try{
      const data=await withinDeadline(7200,async deadline=>{
        const r=await fetch('https://ais.openwaters.io/v1/vessels/'+s.id+'/track?'+args,{
          signal:AbortSignal.any([ctrl.signal,deadline]),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
        if(!r.ok)throw Error('No AIS track');
        return r.json();
      });
      if(ctrl.signal.aborted)return;
      s.credits=new Set([observerSource(s.source)]);
      s.track=trackPoints(data,s,source=>{
        const credit=observerSource(source);
        if(credit){notes.add(credit);s.credits.add(credit);}
        return !!credit;
      });
      text('Sources',[...notes].join(' '));
    }catch{if(ctrl.signal.aborted)return;}
    reportTrace(()=>s.track?.some(p=>!p.start)?tr('青緑実線 · 過去1時間の実航跡','Mint line · past hour of AIS'):tr('実航跡は未取得','No observed track available'));
  }
  function followToggle(on){
    follow=on;
    text('Follow',on?tr('追跡を解除','Stop following'):tr('この船を追跡','Follow this vessel'));
    el('Follow').setAttribute('aria-pressed',on);
  }
  function describe(s){
    text('Name',s.name);
    const status=({1:['錨泊','At anchor'],2:['運転不自由','Not under command'],3:['操縦性能制限','Restricted manoeuvrability'],4:['喫水制限','Constrained by draught'],5:['係留','Moored'],6:['乗揚','Aground'],7:['漁ろう中','Fishing'],8:['帆走中','Sailing']})[s.navStatus];
    const estimated=s.observed&&(s.kindEstimated||s.kind==='container'||s.kind==='ferry'||s.kind==='tug'&&s.type!==52);
    text('Type',tr(...labels[s.kind])+(estimated?tr('型（推定）',' (est.)'):'')+(status?' · '+tr(...status):''));
    el('Type').style.color=s.color;
    text('Id',s.observed?(!sailing?tr('受信 ','Report '):'MMSI '+s.id+' · ')+stamp(s.seen)+' UTC'+(s.acquiredAt-s.seen>=900000?tr(' · 15分以上前',' · 15+ min old'):''):tr('架空交通','Simulated traffic'));
    text('Speed',s.observed&&s.reportedSog==null?'—':s.sog.toFixed(1)+' kt');
    text('Course',s.observed&&s.reportedCog==null?tr('不明','Unknown'):deg(s.cog));
    const dest=s.destination;
    const translated=dest&&needsLatin(dest)?stops.find(p=>p[0]===dest)?.[1]||'No English name':dest;
    text('Dest',dest?tr(dest,translated):tr('未報告','Not reported'));
    text('Size',(s.lengthEstimated||s.beamEstimated?tr('約 ','≈ '):'')+Math.round(s.length)+' × '+Math.round(s.beam)+' m');
  }
  function choose(s){
    if(replay&&s!==replay.hull){reset();return;}
    if(transition?.point===chosen)transition=null;
    trackQuery?.abort();clearTimeout(trackTimer);
    chosen=s;followToggle(false);el('Info').hidden=!s;
    el('Find').value=s?String(s.id):'';
    if(!s){for(const k of ['Type','Id','Name','Dest','Course','Size','Trail'])text(k,'');return;}
    panorama=false;
    el('Help').hidden=true;
    if(globe){stopTour();selectedPlace=null;}
    describe(s);
    if(s.replay)reportTrace(()=>tr('青緑 · 直近1時間の受信航跡','Mint · last hour of history'));else trace(s);
    pilot?.follow(false);followToggle(true);
    const framing=Math.min(cam.height/1.78,cam.width*.90);
    const z=clamp(Math.log2(metres(s.lat)*framing/(512*s.length)),14.7,18.8);
    target(s,z,s.heading+33,pose.zoom<8?3700:1300);
  }
  function reset(){
    endReplay();
    result=null;ships=[];seconds=0;at=Date.now();choose(null);
    map.retry();queue(0);
  }
  el('Place').add(new Option(tr('自由移動','Custom'),'-1'));
  stops.forEach((s,i)=>el('Place').add(new Option(s[+en],String(i))));
  el('Place').onchange=e=>{if(+e.target.value>=0)place(+e.target.value);else {marine?.();more(true);}};
  if(globe){
    el('Islands').onclick=()=>{stopTour();openIsland(null,en,r=>moveTo(r.lon,r.lat,12));};
    el('Earth').onclick=()=>{stopTour();overview();};
    el('Tour').onclick=()=>{
      if(tour>=0){stopTour();transition=null;queue();return;}
      stopTour();paused=false;controls();tour=0;tourStep(performance.now());el('Tour').setAttribute('aria-pressed','true');
    };
    root.addEventListener('pointerdown',e=>{idle=false;if(e.target!==el('Tour')&&!el('Tools').contains(e.target)&&tour>=0){stopTour();transition=null;}},{capture:true});
    canvas.ondblclick=e=>{
      const p=ground(e.clientX,e.clientY);if(!p)return;
      stopTour();choose(null);selectedPlace=null;
      moveTo(longitude(wrap(p.x)),latitude(p.y),Math.min(18.8,cam.zoom+4));
    };
  }
  el('Refresh').onclick=reset;
  el('Pause').onclick=()=>{
    voyage?.reset();
    if(seconds>=duration()){seconds=0;for(const s of ships){s.stopped=null;s.checked=-1;}paused=false;}else paused=!paused;
    controls();
  };
  for(const b of el('Speeds').children)b.onclick=()=>{rate=+b.dataset.rate;controls();};
  el('Find').onchange=e=>{
    const s=ships.find(s=>String(s.id)===e.target.value);
    choose(s||null);
  };
  el('Names').onclick=()=>el('Names').setAttribute('aria-pressed',names=!names);
  el('Close').onclick=()=>choose(null);
  el('Follow').onclick=()=>{
    followToggle(!follow);
    if(follow){pilot?.follow(false);target(chosen,Math.max(pose.zoom,16.8),chosen.heading+33);}
    else transition=null;
  };
  function more(open){
    el('More').hidden=!open;
    el('Lat').value=latitude(pose.y).toFixed(5);el('Lon').value=longitude(pose.x).toFixed(5);
  }
  el('Move').onclick=el('Credits').onclick=()=>more(el('More').hidden);
  el('Hide').onclick=()=>more(false);
  el('Goto').onsubmit=e=>{e.preventDefault();moveTo(+el('Lon').value,+el('Lat').value,12.7);more(false);};
  function moved(){
    panorama=false;
    el('Help').hidden=true;
    if(!follow){if(el('Place').value!=='-1')marine?.();el('Place').value='-1';selectedPlace=null;}
    view();queue();
  }
  function orbit(bearing,tilt){
    transition=null;pose.bearing=bearing;pose.tilt=tilt;moved();
  }
  function ground(i,j){
    if(globe&&!mode3)return globeProjection(cam).pick(i,j);
    if(mode3&&scene)return scene.ground(i,j,cam);
    return cam.ground(i,j);
  }
  function zoom(by,i=cam.width/2,j=cam.height/2){
    if(globe)stopTour();
    panorama=false;
    transition=null;el('Help').hidden=true;
    anchor={i,j,p:ground(i,j)};
    zoomGoal=clamp((zoomGoal??pose.zoom)+by,minimum(),18.8);
  }
  el('Plus').onclick=()=>zoom(.8);el('Minus').onclick=()=>zoom(-.8);
  el('North').onclick=()=>orbit(0,pose.tilt);
  el('Left').onclick=()=>orbit(pose.bearing-20,pose.tilt);
  el('Right').onclick=()=>orbit(pose.bearing+20,pose.tilt);
  el('Tilt').onclick=()=>{
    flat=mode3;autoTilt=true;
    if(!flat&&scene)pose.zoom=Math.max(13.6,pose.zoom);
    orbit(pose.bearing,scene?flat?0:pitch(pose.zoom):pose.tilt?0:48);
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{e.preventDefault();zoom(clamp(-e.deltaY*(e.deltaMode?.04:.002),-1,1),e.clientX,e.clientY);};
  const pointers=new Map();
  let gesture=null;
  const pair=()=>{
    const [a,b]=pointers.values();
    return {span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(a.y-b.y,a.x-b.x)};
  };
  const hit=e=>pickHull(hits,e.clientX,e.clientY,e.pointerType==='touch'?16:7);
  canvas.onpointerdown=e=>{
    transition=null;zoomGoal=null;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});more(false);
    gesture={view:cam,pose:{...pose},x:e.clientX,y:e.clientY,rotate:e.button===2||e.shiftKey,pair:pointers.size>1?pair():null};
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId)){hover=hit(e);canvas.style.cursor=hover?'pointer':'grab';return;}
    if(!gesture)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const g=gesture,a=e.clientX-g.x,b=e.clientY-g.y;
    if(g.pair&&pointers.size>1){
      const p=pair();pose.zoom=g.pose.zoom+Math.log2(p.span/g.pair.span);
      if(autoTilt&&!flat)pose.tilt=pitch(pose.zoom);
      pose.bearing=g.pose.bearing+(g.pair.angle-p.angle)*180/Math.PI;
    }else if(!g.pair&&Math.hypot(a,b)>3){
      if(g.rotate||pilot?.chase){pose.bearing=g.pose.bearing+a*.28;pose.tilt=g.pose.tilt-b*.22;autoTilt=false;}
      else if(globe&&g.pose.zoom<10.8){
        followToggle(false);const r=globeProjection(g.view).r;
        const phi=latitude(g.pose.y),c=Math.cos(phi*Math.PI/180);
        Object.assign(pose,mercator(longitude(g.pose.x)-(a*g.view.co-b*g.view.si)*180/(Math.PI*r*Math.max(.17,c)),
          phi+(b*g.view.co+a*g.view.si)*180/(Math.PI*r)));
      }
      else{followToggle(false);Object.assign(pose,g.view.ground(g.view.width/2-a,g.view.height/2-b));}
    }else return;
    g.moved=true;hover=null;moved();
  };
  canvas.onpointerup=e=>{
    if(gesture&&!gesture.moved&&!gesture.pair&&!gesture.rotate){
      const pin=globe&&labelAt?.(e.clientX,e.clientY);
      const island=globe&&islandHit(islLabels,e.clientX,e.clientY);
      if(island)openIsland(island,en,r=>moveTo(r.lon,r.lat,12));
      else if(pin){if(pin.light)moveTo(pin.p.lon,pin.p.lat,16);else place(pin.p.i);}
      else if(pilot&&!pilot.own)startHere(ground(e.clientX,e.clientY));else choose(hit(e));
    }
    pointers.delete(e.pointerId);gesture=null;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);gesture=null;};
  window.addEventListener('keydown',e=>{
    if(globe)stopTour();
    if(atlas?.visible){if(e.code==='Escape')atlas.escape();return;}
    if(e.code==='Escape'&&el('Archive')&&!el('Archive').hidden){el('Archive').querySelector('[data-hide]').click();return;}
    if(e.code==='Escape'){if(!el('More').hidden)more(false);else if(chosen)choose(null);else home();return;}
    if(/^(SELECT|INPUT|BUTTON)$/.test(e.target.tagName))return;
    const d={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.code];
    if(d){followToggle(false);Object.assign(pose,cam.ground(cam.width/2+d[0],cam.height/2+d[1]));moved();}
    if(e.code==='Space'){e.preventDefault();el('Pause').click();}
    if(e.key==='+')zoom(.5);if(e.key==='-')zoom(-.5);
  },{signal});
  window.addEventListener('uraga-language',()=>{
    en=document.documentElement.lang==='en';tr.refresh();lastLayout='';redraw=true;
    el('Place').options[0].text=tr('自由移動','Custom');
    stops.forEach((s,i)=>el('Place').options[i+1].text=s[+en]);
    if(launchPlace)text('Sail',tr(launchPlace.name+'で操船へ',watchPlace(launchPlace)+' · Sail'));
    if(!replay&&el('Find').options.length)el('Find').options[0].text=tr('一覧','List');
    for(const s of ships)if(s.localName){
      s.name=tr(s.localName,'AIS '+s.id);
      const entry=el('Find').querySelector('option[value="'+s.id+'"]');
      if(entry)entry.text=s.name;
    }
    if(chosen)describe(chosen);
    followToggle(follow);controls();
  },{signal});
  window.addEventListener('resize',resize,{signal});
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(raf);clearTimeout(debounce);clearTimeout(tilesTimer);clearTimeout(trackTimer);
    query?.abort();trackQuery?.abort();root.remove();
  },{once:true});
  if(globe)overview();else place(sailing?10:0);
  resize();
  if(pilot&&saved?.kind==='world'&&!restricted(longitude(saved.x),latitude(saved.y))){
    at=saved.epoch;seconds=0;pilot.resume(saved);paused=true;controls();
    target(pilot.own,17.15,pilot.own.heading+25);
  }
  queue(200);canvas.focus();frame(last);
  if(pilot)watchVoyage(voyage,advanceWorld,()=>{
    cancelAnimationFrame(raf);redraw=true;raf=requestAnimationFrame(frame);
  },signal);
}
document.currentScript.areaData=openWatch;
