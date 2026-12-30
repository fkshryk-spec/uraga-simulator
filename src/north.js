import css from './north.css';
import {routes,notes,ports} from './north-routes.js';
import {loadLand,isLand} from './north-land.js';
import {iceLaw,fetchIce} from './north-ice.js';
import {chart,initial,polar,fleet,embark,limits,advance,sampleState,status,offset,rejoin,groupFor,panamaHandoff} from './north-voyage.js';
import {forecast,loadWeather} from './north-weather.js';
import {chartView} from './north-map.js';
import {gulfTarget} from './gulf-targets.js';
import {newScene} from './north-scene.js';

const regions={ne:'北東航路',nw:'北西航路',is:'アイスランド',fk:'フォークランド',cu:'キューバ',gulf:'米国湾岸'};
const names={ne:'ロシア北岸',nw:'カナダ北極諸島',is:'アイスランド一周',fk:'Falkland Islands / Islas Malvinas',cu:'カリブ海・メキシコ湾',gulf:'米国湾岸・エネルギー航路'};
const gulfNote='海外民間船のみ。超大型原油船は海上原油港・沖合から。旧閘門へ接続できるのは180m級のみ。新閘門と欧州の到着港は未収録。';
const rates=[1,5,20,100,600,3600,14400];
const storage='uraga.ocean.v1';
const utc=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const nm=d=>(d/1852).toFixed(d<18520?1:0)+' NM';
const select=(id,name,choices={})=>'<label>'+name+'<select id="'+id+'">'+options(choices)+'</select></label>';
const options=obj=>Object.entries(obj).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
const timeOptions=Object.fromEntries(rates.map(r=>[r,r.toLocaleString()+' 倍']));
const attribution='<a target="_blank" rel="noopener" href="https://open-meteo.com/">Open-Meteo</a> · Copernicus Marine / ECMWF / NOAA / DWD · ECCC GeoMet · GSHHG / GEBCO　<a href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/OCEAN.md" target="_blank" rel="noopener">出典・推定範囲 ↗</a>';
const setup=`
<div id="expSetup">
  <div class="expHead"><span>URAGA　/　OCEAN PASSAGES</span><b>遠洋航海</b><button id="loadTrip" hidden>保存した航海を再開</button></div>
  <div class="expTabs">${Object.entries(regions).map(([k,v])=>'<button data-region="'+k+'">'+v+'</button>').join('')}</div>
  <div class="expBody">
   <div class="expOverview">
    <div class="expLabel"><strong id="areaTitle"></strong><span id="totalMiles"></span></div>
    <canvas id="expChart"></canvas>
    <div id="gulfChartTools" hidden><button id="gulfZoom" type="button">出航点・接岸目標を拡大</button><small id="gulfKey"></small></div>
    <div class="expLabel"><small id="coastStatus">海岸線を読み込み中…</small><small>海図ではありません</small></div>
    <small class="polar"><span style="color:#7af5d5">━ 単独可</span>　<span style="color:#ffce7f">━ 条件付き</span>　<span style="color:#86b6ff">━ 要護衛</span>　<span style="color:#ff877e">━ 不可</span>　━ 情報不足（模擬判定）</small>
    <div id="expGuide"></div><div id="expRule"></div>
    <a id="gulfSource" hidden href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/GULF.md" target="_blank" rel="noopener">米国湾岸の出典・推定範囲 ↗</a>
    <small>航路・交通・景観・性能・航行判定は模擬用です。実航海には使用できません。</small>
    <small>${attribution}</small>
   </div>
   <div class="expInputs">
    ${select('trip','航路')}
    <div class="pair">${select('fromLeg','開始区間')}${select('toLeg','目的地')}</div>
    <div class="pair">${select('season','時期')}${select('hull','自船')}</div>
    <div id="shipSummary"></div>
    <details id="more"><summary>詳しい設定　船団・気象・時間倍率</summary>
     <div class="pair polar">${select('formation','編成',{normal:'通常船団',solo:'単独',assist:'補助砕氷船付き',tow:'近接曳航'})}
      ${select('role','船団内の位置',{merchant:'護衛される商船',lead:'先導砕氷船',tail:'最後尾'})}
      ${select('mode','海氷',{live:'一次情報優先',estimate:'季節推定',manual:'手動'})}
      ${select('manual','手動密接度',Object.fromEntries(Array.from({length:11},(_,i)=>[i,i+' / 10'])))}
      ${select('easy','航行条件',{yes:'遊びやすさ優先',no:'現実寄り'})}
      ${select('permit','通航許可（模擬）',{yes:'取得済み',no:'期間外'})}
     </div>
     <div class="pair">
       ${select('weather','気象・海象',{live:'実天候優先',estimate:'推定天候',manual:'手動天候'})}
       ${select('phenomenon','手動天候',Object.fromEntries(['晴れ','曇り','霧','雨','みぞれ','降雪','地吹雪','吹雪','凍雨'].map(s=>[s,s])))}
       ${select('rate','時間倍率',timeOptions)}
       <label class="tick"><input id="lightSnow" type="checkbox">降雪描画を軽くする</label>
       <label class="polar tick"><input id="water" type="checkbox" checked>船首の融雪散水</label>
     </div>
     <div id="formationList"></div>
    </details>
    <div id="brief"></div>
    <div id="tripError" role="status"></div>
    <button id="departNorth">おすすめ設定で出航</button>
    <details id="legTableBox" class="polar"><summary>区間ごとの氷況と航行判定</summary><div id="legTable"></div></details>
    <details><summary>港と入港条件</summary><div id="expPorts"></div></details>
   </div>
  </div>
</div>`;
const helm=`
<div id="expSail" hidden>
 <canvas id="expSea"></canvas><canvas id="expPrecip"></canvas>
 <div id="expTop" class="frost"><b id="expLocation"></b><span id="expTime"></span><small id="expPos"></small></div>
 <div id="expData" class="frost"><b id="expWx"></b><span id="expIce"></span><small id="expAge"></small>
 <details><summary>気象・船団・入港情報</summary>
 ${select('underway','天候変更', {live:'実天候優先',estimate:'推定天候',...Object.fromEntries(['晴れ','曇り','霧','雨','みぞれ','降雪','地吹雪','吹雪','凍雨'].map(k=>[k,'手動 · '+k]))})}
 <div id="expMore"></div><small>${attribution}</small></details></div>
 <div id="expRadio" role="status"></div>
 <div id="mapPocket" class="frost"><canvas id="expMini"></canvas><div><button id="mapLess">縮小</button><button id="mapAll">全航路</button><button id="mapMore">拡大</button></div></div>
 <div id="expConsole" class="frost">
 <div class="expRow"><strong id="expKnots"></strong><b id="expCourse"></b><span id="expRemain"></span><button id="gulfPanama" hidden>運河から太平洋へ</button></div>
 <div class="expRow"><button id="pilotToggle">自動航行</button><button id="expPause">一時停止</button><select id="expRate" aria-label="時間倍率">${options(timeOptions)}</select>
 <button id="viewTrip">船橋</button><button id="tripWiper" hidden>ワイパー</button>
 <button id="saveTrip">保存</button><button id="changeTrip">出航設定</button></div>
 <div class="expRow" id="manualHelm"><label>機関 <input type="range" min="-5" max="20" step=".5" id="power"><output id="powerOut"></output></label>
 <button id="stopTrip">停止</button>
 <label>舵 <input id="turn" type="range" min="-35" max="35" step="1" value="0"><output id="turnOut"></output></label><button id="midTrip">中央</button></div>
 <small id="expCaution">地形・航路・交通は模擬　実航海不可　GSHHG · GEBCO</small>
 </div>
</div>`;
const posText=p=>Math.abs(p.lat).toFixed(4)+(p.lat>=0?'°N':'°S')+'　'+Math.abs(p.lon).toFixed(4)+(p.lon>=0?'°E':'°W');
const fmtIce=i=>i.kind+'　'+i.conc.toFixed(1)+'/10　推定 '+i.thickness.toFixed(2)+' m　RIO '+(i.rio??'—');
const fmtWx=w=>w.kind+'　'+w.temp.toFixed(1)+'°C　風 '+Math.round(w.windDir)+'° '+w.windMS.toFixed(1)+' m/s';
function detail(w){
  const r=x=>x.toFixed(1),at=w.at?'　取得 '+utc(w.at):'';
  return [w.source+at,'突風 '+r(w.gust)+' m/s　気圧 '+Math.round(w.pressure)+' hPa　湿度 '+Math.round(w.humidity)+'%',
    '雨雪 '+r(w.precip)+' mm/h　降雪 '+r(w.snow)+' cm/h　雲量 '+Math.round(w.cloud)+'%',
    '体感 '+r(w.feels)+'°C　海面 '+r(w.sst)+'°C　海面高 '+r(w.level)+' m (MSL)',
    '波向 '+Math.round(w.waveDir)+'°　周期 '+r(w.period)+' s　風浪 '+r(w.windWave)+' m　うねり '+r(w.swell)+' m',
    '海流 '+Math.round(w.currentDir)+'° '+r(w.currentKt)+' kt',
    w.sunrise&&w.sunset&&w.sunrise!==w.sunset?'日出 '+utc(w.sunrise*1000)+'　日没 '+utc(w.sunset*1000):'太陽高度は船位と日時から計算'].join('\n');
}
function summary(i){
  return i.ships.map(v=>(v.own?'自船　':'')+v.name+'　'+v.iceClass+'　幅 '+v.beam+' m　喫水 '+v.draft+' m　RIO '+(v.rio??'—')+'　'+(v.speed??i.speed).toFixed(1)+' kt').join('\n');
}
export function openNorth(T,tools){
  const {signal,readPack}=tools,root=document.createElement('div');
  root.id='observer';root.className='expedition';
  root.innerHTML='<style>'+css+'</style>'+setup+helm;document.body.append(root);
  const $=id=>root.querySelector('#'+id),put=(id,value)=>{$(id).textContent=value;};
  let track,opts,s,scene,landReady=false,loading=Promise.resolve(),serial=0,feedID=0,currentFetch,lastFetch=0,feeds={},hits=[];
  let gulfZoom=false;
  let stored=null,frame,last=0,lastUI=0,lastMap=0,zoom=2,full=false,changed=false,locked=false,radio='',until=0;
  const message=text=>{radio=text;until=performance.now()+3600;};
  const closeScene=()=>{cancelAnimationFrame(frame);scene?.dispose();scene=null;s=null;};
  signal.addEventListener('abort',()=>{++serial;currentFetch?.abort();closeScene();root.remove();},{once:true});
  function restoreButton(){
    try{
      const v=JSON.parse(localStorage.getItem(storage)),a=v?.state;
      const route=routes.find(r=>r.id===a?.id&&r.region===a?.region);
      if(v?.version===1&&route&&a.ship?.id===v.options?.ship?.id&&a.id===v.options.id&&a.region===v.options.region&&
         [a.start,a.end,a.index].every(Number.isInteger)&&a.start>=0&&a.start<a.end&&
         a.end<chart(route).stages.length&&a.index>=0&&a.index<route.points.length-1&&
         fleet(groupFor(route)).some(h=>h.id===a.ship.id)&&[a.at,a.lat,a.lon,a.epoch,a.heading,a.speed].every(Number.isFinite)){
        stored=v;put('loadTrip','再開　'+regions[groupFor(route)]+' · '+nm(a.at));$('loadTrip').hidden=false;
      }
    }catch{}
  }
  restoreButton();
  function configure(id,restore){
    if(id==='gulf')id='gulf-houston-east';
    const route=routes.find(r=>r.id===id);
    const old=track?.route.region;track=chart(route);opts=initial(track);changed=false;
    const {region}=route;
    const group=groupFor(route);
    gulfZoom=false;$('gulfChartTools').hidden=!route.gulf;
    if(restore)opts={...opts,...restore,ship:fleet(group).find(h=>h.id===restore.ship.id)};
    for(const b of root.querySelectorAll('[data-region]'))b.setAttribute('aria-pressed',String(group===b.dataset.region));
    root.classList.toggle('temperate',!polar(region));
    const fill=(key,pairs,v)=>{$(key).innerHTML=options(Object.fromEntries(pairs));$(key).value=v;};
    fill('trip',routes.filter(r=>groupFor(r)===group).map(r=>[r.id,r.name]),id);
    fill('hull',fleet(group).map(v=>[v.id,v.name]),opts.ship.id);
    fill('season',polar(region)?[['summer','夏の開通期 · 9月'],['freeze','秋の凍結開始 · 10月'],['winter','冬の閉塞期 · 1月'],['today','現在の日時']]:
      [['winter',region==='fk'?'夏 · 1月':'1月'],['july',region==='fk'?'冬 · 7月':'7月'],['summer','9月'],['today','現在の日時']],opts.season);
    const stages=track.stages.map((p,i)=>[i,p.name]);
    fill('fromLeg',stages.slice(0,-1),opts.start);
    fill('toLeg',stages.slice(1),opts.end);
    for(const k of ['formation','role','mode','manual','weather','phenomenon','rate'])$(k).value=opts[k];
    for(const k of ['easy','permit'])$(k).value=opts[k]?'yes':'no';
    for(const k of ['lightSnow','water'])$(k).checked=opts[k];
    put('areaTitle',names[group]);put('expGuide',route.note+(region==='cu'?'　© OpenStreetMap contributors · ODbL':''));
    $('gulfSource').hidden=!route.gulf;
    put('expCaution',(route.gulf?'岸壁・ブイは模擬位置　荷役なし':'地形・航路・交通は模擬')+'　実航海不可　GSHHG · GEBCO'+(region==='cu'?' · © OpenStreetMap contributors · ODbL':''));
    put('expRule',route.gulf?gulfNote:polar(region)?iceLaw(region)+'　初めての航海には9月がおすすめです。冬は海峡が閉じることがあります。':notes[region]);
    put('expPorts',ports.filter(p=>p.region?groupFor(p)===group:track.points.some(q=>offset(p,q).d<150000))
      .map(p=>[p.name,posText(p),p.note].filter(Boolean).join('　')).join('\n')||'岸壁と水深は未確認。入港位置は模擬用です。');
    if(old!==region||!landReady){
      const key=++serial;landReady=false;
      put('coastStatus','海岸線を読み込み中…');
      loading=loading.then(async()=>{
        if(key!==serial)return;
        await loadLand(region,readPack);
        if(key!==serial)return;
        landReady=true;put('coastStatus','地点をタップして途中から出航');
        overview();check();
      }).catch(e=>{console.warn('Coast',e);put('coastStatus','海岸線の取得に失敗。海域を選び直してください。');});
    }
    feeds={};check();overview();refresh(embark(opts,track),true);
  }
  function overview(){
    if(s)return;
    const origin=track.points[0],port=track.route.gulf&&ports.find(p=>p.gulf&&p.key===track.route.key);
    const target=landReady&&port&&gulfTarget(port);
    if(port){
      $('gulfZoom').disabled=!target;
      put('gulfZoom',gulfZoom?'全航路に戻る':port.kind==='loop'?'出航点・沖合ブイを拡大':'出航点・接岸目標を拡大');
      put('gulfKey',target?'● 出航点から ◆ '+(target.buoy?'沖合ブイ':'接岸目標（岸壁中央）')+'まで約'+Math.round(target.range)+' m。岸壁・ブイは模擬位置。荷役は再現しません。':'');
      if(landReady)put('coastStatus',gulfZoom?'出航地の拡大図':'地点をタップして途中から出航');
    }
    const local=gulfZoom&&target;
    const centre=local?{lon:(origin.lon+target.point.lon)/2,lat:(origin.lat+target.point.lat)/2}:origin;
    hits=chartView($('expChart'),track,centre,local ? .62 : 0,landReady,false);
  }
  $('gulfZoom').onclick=()=>{gulfZoom=!gulfZoom;overview();};
  function check(){
    const st=embark(opts,track),lim=limits(opts,track);
    const {w,ice}=sampleState(st,feeds),v=opts.ship;
    put('totalMiles',nm(st.until-st.at)+'　約 '+Math.round((st.until-st.at)/1000).toLocaleString()+' km');
    put('shipSummary',[v.iceClass,v.length+' × '+v.beam+' m','喫水 '+v.draft+' m',utc(st.epoch)].filter(Boolean).join('　'));
    $('phenomenon').disabled=opts.weather!=='manual';$('manual').disabled=opts.mode!=='manual';
    $('role').disabled=opts.formation==='solo';$('permit').disabled=opts.region!=='ne';
    for(const item of $('toLeg').options)item.disabled=Number(item.value)<=opts.start;
    let info=fmtWx(w)+'　波 '+w.wave.toFixed(1)+' m　'+w.source;
    if(ice){
      info+='\n'+ice.status+'　'+fmtIce(ice)+'\n'+ice.source;
      put('formationList',summary(ice));
      $('legTable').replaceChildren();
      track.zones=[];
      for(const [j,p] of track.stages.entries()){
        if(j<opts.start||j>opts.end)continue;
        const at={...st,...p,epoch:st.epoch+(p.at-st.at)/1852/Math.max(1,st.order)*3600000};
        const i=j===opts.start?ice:status(at,at,forecast(at));
        if(j<opts.end){
          const color=i.status==='情報不足'?'#adc4d5':i.blocked?'#ff877e':i.escort?'#86b6ff':i.status==='条件付き可'?'#ffce7f':'#7af5d5';
          track.zones.push({start:p,end:track.stages[j+1],color});
        }
        const el=document.createElement('button');
        el.dataset.severity=i.blocked?'stop':i.escort?'warn':'go';
        el.textContent=p.name+'　'+i.status+'\n'+fmtIce(i)+'\n'+i.reason+'　'+(j===opts.start?i.permit:'到達時の推定');
        el.disabled=j===track.stages.length-1;
        el.onclick=()=>{chooseLeg(j);};$('legTable').append(el);
      }
      if(!s&&landReady)overview();
    }else put('formationList','');
    const error=lim.error||(ice?.blocked?ice.reason:'');
    put('brief',info);put('tripError',error||lim.note||'');
    $('departNorth').disabled=locked||!!error||!landReady;
    put('departNorth',locked?'準備中…':!changed&&ice?'おすすめ設定で出航':'この設定で出航');
    $('loadTrip').disabled=locked;
  }
  function refresh(p,force=false){
    const now=performance.now();
    if(!force&&(now-lastFetch<45000||feeds.origin&&offset(p,feeds.origin).d<24000&&Math.abs(p.epoch-feeds.origin.epoch)<3.6e6*3))return;
    lastFetch=now;currentFetch?.abort();
    const key=++feedID,c=currentFetch=new AbortController(),origin={...p};
    const timer=setTimeout(()=>c.abort(),8000);
    feeds={origin};
    const sync=()=>{if(!signal.aborted&&!s&&key===feedID)check();};
    const query=(name,promise)=>promise.then(value=>{if(!signal.aborted&&key===feedID){feeds[name]=value;sync();}}).catch(()=>{});
    const tasks=[];
    if(p.weather==='live')tasks.push(query('weather',loadWeather(origin,c.signal)));
    if(polar(p.region)&&p.mode==='live')tasks.push(query('ice',fetchIce({...origin,signal:c.signal})));
    Promise.allSettled(tasks).then(()=>clearTimeout(timer));
  }
  function chooseLeg(i){
    $('fromLeg').value=Math.min(track.stages.length-2,i);update('fromLeg');
  }
  function update(id){
    if(id==='trip')return configure($('trip').value);
    const val=k=>$(k).value;changed=true;
    for(const k of ['season','mode','formation','role','weather','phenomenon'])opts[k]=val(k);
    for(const k of ['manual','rate'])opts[k]=+val(k);
    for(const k of ['lightSnow','water'])opts[k]=$(k).checked;
    for(const k of ['easy','permit'])opts[k]=val(k)==='yes';
    opts.start=+val('fromLeg');opts.end=+val('toLeg');
    if(opts.start>=opts.end)$('toLeg').value=opts.end=track.stages.length-1;
    if(opts.formation==='solo')$('role').value=opts.role='merchant';
    if(id==='role'&&opts.role==='lead')$('hull').value='breaker';
    else if(id==='role'&&val('hull')==='breaker')$('hull').value='container';
    if(val('hull')==='breaker'&&opts.formation!=='solo')$('role').value=opts.role='lead';
    else if(opts.role==='lead')$('role').value=opts.role='merchant';
    opts.ship=fleet(groupFor(track.route)).find(h=>h.id===val('hull'));
    if(['season','fromLeg','mode','weather'].includes(id))refresh(embark(opts,track),true);
    check();
  }
  for(const b of root.querySelectorAll('[data-region]'))b.onclick=()=>{if(!locked)configure(b.dataset.region);};
  $('expSetup').onchange=e=>{if(!locked)update(e.target.id);};
  $('expChart').onclick=e=>{
    const hit=hits.find(({xy:[x,y]})=>Math.hypot(e.offsetX-x,e.offsetY-y)<15);
    if(hit&&!locked)chooseLeg(hit.i);
  };
  window.addEventListener('resize',overview,{signal});
  configure(tools.gulfRoute||'ne');
  $('gulfPanama').onclick=()=>{
    const id=s&&panamaHandoff(s,track);
    if(id)tools.openPanama(id);
  };
  function setHelm(){
    $('turn').value=s.helm;$('power').max=s.ship.speed;$('power').value=s.order;
    put('powerOut',s.order.toFixed(1)+' kt');put('turnOut',s.helm+'°');
    put('pilotToggle',s.pilot?'自動航行中':'手動操船中');
    $('pilotToggle').setAttribute('aria-pressed',String(s.pilot));
    $('turn').disabled=s.pilot;$('midTrip').disabled=s.pilot;
    put('expPause',s.paused?'再開':'一時停止');$('expRate').value=s.rate;
  }
  function info(w,i){
    put('expLocation',regions[groupFor(track.route)]+'　'+s.segment);
    put('expTime',utc(s.epoch));put('expPos',posText(s));
    put('expWx',fmtWx(w)+'　波 '+w.wave.toFixed(1)+' m　視程 '+(w.visibility/1000).toFixed(1)+' km');
    put('expIce',i?fmtIce(i)+'　'+i.status:'');
    put('expAge',[w.source,w.at?'取得 '+utc(w.at):'',i?.source].filter(Boolean).join('　'));
    const near=ports.filter(p=>offset(s,p).d<34000).map(p=>p.name+'　'+(p.note||'港内の詳細未確認'));
    put('expMore',[s.ship.name,detail(w),i&&'漂流 '+Math.round(i.driftDir)+'° '+i.driftKt.toFixed(1)+' kt　積雪 '+Math.round(i.snow*100)+' cm',
      i?.permit,i?.reason,i&&summary(i),'着氷 '+Math.round(s.icing*100)+'%　付加質量 '+(s.addedMass??0).toFixed(1)+' t　横傾斜 '+s.heel.toFixed(1)+'°（推定）',...near,track.route.gulf?gulfNote:notes[s.region]].filter(Boolean).join('\n'));
    const special=s.region==='fk'&&(/ナローズ|スタンリー港|FIPASS/.test(s.segment)?'水先人乗船（模擬）　狭水道・浅水域':/報告線/.test(s.segment)?(/fox|berkeley/.test(s.id)?'出港通報（模擬）':'入港通報（模擬）　ポート・ウィリアムへ'):'');
    put('expRadio',performance.now()<until?radio:s.alert||special||i?.radio||'');
    put('expKnots',s.speed.toFixed(1)+' kt');put('expCourse','HDG '+String(Math.round(s.heading)%360).padStart(3,'0')+'°');
    put('expRemain',s.goal+'まで '+nm(s.until-s.at));
    $('gulfPanama').hidden=!panamaHandoff(s,track);
    if(s.done){put('expRemain',s.goal+'　到着');$('expPause').disabled=true;}
  }
  function run(now){
    if(!s||signal.aborted)return;
    const dt=s.done||s.paused?0:Math.min(.25,(now-last)/1000)*s.rate;last=now;
    if(!s.paused&&!s.done)refresh(s);
    const {w,ice}=advance(s,track,feeds,dt,isLand);
    scene.draw(s,track,w,ice,now/1000);
    if(now-lastUI>180||!lastUI){info(w,ice);lastUI=now;}
    if(now-lastMap>(full?1300:450)||!lastMap){
      chartView($('expMini'),track,s,full?0:[.5,1.5,5,20,80,300][zoom],true,true,ice);lastMap=now;
    }
    frame=requestAnimationFrame(run);
  }
  async function launch(resume){
    if(locked||signal.aborted)return;
    locked=true;$('expSetup').inert=true;check();
    try{
      await loading;
      if(signal.aborted||!landReady)return;
      const st=resume??embark(opts,track);
      if(resume)st.ship=opts.ship; // Restore the current catalogue entry, not stale dimensions.
      if(!resume&&(limits(opts,track).error||sampleState(st,feeds).ice?.blocked))return;
      scene=await newScene(T,tools,$('expSea'),$('expPrecip'),st);
      if(signal.aborted){closeScene();return;}
      s=st;
      if(!resume){
        const {w}=sampleState(s,feeds);
        if(w.temp<1)s.snow=Math.min(.53,w.snow*.19+Math.max(0,-w.temp)*.014);
      }
      $('underway').value=s.weather==='manual'?s.phenomenon:s.weather;
      $('expData').querySelector('details').open=false;
      $('expSetup').hidden=true;$('expSail').hidden=false;
      $('expPause').disabled=false;
      $('tripWiper').hidden=true;put('viewTrip','船橋');
      if(resume){s.ship=opts.ship;s.paused=true;refresh(s,true);}
      setHelm();zoom=track.route.gulf&&!s.start?1:2;full=false;lastMap=lastUI=until=0;
      last=performance.now();run(last);
    }catch(e){
      console.error('Ocean sailing',e);closeScene();$('expSetup').hidden=false;$('expSail').hidden=true;
      message('3Dの初期化に失敗しました。ブラウザーのWebGL設定を確認してください。');
    }finally{
      locked=false;$('expSetup').inert=false;check();if(!s&&performance.now()<until)put('tripError',radio);
    }
  }
  $('departNorth').onclick=()=>launch();
  $('loadTrip').onclick=()=>{
    if(locked||!stored)return;
    configure(stored.state.id,stored.options);launch(structuredClone(stored.state));
  };
  $('underway').onchange=()=>{
    const a=$('underway').value;
    s.weather=['live','estimate'].includes(a)?a:'manual';
    if(s.weather==='manual')s.phenomenon=a;
    refresh(s,true);lastUI=0;
  };
  $('expRate').onchange=()=>{s.rate=+$('expRate').value;};
  $('expPause').onclick=()=>{s.paused=!s.paused;setHelm();};
  $('saveTrip').onclick=()=>{
    try{
      localStorage.setItem(storage,JSON.stringify({version:1,state:s,options:opts}));restoreButton();
      message('この端末に保存しました　'+nm(s.at));
    }catch{message('端末に保存できません。ブラウザーの保存設定を確認してください。');}
  };
  $('changeTrip').onclick=()=>{
    closeScene();$('expSail').hidden=true;$('expSetup').hidden=false;overview();refresh(embark(opts,track),true);check();
  };
  $('pilotToggle').onclick=()=>{
    if(s.done)return;
    if(s.pilot){s.pilot=false;s.rejoining=false;s.helm=0;
      if(s.rate>100)s.rate=20;
      message('手動　左右キーで舵・上下キーで機関　自動航行で航路に復帰');
    }else{rejoin(s,track);message('自動航行　基準線に復帰中');}
    setHelm();
  };
  $('power').oninput=()=>{s.order=+$('power').value;setHelm();};
  $('turn').oninput=()=>{s.helm=+$('turn').value;setHelm();};
  $('stopTrip').onclick=()=>{s.order=0;setHelm();};
  $('midTrip').onclick=()=>{s.helm=0;setHelm();};
  $('mapLess').onclick=()=>{if(zoom===5)full=true;else zoom++;lastMap=0;};
  $('mapMore').onclick=()=>{if(!full)zoom=Math.max(0,zoom-1);full=false;lastMap=0;};
  $('mapAll').onclick=()=>{full=!full;lastMap=0;};
  $('viewTrip').onclick=()=>{const bridge=scene.view();put('viewTrip',bridge?'船外':'船橋');$('tripWiper').hidden=!bridge;};
  $('tripWiper').onclick=()=>{put('tripWiper',scene.wiper()?'ワイパー 入':'ワイパー 切');};
  window.addEventListener('keydown',e=>{
    if(!s||e.target?.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code))return;
    if(e.code==='Space')$('expPause').click();
    else{
      const power=['ArrowUp','ArrowDown'].includes(e.code);
      if(!power&&s.pilot)$('pilotToggle').click();
      const control=$(power?'power':'turn');
      control.value=+control.value+(['ArrowRight','ArrowUp'].includes(e.code)?1:-1)*(power?.5:5);control.oninput();
    }
    e.preventDefault();e.stopPropagation();
  },{signal,capture:true});
}
