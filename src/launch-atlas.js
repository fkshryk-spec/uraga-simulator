import {currentVesselKey} from './vessel-compat.js';
import {openIsland} from './island-panel.js';
import {sadoNote} from './sado-ports.js';
import {beachPart} from './transport-landing.js';
import {izuPreferred} from './izu-ports.js';
import {bayTrialLine} from './bay-trial-line.js';
import {planLegs} from './passage-plan.js';
import {openPassageReview} from './passage-review.js';
import {shodoStart,shodoNote,portPart} from './shodo.js';
import {nagoyaStart,nagoyaGuide} from './nagoya-berths.js';
import {callSites,callStarts,callInfo,isCall} from './amami-calls.js';
import {isIseFerry,iseStarts} from './ise-ferry.js';
import {isSakura} from './sakura-route.js';
import {isTane,taneShip,taneApproach,taneStarts} from './tane-route.js';
import {nahaPart,nahaTitle,nahaTrack,yamatoPart,yamatoTitle,yamatoTrack,fitsYamato} from './naha-approach.js';
import {northEnglish} from './north-en.js';
import {atlasLeg,atlasCatalogue,kinds,zones,fold,detailsFor,englishRows,photo,fits,sizeBand} from './atlas-index.js';
import {createChart} from './atlas-chart.js';
import {atlasEnglish as englishMode,atlasText as tr,bindAtlasLabels,atlasShip,shipEnglish} from './atlas-en.js';
import {openRecords} from './atlas-store.js';
import {regions} from './world.js';
import {portStart} from './ports.js';
import {nzHint} from './new-zealand.js';
import {fleet} from './north-voyage.js';
import {merchantRoutes,patrolRoutes} from './simulation.js';
import {showNavalPicker} from './naval-picker.js';
import {periodKeys} from './carrier-register.js';
import {isMerchant} from './dynamics.js';
// These hulls have a dedicated northbound scenario, not a set of merchant voyages.
const uragaChoices=merchantRoutes.concat(patrolRoutes,['escort150','escort133','escort161','escort197','escort248','opv90','transport80','transport120','lha257','carrier337','usCruiser','usCarrier','kurofune','historic263','destroyer129','destroyer118a','destroyer118b',...periodKeys].map(key=>({key,scenario:key,route:'north'})),
  {key:'escort',scenario:'north',route:'north'});
import {limitNote,historicWarship} from './passage-rules.js';
import ships from '../data/ships.json' with {type:'json'};
import {shibauraPreset} from './tatsumi.js';

const storage='uraga.departure.v1';
// Stable sort, including the dynamically inserted civil and ocean entries.
// This is a display preference, independent of route eligibility.
export function pickerRank(key){
  const ship=ships[key];
  return Number(ship?.patrol||ship?.model==='escort'||historicWarship(ship)||key==='liner1912');
}
const unset='未確認';
const names={jp:'国内',foreign:'国外',all:'すべて'};
const groups={all:'すべて',recommended:'おすすめ',recent:'最近使った場所',favourites:'お気に入り'};
const placeName=p=>p.main?tr('浦賀水道・東京湾'):englishMode()&&p.en?p.en:p.name;
// null restores the original pin line, including its no-course styling.
export function atlasSelectionLine(p,mode){
  return mode==='mid'&&p?.route&&p.track.stages.length>2
    ?p.route.points.slice(atlasLeg(p,mode).point):null;
}
const subtitle=p=>[p.both?'日本発・国外':zones[p.z]??'世界',kinds[p.kind]].map(tr).join('  /  ');
const nm=x=>x>=100?Math.round(x).toLocaleString('ja-JP'):x.toFixed(1);
const coords=p=>Math.abs(p.lat).toFixed(3)+'°'+(p.lat<0?'S':'N')+'　'+Math.abs(p.lon).toFixed(3)+'°'+(p.lon<0?'W':'E');
const url='https://github.com/uraga-sim-dev/uraga-simulator/blob/main/docs/globe-data.md';
const options=(el,set,top)=>el.replaceChildren(...(top?[new Option(tr(top),'')]:[]),...Object.entries(set).map(([k,v])=>new Option(tr(v),k)));
const starts=p=>{
  if(p.kind==='view')return {'view':'鑑賞'};
  if(p.sado)return englishMode()?{auto:'Full crossing',approach:'Enter harbour',quay:'Mooring practice'}:{auto:'出港から',approach:'入港から',quay:'岸壁前から係留練習'};
  if(p.izu)return {auto:englishMode()?'Harbour approach':'港外から入港',quay:englishMode()?'Alongside practice':'岸壁前から係留練習',...(p.izu.key==='niijima'&&p.vessels.some(s=>s.id==='transport80')?{beach:englishMode()?'80 m · beach exercise':'輸送艦80m級・模擬着浜'}:{})};
  const sd=shodoStart(p.id,p.part);
  if(sd?.atata)return sd.stop?{auto:englishMode()?sd.en:sd.ja}:{auto:englishMode()?'Departure':'出港から',mid:englishMode()?'On approach':'入港手前から'};
  if(sd?.returning)return {auto:englishMode()?'Depart Shodoshima':'小豆島の港から',mid:englishMode()?'Near destination':'到着港の手前から'};
  if(sd)return sd.tide?{auto:englishMode()?sd.en:sd.ja}:{auto:englishMode()?'From departure port':'出発港沖から',mid:englishMode()?'Harbour approach':'入港手前から',quay:englishMode()?'Along the quay':'岸壁前から'};
  const alt=callSites.find(s=>s.port===p.portId||s.key===p.portId);
  if(alt){
    const other=alt.key===p.portId,ix=englishMode()?1:0;
    const labels=[regions.ryukyu.starts[140+alt.part-227][ix],callStarts[alt.part][ix]];
    return {auto:labels[+other],change:labels[+!other]};
  }
  if(p.portId==='naha')return {auto:englishMode()?'Port approach (north)':'那覇港入港（北側）',tokuchi:englishMode()?'Tokuchi → Naha Wharf':'唐口 → 那覇ふ頭（港外から）',yamato:englishMode()?'Yamatokuchi → off Shinko':'倭口 → 新港ふ頭沖（港外から）'};
  if(isTane(p.id,p.part))return {auto:englishMode()?'Depart from port':'出港から',mid:englishMode()?'On approach':'入港手前から'};
  if(p.alongside)return {auto:'港内から・目差し係留'};
  if(isIseFerry(p.id,p.part))return {auto:'この港の開始地点',mid:englishMode()?'Before crossing · large ships':'横断手前から・大型船あり'};
  if(p.id==='syowa')return {out:'横須賀から',auto:'昭和基地の手前から',mid:'航路途中から'};
  if(p.route){
    const s={auto:!p.hasStandard?'港周辺から（推定）':p.near!=null?'最寄りの区間から':'航路の始点から'};
    if(p.dockable)s.dock='接岸から（岸壁に接近）';
    if(p.track.stages.length>2)s.mid='航路途中から';
    return {...s,free:'自由航行（手動）'};
  }
  if(p.main)return {auto:'浦賀水道・北航',south:'南航',inbound:'E線から北航',outbound:'南口から南航',harumiRun:'晴海ふ頭沖へ',
    free:englishMode()?'Free sailing · patrol vessel':'自由操船（巡視船）'};
  if(p.portId==='uragaPort')return {auto:'浦賀港口沖から入港',dock:'渡船場沖からレンガドックへ'};
  if(regions[p.id]?.nz)return Object.fromEntries(['auto','mid','free'].map((k,i)=>[k,portStart(p.id,i,englishMode())]));
  const modes={auto:p.port?'この港の開始地点':'標準の開始地点'};
  if(['shibaura','tatsumi','chiba','kimitsu'].includes(p.portId)||p.id==='sendai')modes.dock='接岸から（横付け練習）';
  if(regions[p.id]?.port)return {...modes,out:'港外から',mid:'航路途中から',free:'自由航行（港内側）'};
  if(!p.port&&!['ikiTsushima','syowa'].includes(p.id))return {...modes,out:'始点から',mid:'航路途中から'};
  return modes;
};
function preferred(p){
  if(p.sado)return p.sado.preferred;
  if(p.izu)return izuPreferred(p.izu);
  if(shodoStart(p.id,p.part))return shodoStart(p.id,p.part).ship;
  if(nagoyaStart(p.id,p.part))return nagoyaStart(p.id,p.part).ship;
  if(isIseFerry(p.id,p.part))return 'ferry73';
  if(isTane(p.id,p.part))return taneShip(p.part);
  if(isSakura(p.id,p.part))return 'ropax';
  if(p.portId==='uragaPort')return 'pleasure';
  if(p.alongside)return 'ropax';
  if(p.route)return p.defaults.ship.id;
  return ({syowa:'icebreaker',irago:'pctc',ryukyu:'ferry145',ondoKure:'pleasure',ikiTsushima:'ropax',maizuruEast:'ferry224',
    auckland:'ropax',wellington:'ropax',aomori:'ferry144',hakodate:'ferry144'})[p.id]??(['tatsumi','chiba','kimitsu'].includes(p.portId)?'coastal499':p.portId==='shibaura'?'ferry199':'container');
}
function title(p){
  if(p.izu||p.sado)return englishMode()?p.en:p.name;
  if(regions[p.id]?.nz)return regions[p.id].label[englishMode()?1:0];
  if(shodoStart(p.id,p.part))return englishMode()?p.en:p.name;
  if(nagoyaStart(p.id,p.part))return englishMode()?p.en:p.name;
  if(isCall(p.id,p.part))return callStarts[p.part][englishMode()?1:0];
  if(isIseFerry(p.id,p.part))return iseStarts[p.part][englishMode()?1:0];
  if(isTane(p.id,p.part))return taneStarts[p.part][englishMode()?1:0];
  if(isSakura(p.id,p.part))return regions.ryukyu.starts[p.part][englishMode()?1:0];
  if(!englishMode()&&p.portId==='uragaPort')return '浦賀港口 → 渡船場 → レンガドック';
  if(englishMode()){
    if(p.main)return 'Uraga Channel · south to north';
    if(p.portId==='uragaPort')return 'Harbour entrance → Ferry → Brick dock';
    if(p.route)return p.port?(p.routeTitle||p.en):p.en;
    return regions[p.id]?.route?.[1]||p.en;
  }
  if(p.full?.includes('→'))return p.full.split(/[a-zA-Z]{2,}/)[0].trim();
  if(p.route){const stages=p.track.stages;return stages[p.defaults.start].name+' → '+stages[p.defaults.end].name;}
  if(p.main)return '浦賀水道南口 → 北口';
  return p.full||p.name;
}
function reviewTrack(p,mode,v){
  if(mode==='free'||!p.hasStandard)return [];
  if(p.main)return bayTrialLine(mode,v?.id);
  if(p.route&&mode==='mid'){
    return atlasSelectionLine(p,mode)??[];
  }
  if(mode==='auto'||mode==='out')return p.line;
  return [];
}
function uragaPlan(mode,v,p){
  const en=englishMode(),boarded=v&&!v.patrol&&isMerchant(ships[v.id]);
  if(mode==='free')return en?'Uraga Channel · stationary start, no set route':'浦賀水道内で停止から開始・指定航路なし';
  const routes={
    auto:boarded?['水先人乗船地点 → 南口 → 北口','Pilot station → South gate → North gate']:
      ['浦賀水道南口 → 北口','Uraga south gate → North gate'],
    south:['北口 → 南口 → E線','North gate → South gate → Line E'],
    inbound:['E線 → 南口 → 北口','Line E → South gate → North gate'],
    outbound:['南口付近 → E線','South gate area → Line E'],
    harumiRun:['浦賀 → 中ノ瀬 → 晴海沖','Uraga → Nakanose → Harumi']
  };
  const note=mode==='harumiRun'?
    (en?'Heading hold only · no route following':'保針のみ・航路追従は対象外'):
    (en?'Route following available at departure':'出航直後から航路追従を選べます');
  if(v?.id==='jetfoil30'&&['auto','south'].includes(mode))return (en?'West of Uraga fairway · simulated track':'浦賀水道航路の西側・模擬経路')+'\n'+note;
  const len=planLegs(bayTrialLine(mode,v?.id)).at(-1)?.total;
  const leg=!len?'':en?' · Track '+nm(len)+' NM':'・参考線 約'+nm(len)+' NM';
  return (en?'Simulated route':'模擬航路')+leg+'\n'+routes[mode][+en]+'\n'+note;
}
function routeLabel(p,v,mode){
  if(p.route&&mode==='mid'){
    const leg=atlasLeg(p,mode),en=englishMode(),knots=Math.max(1,Math.min(12,v?.speed??12));
    const label=name=>en?northEnglish(name):name;
    const hours=leg.nm/knots,minutes=Math.max(1,Math.round(hours*60));
    return [en?p.en:p.name,label(leg.from)+' → '+label(leg.to),
      en?'Approx. '+nm(leg.nm)+' NM at '+knots+' kt · '+(hours<1?minutes+' min':nm(hours)+' h'):
        '約 '+nm(leg.nm)+' NM　'+knots+' kt換算 '+(hours<1?minutes+'分':nm(hours)+'時間')].join('\n');
  }
  if(shodoStart(p.id,p.part))return title(p)+'\n'+shodoNote(shodoStart(p.id,p.part),englishMode());
  if(nagoyaStart(p.id,p.part))return nagoyaGuide(nagoyaStart(p.id,p.part),englishMode());
  if(isIseFerry(p.id,p.part))return (englishMode()?p.en:p.name)+'\n'+title(p)+'\n'+(englishMode()?'Service 23.2 km · 55 min · simulated track':'公称23.2 km・55分／ゲームの経路は推定');
  const speed=p.route?v?.speed:v?.maxKnots;
  const hours=p.nm/Math.max(1,Math.min(12,speed??12));
  if(englishMode())return p.en+' · '+subtitle(p)+'\n'+title(p)+(p.nm?'\nApprox. '+nm(p.nm)+' NM at '+Math.min(12,speed??12)+' kt · '+(hours<1?Math.max(1,Math.round(hours*60))+' min':nm(hours)+' h'):'');
  return p.name+'　'+subtitle(p)+'\n'+title(p)+(p.nm?'\n約 '+nm(p.nm)+' NM　'+Math.min(12,speed??12)+' kt換算 '+(hours<1?Math.max(1,Math.round(hours*60))+'分':nm(hours)+'時間'):'');
}
export function mountAtlas({dialog,normal,go,observe,english,resume}){
  const root=document.createElement('section');root.id='departureAtlas';root.hidden=true;
  root.innerHTML=`
   <header><div class="atlasBrand"><button type="button" id="atlasHome">← スタートへ</button><b>浦賀水道</b><span>URAGA CHANNEL</span><a id="atlasPortal" class="gamePortal" href="portal.html" target="_blank" rel="noopener">ポータル ↗</a></div>
     <nav id="atlasScope" aria-label="航行範囲"></nav>
     <div id="atlasTools"><button id="atlasSaves">保存・再開</button><button id="atlasList">出航準備</button></div>
   </header>
   <div class="atlasLayout">
    <aside>
     <div class="atlasFilters">
      <div class="atlasEditions">
       <button id="atlasMain" type="button"><span>本編</span><b>浦賀水道・東京湾</b></button>
       <button id="atlasEmbassy" type="button"><span>特別編</span><b>幕末航路 1860</b></button>
      </div>
      <input id="atlasSearch" type="search" autocomplete="off" placeholder="港・県名・海域・船種　/　Search" aria-label="場所・船種を検索">
      <details id="atlasSpecial" name="atlasMenus">
       <summary>おまけ機能・鑑賞</summary>
       <div class="atlasOptions">
        <button type="button" id="atlasShibaura"></button>
        <button type="button" id="atlasY4"></button>
        <button type="button" id="atlasCutter"></button>
        <button type="button" id="atlasGlobe">世界マップ・AIS船舶鑑賞</button>
        <button type="button" id="atlasCameras">海のライブカメラ</button>
       </div>
      </details>
      <details id="atlasAdvanced" name="atlasMenus">
       <summary>絞り込み<span id="atlasActiveFilters"></span></summary>
       <div class="atlasOptions">
        <div class="atlasFields"><select id="atlasRegion" aria-label="地域"></select><select id="atlasKind" aria-label="種類"></select></div>
        <div class="atlasFields" id="atlasShipFilter"><select id="atlasVessel" aria-label="船で絞り込む"></select><button type="button" id="atlasPatrol" aria-pressed="false">巡視船のみ</button></div>
        <div class="atlasFields atlasBands"><select id="atlasSize" aria-label="選択する船の全長"></select><select id="atlasCourse" aria-label="コースの有無"></select></div>
        <nav id="atlasGroup" aria-label="保存と履歴"></nav>
        <button id="atlasClearFilters" type="button" hidden>絞り込みを解除</button>
       </div>
      </details>
     </div>
     <div id="atlasCount" role="status"></div>
     <div id="atlasResults"></div>
    </aside>
    <div class="atlasMap">
      <canvas id="atlasCanvas" aria-label="港と航路の地図。検索結果のボタンでも選択できます。"></canvas>
      <div class="atlasZoom"><button type="button" id="atlasBay">東京湾</button><button type="button" id="atlasIslands">島名</button><button id="atlasPlus" aria-label="拡大">＋</button><button id="atlasMinus" aria-label="縮小">−</button><button id="atlasReset">全域</button></div>
      <div id="atlasLegend"><span aria-hidden="true">3</span> 周辺の地点数<span>押すと内訳を表示</span></div>
      <section id="atlasCluster" hidden aria-labelledby="atlasClusterTitle">
       <div><strong id="atlasClusterTitle"></strong><button type="button" id="atlasClusterClose" aria-label="内訳を閉じる">×</button></div>
       <div id="atlasBreakdown"></div>
      </section>
      <span id="atlasTip" hidden></span>
      <small><a href="${url}" target="_blank" rel="noopener">Natural Earth</a>　模擬航路・実航海不可</small>
    </div>
    <section id="atlasCard" aria-label="選択した場所">
      <div class="atlasIdentity"><div><span id="atlasType"></span><h2 id="atlasName"></h2><p id="atlasCoord"></p></div>
       <button id="atlasStar" aria-label="お気に入り" aria-pressed="false">☆</button></div>
      <div class="atlasVisual"><img id="atlasPhoto" alt=""><small id="atlasCredit"></small></div>
      <div id="atlasTrip"></div>
      <div id="atlasInfo">
        <label><span>開始地点</span><select id="atlasStart"></select></label>
        <label><span>自船　·　先頭が推奨船</span><select id="atlasHull"></select></label>
        <p id="atlasReason" role="status"></p>
        <details id="atlasNaval" style="grid-column:1/-1" hidden></details>
        <button id="atlasNearby" hidden>周辺の航路を選ぶ</button>
        <button type="button" id="atlasPlan"></button>
        <details id="atlasSpecs"><summary>岸壁・水深・法規・出典</summary><dl id="atlasFacts"></dl></details>
      </div>
      <button id="atlasNext">出航設定へ　→</button>
    </section>
   </div>`;
  const $=id=>root.querySelector('#atlas'+id),all=atlasCatalogue();
  const localize=bindAtlasLabels(root);
  const dockId={shibaura:130,tatsumi:148,chiba:127,kimitsu:126,uragaPort:159};
  const state={scope:'jp',group:'all',favourites:[],recent:[],filters:{}};
  try{
    const saved=JSON.parse(localStorage.getItem(storage));
    for(const k of ['favourites','recent'])if(Array.isArray(saved?.[k]))state[k]=saved[k].filter(id=>all.some(p=>p.uid===id));
    if(saved?.filters&&typeof saved.filters==='object'&&!Array.isArray(saved.filters))state.filters=saved.filters;
  }catch{}
  const persist=()=>{try{localStorage.setItem(storage,JSON.stringify({favourites:state.favourites,recent:state.recent,filters:state.filters}));}catch{}};
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;};
  const back=button('地図から選ぶ',()=>open(false));back.id='atlasBack';
  const links=document.createElement('div'),guide=root.querySelector('#atlasPortal').cloneNode(true);
  links.className='departureLinks';guide.id='setupPortal';links.append(back,guide);
  document.getElementById('launchForm').prepend(links);dialog.prepend(root);
  const vessels=[...document.getElementById('westShip').options].map(o=>({...ships[o.value],id:o.value,name:o.dataset.ja||o.textContent,en:o.dataset.en}))
    .sort((a,b)=>pickerRank(a.id)-pickerRank(b.id));
  const ocean=new Map();
  for(const p of all)if(p.route&&!ocean.has(p.region))ocean.set(p.region,fleet(p.region));
  const shipKeys={};
  function translateFilters(){
    localize();back.textContent=tr('地図から選ぶ');
    for(const link of [root.querySelector('#atlasPortal'),guide]){
      link.textContent=englishMode()?'Portal ↗':'ポータル ↗';
      link.href=englishMode()?'portal-en.html':'portal.html?lang=ja';
    }
    root.querySelector('.atlasBrand span').textContent=englishMode()?'SHIP SIMULATOR':'URAGA CHANNEL';
    for(const v of vessels)shipKeys[v.id]=atlasShip(v,false);
    for(const list of ocean.values())for(const v of list)shipKeys['sea.'+v.id+'@'+v.length]=atlasShip(v,true)+' '+v.length+(englishMode()?' m · Ocean':' m · 遠洋');
  }
  const filterKey=(p,v)=>p.route?'sea.'+v.id+'@'+v.length:v.id;
  const getFleet=p=>p.kind==='view'?[]:p.route?ocean.get(p.region):vessels;
  let patrolOnly=false;
  const matching=(p,v)=>{
    if(patrolOnly&&!v.patrol)return false;
    const mode=$('Start').value,band=$('Size').value;
    if(band&&sizeBand(v.length)!==band)return false;
    if(p.portId==='naha'&&mode==='yamato'&&!fitsYamato(v))return false;
    if(p.route&&mode==='dock'&&fits(p,v.id,mode))return false;
    if(mode==='dock'&&['chiba','kimitsu'].includes(p.portId)&&!v.coastal499&&!(v.patrol&&v.length<=80&&v.draft<5))return false;
    if(p.main)return uragaChoices.some(r=>r.key===v.id&&r.route===(mode==='auto'?'north':mode));
    return true;
  };
  for(const p of all){
    if(p.main)p.search+=' '+fold('浦賀水道 東京湾 Uraga Channel Tokyo Bay');
    if(p.kind==='view')p.search+=' '+fold('世界マップ AIS 船舶鑑賞 World map AIS viewer');
    p.vessels=getFleet(p).filter(v=>!fits(p,v.id)&&(!p.main||uragaChoices.some(r=>r.key===v.id)));
    if(p.dockable&&!p.vessels.some(v=>!fits(p,v.id,'dock')))p.dockable=false;
    p.shipSearch=fold(p.vessels.map(v=>{
      const category=v.periodExtra?'歴史 日本 軍艦 historical japan '+(v.carrierType==='carrier'?'空母 aircraft carrier':''):v.carrierPeriod?'歴史 日本 軍艦 空母 historical japan aircraft carrier':v.id==='carrier337'?'軍艦 米国 アメリカ 空母 US aircraft carrier':v.id==='lha257'?'軍艦 米国 アメリカ 強襲揚陸艦 US LHA amphibious assault ship':v.transport?'軍艦 日本 輸送艦 Transport Japan':v.id==='opv90'?'軍艦 英国 イギリス 哨戒艦90m級 哨戒艦90.5m級 UK OPV':v.cadet?(v.squareRig?'帆船練習船 sailing cadet ship':'汽船練習船 motor cadet ship'):'';
      return [v.name,shipEnglish(v,p.route),v.length,(v.carrierPeriod||v.periodExtra)?'':v.id,category].join(' ');
    }).join(' '));
  }
  function basicOptions(){
    translateFilters();
    options($('Kind'),kinds,'種類');
    options($('Size'),{s:'50 m 未満',m:'50〜99 m',l:'100〜199 m',xl:'200 m 以上'},'全長');
    options($('Course'),{yes:'コースあり',no:'コースなし'},'コース');
  }
  basicOptions();
  const suggested=['local.cargo','local.shodo-250','local.atata-283','local.shibaura','local.nagoya','local.tatsumi','local.naha','sea.ne','local.havana','sea.no-bothnia','local.syowa','local.suez','local.panama','local.singapore'];
  let list=[],selected,hasOpened=false;
  const closeCluster=()=>{$('Cluster').hidden=true;$('Breakdown').replaceChildren();};
  const map=createChart($('Canvas'),$('Tip'),(p,group)=>{
    if(!group){select(p,false);return;}
    $('ClusterTitle').textContent=englishMode()?group.length+' nearby locations':'周辺の地点　'+group.length+' 件';
    $('Breakdown').replaceChildren(...group.map(q=>{
      const row=button('',()=>select(q,true)),name=document.createElement('b'),type=document.createElement('span');
      name.textContent=placeName(q);type.textContent=tr(kinds[q.kind]);
      row.append(name,type);return row;
    }));
    $('Breakdown').scrollTop=0;$('Cluster').hidden=false;
    $('ClusterClose').focus({preventScroll:true});
  },p=>p===selected&&p.route&&$('Start').value==='mid'
    ?routeLabel(p,hull(),'mid')
    :routeLabel(p,p.vessels.find(v=>v.id===preferred(p))));
  $('ClusterClose').onclick=closeCluster;
  $('Canvas').addEventListener('pointerdown',closeCluster);
  $('Canvas').addEventListener('wheel',closeCluster,{passive:true});
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('Cluster').hidden){e.preventDefault();e.stopPropagation();closeCluster();}
  });
  function tab(id,values,key,selectTab){
    $(id).replaceChildren(...Object.entries(values).map(([value,title])=>{
      const b=button(tr(title),()=>selectTab(value));b.setAttribute('aria-pressed',String(key===value));return b;
    }));
  }
  const hull=()=>selected?.vessels.find(v=>v.id===$('Hull').value);
  function hullNote(){
    const v=hull(),p=selected;
    if(!p)return;
    const why=p.why||(!v?englishMode()?'No suitable ship. Change the start or length filter.':'この条件で選べる船はありません。開始地点か全長を変更してください。':'');
    $('Reason').textContent=why||(englishMode()?'LOA '+v.length+' m · Beam '+v.beam+' m · Draft '+(v.draft??'—')+' m':'全長 '+v.length+' m　幅 '+v.beam+' m　喫水 '+(v.draft??'未確認')+' m');
    if(!why&&ships[v?.id]?.draftEstimate)$('Reason').textContent+=englishMode()?' (est.)':'（推定）';
    if(['escort150','opv90','transport80','transport120','lha257','carrier337'].includes(v?.id)&&!why)$('Reason').textContent+=englishMode()?' · Estimated handling':'　操船性能は推定';
    if((v?.carrierPeriod||v?.periodExtra)&&!why)$('Reason').textContent+=englishMode()?' · Period model · Reference dimensions, estimated handling · Japan only':'　歴史模型・諸元は参考値・操船性能は推定・国内限定';
    if(v?.patrol&&!why)$('Reason').textContent+=englishMode()?' · Helm only · pauses before contact. Ghost sharing is unavailable.':'　操船のみ・接触前に一時停止。ゴースト共有は対象外です。';
    $('Hull').disabled=!v||!!p.why;
    const preview=$('Photo');
    if(!preview.parentElement.hidden){
      const opv=v?.id==='opv90';
      const entry=opv?{id:'opv90',caption:englishMode()?'Offshore patrol vessel · 90.5 m':'哨戒艦 90.5m級'}:photo(p);
      const url='atlas/'+entry.id+'.webp';
      if(preview.getAttribute('src')!==url)preview.src=url;
      preview.classList.toggle('vesselPreview',opv);
      preview.alt=$('Credit').textContent=opv?entry.caption:tr(entry.caption);
    }
    showNavalPicker($('Naval'),$('Hull').disabled||p.route?[]:p.vessels.filter(v=>matching(p,v)),$('Hull'),englishMode());
    $('Nearby').hidden=!p.terminal||p.vessels.length>0;
    const alt=callSites.find(s=>s.port===p.portId||s.key===p.portId);
    if(p.sado){
      $('Trip').textContent=sadoNote(p.sado,englishMode())+'\n'+(englishMode()?'Manual at both ports · estimated track':'両港の出入港は手動・経路と岸壁は推定');
    }else if(p.izu&&$('Start').value==='beach'){
      $('Trip').textContent=englishMode()?'Estimated beach exercise · stopped ship, open ramp to unload':'模擬着浜・停船からランプ展開と荷役。浜の形状・水深は推定';
    }else if(p.izu){
      $('Trip').textContent=(p.izu.key==='aoga'?(englishMode()?'Small craft only · 54 m landing':'物揚場54 m・小型船のみ'):(englishMode()?'Izu Islands · manual berthing':'伊豆諸島・手動接岸'))+'\n'+(englishMode()?'Estimated approach · depth unverified':'進入線・係留位置は推定。水深未確認');
    }else if(alt){
      const other=(alt.key===p.portId)!==($('Start').value==='change'),i=alt.part-227,ix=englishMode()?1:0;
      $('Trip').textContent=other?callStarts[alt.part][ix]+'\n'+callInfo[i][ix]:
        regions.ryukyu.starts[140+i][ix]+'\n'+(ix?'Simulated approach · depth unverified':'推定経路・水深未確認');
    }else if(p.portId==='naha'&&$('Start').value==='yamato')$('Trip').textContent=yamatoTitle[englishMode()?1:0]+'\n'+
      (englishMode()?'499 GT coasters, 73 m car ferry or small patrol boats · Onebe-se · depth unknown':'内航499総トン型・73m級カーフェリー・小型巡視船艇用。オネベ瀬に注意・水深未確認');
    else if(p.portId==='naha'&&$('Start').value==='tokuchi')$('Trip').textContent=nahaTitle[englishMode()?1:0]+'\n'+
      (englishMode()?'Simulated inbound signal · depth unverified':'入航信号は模擬・水深未確認');
    else if(regions[p.id]?.nz)$('Trip').textContent=nzHint[englishMode()?1:0];
    else if(p.main&&v)$('Trip').textContent=uragaPlan($('Start').value,v,p);
    else if(englishMode())$('Trip').textContent=(p.kind==='view'?'':p.hasStandard?'Simulated route\n':p.alongside?'No set route · Simulated mooring\n':'No set route · Estimated track\n')+routeLabel(p,v,$('Start').value).split('\n').slice(1).join('\n')+($('Start').value!=='mid'&&p.near>.5?'\nPort is about '+nm(p.near)+' NM from the starting waypoint':'');
    else $('Trip').textContent=(p.kind==='view'?'':p.hasStandard?'模擬航路\n':p.alongside?'コースなし・係留船は模擬\n':'コースなし・周辺の推定経路\n')+routeLabel(p,v,$('Start').value).split('\n').slice(1).join('\n')+($('Start').value!=='mid'&&p.near>.5?'\n区間の基準点から港まで約 '+nm(p.near)+' NM':'');
    $('Plan').textContent=englishMode()?'Passage estimate & sources':'航程・根拠資料を確認';
    $('Plan').hidden=p.kind==='view';
    $('Plan').onclick=()=>{
      const mode=$('Start').value;
      const points=reviewTrack(p,mode,v);
      openPassageReview({place:p,name:$('Name').textContent,points,
        kt:Math.max(1,Math.min(12,(p.route?v?.speed:v?.maxKnots)||12)),en:englishMode()});
    };
    $('Next').disabled=p.kind!=='view'&&(!v||!!p.why);
    $('Next').textContent=englishMode()?(p.kind==='view'?'Open globe →':!p.vessels.length?'No eligible ships':p.why?'Change ship filter':'Set up voyage →'):p.kind==='view'?'地球儀を開く　→':!p.vessels.length?'対象の船がありません':p.why?'船の絞り込みを変更してください':'出航設定へ　→';
  }
  function hullOptions(){
    const p=selected;
    if(!p)return;
    const vs=p.vessels.filter(v=>matching(p,v)&&($('Start').value!=='beach'||v.id==='transport80'));
    const keepPatrol=p.main&&vs.find(v=>v.patrol&&v.id===$('Hull').value);
    const first=vs.find(v=>v.id===(p.portId==='naha'&&$('Start').value==='yamato'?'coastal499':preferred(p)))??vs[0];
    if(first)vs.splice(0,0,...vs.splice(vs.indexOf(first),1));
    $('Hull').replaceChildren(...vs.map(v=>new Option(atlasShip(v,p.route)+(p.route?' '+v.length+' m':'')+(v===first?englishMode()?' (recommended)':'（推奨）':''),v.id)));
    const active=vs.find(v=>filterKey(p,v)===$('Vessel').value);
    if(active)$('Hull').value=active.id;
    else if(keepPatrol)$('Hull').value=keepPatrol.id;
    hullNote();
  }
  function oppositeTrip(p){
    const part=shodoStart(p.id,p.part)?.opposite;
    return part==null?null:list.find(item=>item.id===p.id&&item.part===part);
  }
  function showNahaTrack(){
    const mode=$('Start').value;
    const line=mode==='tokuchi'?nahaTrack:mode==='yamato'?yamatoTrack:null;
    map.update(list,selected,line);
  }
  function select(p,focus){
    closeCluster();selected=p;map.update(list,p);
    $('Main').setAttribute('aria-pressed',String(!!p?.main));
    $('Card').hidden=!p;
    for(const row of $('Results').children)row.setAttribute('aria-pressed',String(row.dataset.uid===p?.uid));
    if(!p)return;
    if(focus)map.focus(p);
    const starred=state.favourites.includes(p.uid);
    $('Star').setAttribute('aria-pressed',String(starred));$('Star').textContent=starred?'★':'☆';
    $('Type').textContent=p.main?tr('本編')+'　/　'+subtitle(p):subtitle(p);$('Name').textContent=placeName(p);$('Coord').textContent=p.kind==='view'?'':coords(p);
    const preview=$('Photo'), quality=document.getElementById('graphicsQuality');
    let low=quality?.value==='light';
    if(!quality?.value)try{low=localStorage.getItem('uraga.graphics.quality')==='light';}catch{}
    preview.parentElement.hidden=low;
    preview.classList.remove('vesselPreview');
    if(low)preview.removeAttribute('src');
    else{
      const src=photo(p);
      preview.src='atlas/'+src.id+'.webp';preview.alt=tr(src.caption);$('Credit').textContent=tr(src.caption);
    }
    $('Info').hidden=p.kind==='view';
    options($('Start'),starts(p));
    if(patrolOnly){
      const control=$('Start');
      for(const opt of control.options){
        control.value=opt.value;
        opt.disabled=!p.vessels.some(v=>matching(p,v));
      }
      control.value=[...control.options].find(o=>!o.disabled)?.value||'';
    }
    if(p.route&&$('Start').value==='mid')map.update(list,p,atlasSelectionLine(p,'mid'));
    if(p.portId==='naha'){
      const q=fold($('Search').value);
      if(/倭口|ヤマトクチ|やまとくち|yamatokuchi|新港ふ頭|那覇新港/.test(q))$('Start').value='yamato';
      else if(/唐口|トウクチ|とうくち|tokuchi/.test(q))$('Start').value='tokuchi';
      showNahaTrack();
    }
    // Where both lines coincide, a map tap may select either direction.
    const paired=oppositeTrip(p);
    if(paired)$('Start').append(new Option((englishMode()?'Reverse · ':'逆方向へ · ')+title(paired),'reverse'));
    const d=detailsFor(p),rows=englishMode()?englishRows(p):[['対象船・岸壁',d.size],['水深',d.depth],['潮汐','現地の最新値は未確認'],['法規・通報',d.law||limitNote(p.id,false)]];
    if(!englishMode()&&d.portNote)rows.push(['港の資料メモ',d.portNote]);
    if(!englishMode()&&d.routeNote&&d.routeNote!==d.law&&d.routeNote!==d.portNote)rows.push(['航行メモ',d.routeNote]);
    if(!englishMode())rows.push(['精度','座標は代表点。経路・所要時間は推定。船の候補は模擬条件で判定。実際の入出港可否は未確認です。']);
    $('Facts').replaceChildren();
    for(const [key,value] of rows){
      const label=document.createElement('dt'),info=document.createElement('dd');
      label.textContent=key;info.textContent=value||tr(unset);$('Facts').append(label,info);
    }
    const link=document.createElement('a');
    link.href='https://github.com/uraga-sim-dev/uraga-simulator/blob/main/'+d.source+'.md';
    link.target='_blank';link.rel='noopener';link.textContent=englishMode()?'Sources and estimates ↗':'出典と推定の範囲 ↗';
    const ref=document.createElement('dd');ref.append(link);$('Facts').append(ref);
    hullOptions();
  }
  function renderRows(){
    $('Results').replaceChildren();
    $('Count').textContent=englishMode()?list.length+' results':'出航地点・海域　'+list.length+' 件';
    for(const p of list){
      const b=button('',()=>select(p,true));b.dataset.uid=p.uid;b.className='atlasRow';b.title=p.why||p.en||p.name;
      const name=document.createElement('b'),tag=document.createElement('small');
      name.textContent=(state.favourites.includes(p.uid)?'★ ':'')+placeName(p);
      tag.textContent=p.why||(p.main?tr('本編')+'　/　':'')+subtitle(p);b.classList.toggle('dim',!!p.why);
      b.append(name,tag);b.setAttribute('aria-pressed',String(p===selected));$('Results').append(b);
    }
  }
  function filter(keep=false){
    $('Islands').textContent=english()?'Islands':'島名';
    $('Islands').onclick=()=>openIsland(null,english(),row=>{if(state.scope!=='jp')scope('jp');map.focus({...row,port:true});});
    $('Patrol').textContent=english()?'Patrol only':'巡視船のみ';
    $('Patrol').title=english()?'Japan and abroad, excluding polar voyages. Local size limits apply.':'国内・海外に対応。北極・南極を除く。港ごとに船の大きさに制限があります。';
    $('Patrol').setAttribute('aria-pressed',String(patrolOnly));
    $('Shibaura').hidden=state.scope==='foreign';
    $('Embassy').title=english()?'1860 mission to the United States (Japanese)':'万延元年遣米使節の航路';
    $('Cutter').textContent=english()?'Cutter · 12 oars / sail':'カッター　航路外で漕ぐ・帆走する';
    $('Cutter').hidden=$('Y4').hidden=state.scope==='foreign';
    $('Y4').textContent=english()?'Yokosuka · Y-4 & harbour tour (beta)':'横須賀　Y-4入港・軍港めぐり（試作）';
    $('Shibaura').textContent=english()?'Easy trip · 10 m boat\nShibaura S2/S3 → Tatsumi':'かんたん出航　10 mのボート\n芝浦（しばうら）S2・S3 → 辰巳（たつみ）';
    const key=$('Vessel').value,z=$('Region').value,kind=$('Kind').value,q=$('Search').value.trim().split(/\s+/).map(fold).filter(Boolean);
    const band=$('Size').value,course=$('Course').value;
    const chosen=state.group==='all'?null:state.group==='recommended'?suggested:state[state.group];
    const active=[z,kind,key,band,course,patrolOnly,state.group!=='all'].filter(Boolean).length;
    $('ActiveFilters').textContent=active?' ('+active+')':'';
    $('ClearFilters').hidden=!active;
    $('Bay').hidden=state.scope==='foreign';
    list=all.filter(p=>(p.kind!=='view'||kind==='view'||q.length||chosen)&&(state.scope==='all'||p.both||p.kind==='view'||(p.z==='jp')===(state.scope==='jp'))&&
      (!z||p.z===z||z==='jp'&&p.both)&&(!kind||p.kind===kind)&&(!chosen||chosen.includes(p.uid))&&
      (!patrolOnly||p.vessels.some(v=>v.patrol&&(!key||filterKey(p,v)===key)&&(!band||sizeBand(v.length)===band)))&&
      (!band||p.vessels.some(v=>sizeBand(v.length)===band))&&(!course||p.kind!=='view'&&p.hasStandard===(course==='yes'))&&
      q.every(t=>p.search.includes(t)||p.shipSearch.includes(t)));
    for(const p of list){
      p.why=p.terminal&&!p.vessels.length?'航路と模擬岸壁の両方に適合する船がありません':key&&band&&p.vessels.some(v=>filterKey(p,v)===key&&sizeBand(v.length)!==band)?'指定した船の全長と条件が違います':key&&!p.vessels.some(v=>filterKey(p,v)===key)?fits(p,key.replace(/^sea\./,'').split('@')[0])||'この航路の対象船外':'';
      if(englishMode()&&p.why)p.why=p.terminal&&!p.vessels.length?'No ship fits both route and berth':band&&p.vessels.some(v=>filterKey(p,v)===key)?'Ship length outside filter':'Selected ship unavailable on this route';
    }
    // A named service should come before every port where that ship also fits.
    const direct=p=>q.length&&q.every(t=>p.search.includes(t));
    list.sort((a,b)=>Number(!!a.why)-Number(!!b.why)||Number(direct(b))-Number(direct(a))||(chosen?chosen.indexOf(a.uid)-chosen.indexOf(b.uid):0)||
      Number(b.main||false)-Number(a.main||false));
    if(!q.length&&state.scope==='jp'&&list.some(p=>p.main&&!p.why)&&!chosen)list.unshift(...list.splice(list.findIndex(p=>p.main),1));
    const retain=keep&&selected&&list.includes(selected);
    const start=$('Start').value,ship=$('Hull').value;
    renderRows();select(retain?selected:list[0],false);
    if(!keep&&selected){
      if(!q.length&&selected.main&&!active&&state.scope==='jp')map.bay();
      else if(q.length&&direct(selected))map.focus(selected,true);
      else map.home(state.scope);
    }
    if(retain&&[...$('Start').options].some(o=>o.value===start&&!o.disabled)){
      $('Start').value=start;
      if(selected.route)map.update(list,selected,atlasSelectionLine(selected,start));
      hullOptions();
      if([...$('Hull').options].some(o=>o.value===ship))$('Hull').value=ship;
      hullNote();
    }
    state.filters[state.scope]={z,kind,key,band,course};persist();
    root.dataset.total=all.length;root.dataset.matches=list.length;
    tab('Group',groups,state.group,k=>{state.group=k;filter();});
  }
  function refreshLanguage(){
    if(!hasOpened){basicOptions();return;}
    const [region,kind,vessel,band,course]=['Region','Kind','Vessel','Size','Course'].map(k=>$(k).value);
    basicOptions();routeOptions(state.scope);
    for(const [id,value] of Object.entries({Region:region,Kind:kind,Vessel:vessel,Size:band,Course:course}))$(id).value=value;
    tab('Scope',names,state.scope,scope);
    filter(true);
  }
  window.addEventListener('uraga-language',refreshLanguage);
  function routeOptions(next){

    options($('Region'),Object.fromEntries(Object.entries(zones).filter(([z])=>next==='all'||(z==='jp')===(next==='jp'))),'地域');
    const choices=Object.entries(shipKeys).filter(([key])=>all.some(p=>
      (next==='all'||p.both||(p.z==='jp')===(next==='jp'))&&p.vessels.some(v=>(!patrolOnly||v.patrol)&&key===filterKey(p,v))));
    options($('Vessel'),Object.fromEntries(choices.sort(([a],[b])=>pickerRank(a)-pickerRank(b))),'船で絞り込む');
  }
  function scope(next){
    state.scope=next;state.group='all';const f=state.filters[next]??{};
    routeOptions(next);
    $('Size').value=f.band||'';$('Course').value=f.course||'';
    $('Region').value=f.z||'';$('Kind').value=f.kind||'';$('Vessel').value=currentVesselKey(f.key)||'';$('Search').value='';
    map.home(next);filter();tab('Scope',names,next,scope);
  }
  function hide(){root.hidden=true;dialog.classList.remove('atlasOpen');dialog.scrollTop=0;}
  function open(reset=true){
    dialog.classList.add('atlasOpen');root.hidden=false;
    if(reset||!hasOpened)scope('jp');else filter(true);
    hasOpened=true;
    dialog.scrollTop=0;
  }
  $('Patrol').onclick=()=>{
    patrolOnly=!patrolOnly;
    const region=$('Region').value;
    routeOptions(state.scope);
    $('Region').value=region;
    filter(true);
  };
  $('Nearby').onclick=()=>{
    const p=all.find(q=>q.route===selected.route&&!q.port);
    if(!p)return;
    state.group='all';
    for(const key of ['Kind','Vessel','Size','Search','Course'])$(key).value='';
    filter();select(p,true);
    $('Results').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
  $('Star').onclick=()=>{
    const key=selected.uid;
    state.favourites=state.favourites.includes(key)?state.favourites.filter(v=>v!==key):[key,...state.favourites];
    persist();filter(true);
  };
  $('Search').oninput=()=>filter();
  for(const id of ['Region','Kind','Vessel','Size','Course'])$(id).onchange=()=>filter();
  $('Start').onchange=()=>{
    if($('Start').value==='reverse'){
      const other=oppositeTrip(selected),key=$('Hull').value;
      if(other){
        select(other,true);
        if([...$('Hull').options].some(o=>o.value===key))$('Hull').value=key;
        hullNote();
      }
      return;
    }
    const alt=callSites.find(s=>s.port===selected?.portId||s.key===selected?.portId);
    if(alt){
      const other=(alt.key===selected.portId)!==($('Start').value==='change');
      const pin=all.find(q=>q.portId===(other?alt.key:alt.port));
      if(pin){map.update(list,pin);map.focus(pin);}
    }
    if(selected?.portId==='naha')showNahaTrack();
    else if(selected?.route&&selected.track.stages.length>2){
      map.update(list,selected,atlasSelectionLine(selected,$('Start').value));
    }
    hullOptions();
  };$('Hull').onchange=hullNote;
  $('ClearFilters').onclick=()=>{
    const query=$('Search').value;
    state.group='all';patrolOnly=false;routeOptions(state.scope);
    for(const key of ['Kind','Size','Course'])$(key).value='';
    $('Search').value=query;filter();
  };
  $('Bay').onclick=()=>{closeCluster();map.bay();};
  $('Plus').onclick=()=>{closeCluster();map.zoom(1.65);};
  $('Minus').onclick=()=>{closeCluster();map.zoom(1/1.65);};
  $('Reset').onclick=()=>{closeCluster();map.home();};
  $('Home').onclick=()=>document.getElementById('startScreen').click();
  $('List').onclick=()=>{hide();back.focus({preventScroll:true});};
  $('Embassy').onclick=()=>{location.href='embassy.html'};
  $('Cutter').onclick=()=>{hide();normal({id:'cutter9',part:0,key:'cutter9'});};
  $('Main').onclick=()=>{
    patrolOnly=false;state.filters.jp={};scope('jp');
    $('Special').open=$('Advanced').open=false;
  };
  $('Globe').onclick=()=>{hide();observe();};
  $('Cameras').onclick=async()=>{
    hide();await observe();
    const cameras=document.getElementById('seaOpen');
    if(cameras?.getAttribute('aria-expanded')==='false')cameras.click();
  };
  $('Y4').onclick=()=>{hide();document.getElementById('launchY4').click()};
  $('Shibaura').onclick=()=>{hide();normal(shibauraPreset);};
  $('Saves').onclick=()=>openRecords(null,async entry=>{await resume(entry);});
  $('Next').onclick=()=>{
    const p=selected,v=hull(),mode=$('Start').value;
    if(!p||$('Next').disabled)return;
    state.recent=[p.uid,...state.recent.filter(r=>r!==p.uid)].slice(0,24);persist();hide();
    if(p.kind==='view'){observe();return;}
    if(p.sado){normal({id:p.id,part:p.part+(mode==='quay'?40:mode==='approach'?20:0),key:v.id});return;}
    if(p.izu&&mode==='beach'){normal({id:p.id,part:beachPart,key:'transport80'});return;}
    if(p.izu){normal({id:p.id,part:p.part+(mode==='quay'?20:0),key:v.id});return;}
    const alt=callSites.find(s=>s.port===p.portId||s.key===p.portId);
    if(alt){
      const other=(alt.key===p.portId)!==(mode==='change');
      normal({id:p.id,part:other?alt.part:140+alt.part-227,key:v.id});return;
    }
    if(p.portId==='naha'&&(mode==='tokuchi'||mode==='yamato')){normal({id:p.id,part:mode==='yamato'?yamatoPart:nahaPart,key:v.id});return;}
    if(shodoStart(p.id,p.part)){
      normal({id:p.id,part:mode==='quay'?portPart(shodoStart(p.id,p.part).port):p.part+(mode==='mid'?10:0),key:v.id});return;
    }
    if(isTane(p.id,p.part)){
      normal({id:p.id,part:mode==='mid'?taneApproach(p.part):p.part,key:v.id});
      return;
    }
    if(p.alongside){normal({id:p.id+(v.id==='ropax'?'':'-'+v.id),part:0,key:v.id});return;}
    if(p.route){
      const {start,end}=atlasLeg(p,mode);
      const defaults={...p.defaults,ship:v,start,end};
      go({id:p.id,defaults,mode});return;
    }
    const id=p.main?uragaChoices.find(r=>r.key===v.id&&r.route===(mode==='auto'?'north':mode)).scenario:p.id;
    const part=isIseFerry(p.id,p.part)?p.part+(mode==='mid'?2:0):mode==='dock'?dockId[p.portId]??131:mode==='out'?0:mode==='mid'?1:mode==='free'?2:p.part;
    normal({id,part,key:v.id});
  };
  return {open,hide,all};
}
