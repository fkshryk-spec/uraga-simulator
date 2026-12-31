import {coastLabel} from './ais-coast.js';
import {workLabel} from './work-models.js';
import {reportedStatus,supportIdentity} from './ais-mooring.js';
import {whistleAt,soundHorn,stopHorns} from './whistle.js';
import {dateFmt,timeFmt,positionText,project,fixedEpoch} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {dist,RAD} from './simulation.js';
import {formatDistance} from './distance.js';
import {publicEdition} from './edition.js';
import {shipLabel} from './ship-label.js';
import {predictCPA,formatCPA} from './cpa.js';
import {NEAR_METRES,CPA_METRES,selectContact,selectedContact} from './traffic-labels.js';

const dash='—';
const clean=v=>typeof v==='string'?v.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[@ ]+$/,'').trim():'';
const searchKey=v=>v.normalize('NFKC').toUpperCase().replace(/\s+/g,'');
const stamp=t=>Number.isFinite(t)?dateFmt.format(t)+' '+timeFmt.format(t)+' JST':dash;
const historyTarget=feed=>Number.isFinite(feed.target)?feed.target:fixedEpoch;
const historyStamp=feed=>stamp(historyTarget(feed)).replace(/:00 JST$/,' JST');
const integer=n=>n.toLocaleString('en-US');
const metres=n=>Number.isFinite(n)&&n>0?n+' m':dash;
const degree=a=>Number.isFinite(a)&&a>=0&&a<360?(Math.round(a*10)%3600/10).toFixed(1).padStart(5,'0')+'°':dash;
const course=r=>degree((r/RAD%360+360)%360);
const knots=v=>Number.isFinite(v)&&v>=0&&v<102.3?v.toFixed(1)+(v===102.2?'+':'')+' kt':dash;
const sourceLabel=s=>s==='aishub'?'AISHub':s==='aisstream'?'aisstream.io':s;

// AIS class A code tables: https://www.navcen.uscg.gov/ais-class-a-reports
const kinds={
  20:['地面効果翼船','Wing in ground'],30:['漁船','Fishing'],31:['曳航船','Towing'],32:['長大物等の曳航船','Large tow'],
  33:['浚渫・水中作業船','Dredging / underwater'],34:['潜水作業船','Diving operations'],35:['軍事活動船','Military operations'],
  36:['帆船','Sailing'],37:['プレジャーボート','Pleasure craft'],40:['高速船','High-speed craft'],
  50:['水先船','Pilot vessel'],51:['捜索救助船','Search and rescue'],52:['タグボート','Tug'],53:['港湾業務船','Port tender'],
  54:['汚染防除船','Anti-pollution'],55:['取締船','Law enforcement'],58:['医療輸送船','Medical transport'],
  60:['旅客船','Passenger'],70:['貨物船','Cargo'],80:['タンカー','Tanker'],90:['その他','Other']
};
const statuses=[
  ['機走中','Under way by engine'],['錨泊中','At anchor'],['運転不自由','Not under command'],['操縦性能制限','Restricted manoeuvrability'],
  ['喫水制限','Constrained by draught'],['係留中','Moored'],['乗揚げ','Aground'],['操業中','Fishing'],['帆走中','Under sail'],
  null,null,['船尾曳航','Towing astern'],['押航・横曳き','Pushing or alongside']
];
function kindName(p,tr){
  if(p.kind==='aton')return tr('航路標識','Aid to navigation');
  if(p.kind==='base')return tr('基地局','Base station');
  const n=p.type;
  if(!Number.isInteger(n)||n<1||n>99)return dash;
  const category=Math.floor(n/10)*10;
  const name=kinds[n]??([20,40,60,70,80,90].includes(category)?kinds[category]:null);
  return (name?tr(...name):tr('コード','Code'))+' · '+n;
}
const position=f=>{
  if(f?.geometry?.type!=='Point')return null;
  const [lon,lat]=f.geometry.coordinates??[];
  return Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90?project(lon,lat):null;
};
const pointText=pt=>pt?positionText(pt):dash;
const sourceOf=p=>clean(p.source)?'Open Waters AIS / '+sourceLabel(clean(p.source)):dash;
const mmsiOf=(p,id)=>/^\d{1,9}$/.test(p.mmsi??id)&&Number(p.mmsi??id)>0?String(p.mmsi??id).padStart(9,'0'):dash;
const adjustmentNames={
  hayatomo:['早鞆瀬戸・先行船に合わせて減速','Hayatomo · slowing behind vessel ahead'],
  'head-on':['行き会い','Head-on'],crossing:['横切り','Crossing'],overtaking:['追越し','Overtaking'],
  following:['船間距離の調整','Following distance'],stopped:['停止船への接近','Stopped contact'],
  junction:['航路の接続部','Route junction'],route:['航路航行船の通過待ち','Yielding to route traffic'],
  oblique:['航路手前で待機','Waiting outside the route'],merge:['合流','Merging'],
  emergency:['衝突回避','Emergency avoidance'],coast:['陸岸への接近','Shore proximity'],
  wake:['かき筏・引き波注意','Reduce wake near rafts'],narrow:['狭水道','Narrow channel'],harbour:['港口付近','Harbour entrance'],arrival:['目的地への接近','Approaching destination']
};
function timeToClosest(seconds,tr){
  if(!Number.isFinite(seconds)||seconds<0)return dash;
  const sec=Math.round(seconds),min=Math.floor(sec/60);
  return (min?min+tr('分','m '):'')+(sec%60)+tr('秒','s');
}
// Freeze the model readouts with the rest of the inspector. Neither the
// onward route nor the current manoeuvre is part of the received AIS report.
function trafficStatus(t,en,tr){
  if(!t?.active)return null;
  const v=t.voyage,rule=t.giveWayRule,factor=t.giveWayFactor??1;
  const destination=clean(en&&v?.destinationEn)||clean(v?.destination);
  const route=clean(en&&v?.routeNameEn)||clean(v?.routeName);
  const source=v?.source==='ais'?tr('AIS仕向地を参照','From AIS destination'):
    v?.source==='inferred'?tr('推定','Inferred'):tr('模擬','Simulated');
  const reason=t.whistleLeg?tr('汽笛を受けて進路を調整中（模擬）','Responding to whistle (simulated)'):t.routeHeld?tr('経路の推定を保留・船位保持','No route assigned · holding position'):
    Object.hasOwn(adjustmentNames,rule)?tr(...adjustmentNames[rule]):
    rule?tr('航行調整','Manoeuvring'):factor<.999&&!v?.arrived?tr('速力調整','Speed adjustment'):'';
  const target=rule?(t.giveWayTo==='自船'?tr('自船','Own ship'):clean(t.giveWayTo)):'';
  const cpa=target&&t.closestApproach;
  return {
    destination,route,source,arrived:!!v?.arrived,reason,target,
    speed:knots(t.speed*factor/KNOT),
    range:formatDistance(cpa?.range),cpa:formatDistance(cpa?.distance),tcpa:timeToClosest(cpa?.seconds,tr)
  };
}

// Merge by the same id the 3D scene uses. Retain the raw report even if
// start-up filtering excluded it, or a scheduled ferry replaced it.
export function aisRecords(sim,english=false){
  const tr=(ja,en)=>english?en:ja;
  const joined=new Map();
  for(const f of sim.feed?.snapshot?.features??[]){
    if(f?.id!=null)joined.set(String(f.id),{feature:f});
  }
  for(const ship of sim.traffic){
    const id=String(ship.id);
    joined.set(id,{...joined.get(id),ship});
  }
  if(sim.feed?.morning){
    for(const requested of sim.feed.requestedIds??[]){
      const id=String(requested);
      if(!joined.get(id)?.feature)joined.set(id,{...joined.get(id),missing:true});
    }
  }
  const list=[];
  for(const [id,{ship,feature,missing=false}] of joined){
    const identity=ship?.spec?.naval?ship.spec:supportIdentity(feature?.properties);
    const masked=!!identity;
    const p=masked?{...feature?.properties,name:'',callsign:'',imo:null,destination:'',mmsi:null}:feature?.properties??{};
    const active=!!ship?.active;
    const state=missing?tr('履歴欠測','No history'):ship?.fishingRun?tr('模擬操業','Simulated fishing'):ship?.line?tr('定期便モデル','Scheduled'):!feature?tr('追加船','Scenario'):
      p.kind==='aton'||p.kind==='base'?kindName(p,tr):ship?.moored?tr('AIS 係留中','AIS moored'):tr('AIS推算','AIS replay');
    const label=active&&!ship.line&&(ship.seasonalBoat||publicEdition&&(sim.feed.failed||sim.feed.simulated))?tr('架空船','Simulated'):active||missing?state:ship?tr('表示終了','Inactive'):tr('未配置','Not placed');
    const seen=Date.parse(p.seen);
    const offsetSeconds=sim.feed?.morning&&Number.isFinite(seen)?Math.round((seen-historyTarget(sim.feed))/1000):null;
    const model=feature?null:ship?.spec?.model;
    const type=ship?.spec?.workKey?workLabel(ship.spec.workKey,tr):
      model==='fishing'?tr(...kinds[30]):model==='pleasure'?tr('プレジャーボート','Pleasure craft'):
      ship?.spec?.coastKey?coastLabel(ship.spec,tr):ship?.spec?.jcg?tr('海保 ','JCG ')+(ship.spec.model==='patrolSmall'?tr('巡視艇','Patrol craft'):tr('巡視船','Patrol vessel')):kindName(p,tr);
    const reported=position(feature);
    const mmsi=masked?dash:mmsiOf(p,id);
    const name=ship?.workSite?type+' '+ship.workSite:
      masked?tr(identity.name,identity.nameEn):clean(shipLabel(ship?.name||p.name,id))||mmsi;
    const range=active?dist(sim.own,ship):Infinity;
    const bearing=active&&range>.001?course(Math.atan2(ship.x-sim.own.x,sim.own.z-ship.z)):dash;
    const rangeText=formatDistance(range);
    const destinationRaw=masked?'':clean(p.destination)||clean(ship?.destinationRaw);
    const motion=trafficStatus(ship,english,tr);
    const key=[masked?'':id,mmsi,name,clean(shipLabel(p.name,id)),type,ship?.spec?.jcg?'海保 JCG 巡視':'',String(p.imo??''),clean(p.callsign),destinationRaw,label,state,
      motion?.destination,motion?.route,motion?.reason,motion?.target,motion?.destination&&motion.source,
      motion?.arrived&&tr('到達','Arrived')].filter(Boolean).map(searchKey).join('|');
    const prediction=active?predictCPA(sim,ship,p):null;
    list.push({id,name,masked,mmsi,p,feature,ship,active,state,label,type,reported,bearing,range,rangeText,key,missing,offsetSeconds,destinationRaw,motion,prediction});
  }
  return list.sort((a,b)=>a.range-b.range||a.name.localeCompare(b.name,'ja'));
}
export const searchAIS=(all,query)=>{
  const q=searchKey(query);
  return q?all.filter(r=>r.key.includes(q)):all;
};

function el(tag,cls,value){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(value!=null)e.textContent=value;
  return e;
}
function fields(rows){
  const grid=el('dl','aisFacts');
  for(const [key,value,wide] of rows){
    const group=el('div',wide?'aisWide':'');
    group.append(el('dt','',key),el('dd','',value||dash));
    grid.append(group);
  }
  return grid;
}
function forecast(result,tr){
  const block=el('div','aisForecast');
  const f=formatCPA(result,tr(false,true));
  const head=el('div','aisBand');
  head.append(el('b','',tr('自船との最接近予測','Predicted closest approach to own ship')),
    el('span','',f.status));
  block.append(head);
  if(result.seconds!=null){
    const row=el('div','aisForecastValues');
    for(const [title,value] of [
      [tr('船位間距離 CPA','Distance CPA'),f.cpa],
      [tr('最接近まで TCPA','Time to CPA'),f.tcpa],
      [tr('予想時刻','Predicted time'),f.jst]
    ]){
      const cell=el('div');
      cell.append(el('span','',title),el('strong','',value));
      row.append(cell);
    }
    block.append(row);
  }
  block.append(el('div','aisNote',tr('両船が現在の対地針路・対地速力を保つ場合の予測です。',
    'Assumes both vessels maintain their current course and speed over ground.')));
  return block;
}
function renderTraffic(box,m,tr){
  if(m.destination||m.route){
    const voyage=el('div','aisVoyage');
    if(m.destination){
      const head=el('div','aisVoyageLine');
      head.append(el('span','',tr('模擬目的地','Simulated destination')),el('b','',m.destination),
        el('span','aisOrigin',m.source+(m.arrived?tr(' · 到達',' · Arrived'):'')));
      voyage.append(head);
    }
    if(m.route)voyage.append(el('div','aisNote',tr('予定経路（推定）　','Estimated route · ')+m.route));
    box.append(voyage);
  }
  if(!m.reason)return;
  const action=el('div','aisAction');
  const status=el('div','aisVoyageLine');
  status.append(el('span','',tr('選択船の操船判断','Selected vessel’s manoeuvre')),el('b','',m.reason));
  if(m.target)status.append(el('span','aisContact',tr('相手　','Contact · ')+m.target));
  action.append(status);
  const readouts=[[tr('相手まで','Range'),m.range],[tr('最接近距離 CPA','CPA'),m.cpa],[tr('最接近まで TCPA','TCPA'),m.tcpa]];
  const predicted=el('div','aisEstimate');
  for(const [title,value] of readouts){
    if(value===dash)continue;
    const cell=el('span');
    cell.append(el('span','',title+' '),el('b','',value));
    predicted.append(cell);
  }
  if(predicted.childElementCount&&m.target!==tr('自船','Own ship'))action.append(predicted);
  box.append(action);
}
function renderRecord(area,sim,r,tr){
  area.replaceChildren();
  area.scrollTop=0;
  if(!r){
    area.append(el('div','aisEmpty',tr('一致する情報がありません','No matching records')));
    return;
  }
  const {ship,feature,p,active,mmsi,label,name,type,rangeText,bearing,reported}=r;
  area.append(el('div','aisSubtitle',label+'   /   '+(r.masked?tr('識別情報非表示','Identity hidden'):mmsi===dash?'ID '+r.id:'MMSI '+mmsi)),el('h3','aisName',name));
  if(active){
    const box=el('div','aisReplay');
    const title=el('div','aisBand');
    title.append(el('b','',tr('シミュレーション推算','Simulated position')),
      el('span','',timeFmt.format(sim.epoch+1000*sim.time)+' JST'));
    const range=el('div','aisDistance');
    range.append(el('span','',tr('自船から','From own ship')),el('strong','',rangeText),el('span','',tr('真方位','True bearing')),el('strong','',bearing));
    const position=el('div','aisProjected');
    position.append(el('span','',pointText(ship)),el('span','',tr('針路 ','Course ')+course(ship.heading)+'  /  '+tr('模擬速力 ','Sim. speed ')+r.motion.speed));
    box.append(title,range,forecast(r.prediction,tr),position);
    renderTraffic(box,r.motion,tr);
    if(ship.moored){
      box.append(el('div','aisNote',tr('係留中の報告位置を保持。','Holding the reported mooring position. ')+
        (ship.headingFromQuay?tr('向きは近くの岸壁から推定。','Orientation estimated from nearby quay.'):
         ship.headingMissing?tr('船首方位は未確認。','Heading unavailable.'):'')+
        (ship.spec.naval?tr('艦名・艦番号非表示。外観は推定。','Generic model. Identity hidden.') :'')));
    }
    if(ship.navStatus===7&&!ship.spec.fishingMethod)
      box.append(el('div','aisNote',tr('漁法不明のため灯火は非トロール船と仮定。','Gear unknown. Non-trawling lights assumed.')));
    if(ship.exercise)box.append(el('div','aisNote',tr('演習用の仮想船です。実際の配置ではありません。','Exercise contact only. No reported position.')));
    else if(ship.spec?.coastKey){
      const dim=metres(ship.spec.length)+' × '+metres(ship.spec.beam);
      const estimated=ship.spec.lengthEstimated||ship.spec.beamEstimated;
      box.append(el('div','aisNote',type+' · '+dim+' · '+(estimated?
        tr('外観・欠測寸法は推定。所属未確認。','Estimated appearance and missing dimensions. Operator unverified.'):
        tr('外観は推定。所属未確認。','Estimated appearance. Operator unverified.'))));
    }
    else if(ship.spec?.jcg)box.append(el('div','aisNote',tr('AISの識別情報から海保と推定。船体は汎用モデルです。','JCG inferred from AIS identity. Generic patrol model.')));
    if(ship.spec?.appearanceEstimate)box.append(el('div','aisNote',tr('外観は内航499総トン型で代用しています。総トン数と積荷は未確認です。','Estimated appearance using a 499 GT coaster. Tonnage and cargo not verified.')));
    if(ship.fishingRun)box.append(el('div','aisNote',tr('操業位置と動きは練習用の想定です。','Exercise fishing grounds and movements.')));
    else if(ship.line)box.append(el('div','aisNote',tr('定期航路のモデルで運航。AIS報告の船位は使用していません。','Scheduled model. Positions are independent of the AIS report.')));
    else if(ship.track&&!r.motion.route)box.append(el('div','aisNote',tr('航路に沿って針路を推算','Simulated track follows the route')));
    area.append(box);
    const sound=whistleAt(ship,sim.own);
    const test=el('div','aisHorn'),preview=el('button','listenHorn',tr('汽笛を試聴','Hear whistle'));
    const description=tr('自船方向の推定範囲 ','Est. range ')+formatDistance(sound.range);
    const status=el('span','',description+(sound.audible?tr(' · 到達まで ',' · delay ')+sound.delay.toFixed(1)+tr('秒',' s'):tr(' · 範囲外',' · out of range')));
    preview.type='button';preview.disabled=!sound.audible;
    preview.onclick=()=>{
      stopHorns();
      const ok=soundHorn(ship,1,sim.own);
      status.textContent=ok?tr('短音を送出 · 約','Short blast · ')+sound.delay.toFixed(1)+tr('秒後に到達',' s delay'):tr('音声を再生できません','Audio unavailable');
      if(ok){
        clearTimeout(preview.replay);
        preview.replay=setTimeout(()=>{status.textContent=description+tr(' · 試聴終了',' · done');},(1.4+sound.delay)*1000);
      }
    };
    test.append(preview,status);area.append(test);
  }else{
    area.append(el('div','aisMuted',tr('シミュレーション上の船位はありません。','No current position in the simulation.')));
  }
  const feed=sim.feed;
  if(ship?.gear)area.append(el('div','aisMuted',ship.gear.kind==='komase'?
    tr('イカナゴ込網 · 幅約200m（配置は推定）','Sand lance set net · ~200 m wide (simulated)'):
    tr('流刺し網 · 南北約600m（配置・長さは推定）','Drift net · ~600 m N–S (estimated length and placement)')));
  if(ship?.seasonalBoat||publicEdition&&(sim.feed.failed||sim.feed.simulated)){
    if(ship?.spec)area.append(fields([
      [tr('全長','Length'),metres(ship.spec.length)],[tr('幅','Beam'),metres(ship.spec.beam)]
    ]));
    return;
  }
  if(r.missing){
    area.append(el('div','aisMuted',historyStamp(feed)+tr(' の前後5分で有効なAIS履歴を取得できませんでした。',' · No valid AIS track retrieved within ±5 min.')));
    return;
  }
  if(!feature){
    area.append(el('div','aisMuted',tr('このモデルに対応するAIS報告はありません。','No AIS report for this model.')));
    return;
  }
  const seen=Date.parse(p.seen);
  const now=feed.fetched??Date.now();
  const age=Number.isFinite(seen)?integer(Math.max(0,Math.floor((now-seen)/60000)))+tr(' 分',' min'):dash;
  const offset=r.offsetSeconds===null?dash:(r.offsetSeconds>0?'+':'')+r.offsetSeconds+tr(' 秒',' s');
  const report=el('div','aisBand aisReported');
  report.append(el('b','',tr('AIS報告値','AIS report')),el('span','',stamp(seen)));
  const status=reportedStatus(p),nav=statuses[status]?tr(...statuses[status]):dash;
  const details=fields([
    [tr('仕向地（AIS原文）','AIS destination as sent'),r.destinationRaw,true],
    [tr('報告船位','Reported position'),pointText(reported),true],
    [tr('対地針路 COG','Course COG'),degree(p.cog)],[tr('対地速力 SOG','Speed SOG'),knots(p.sog)],
    [tr('船首方位 HDG','Heading HDG'),degree(p.heading)],[tr('航海状態','Navigation'),nav],
    [tr('報告名','Reported name'),!r.masked&&shipLabel(p.name,r.id)===p.name?clean(p.name):tr('船名非表示','Name withheld')],[tr('船種・種別','Type'),type],
    ['IMO',Number.isInteger(p.imo)&&p.imo>0?p.imo:dash],[tr('呼出符号','Call sign'),clean(p.callsign)],
    [tr('船籍コード','Flag code'),clean(p.flag)],[tr('喫水','Draught'),p.draught===25.5?'25.5+ m':metres(p.draught)],
    [tr('全長','Length'),metres(p.length)],[tr('幅','Beam'),metres(p.beam)],
    [tr('ETA（原文）','ETA as sent'),clean(p.eta),true],
    [tr('取得時刻','Fetched'),stamp(feed.fetched),true],
    [feed.morning?tr('指定時刻との差','Time offset'):feed.real?tr('取得時の遅れ','Age at capture'):tr('現在からの経過','Age now'),feed.morning?offset:age],
    [tr('報告形式','Message'),clean(p.msg_type)],
    [tr('出典','Source'),feed.morning&&p.source==='Open Waters · track'?'Open Waters AIS / '+tr('航跡履歴・提供元不明','Track · provider unknown'):sourceOf(p),true]
  ]);
  area.append(report);
  if(feed.morning)area.append(el('div','aisNote',tr('指定時刻の前後5分で最も近いAIS報告を使っています。','Nearest AIS report within ±5 min of the requested time.')));
  area.append(details);
  if(p.station&&p.station!==p.source)area.append(el('div','aisNote',tr('受信局 ','Station ')+clean(p.station)));
}

export function setupAIS({getSim,isEnglish}){
  const dialog=el('dialog','panel');
  dialog.id='aisPanel';
  dialog.setAttribute('aria-labelledby','aisTitle');
  // Only the fixed UI shell uses HTML. All report values enter as text nodes.
  dialog.innerHTML='<div class="aisTop"><div class="aisRadar" aria-hidden="true"></div>'+
    '<div><h2 id="aisTitle"></h2><div id="aisSummary"></div></div>'+
    '<button id="aisClose" type="button">×</button></div>'+
    '<div class="aisGrid"><div class="aisBrowse">'+
    '<div class="aisFind"><input type="search" autocomplete="off" spellcheck="false" id="aisSearch" autofocus>'+
    '<div class="trafficSettings"><label><span id="trafficCaption"></span><select id="trafficLabels"></select></label>'+
    '<label><span id="traceCaption"></span> <select id="trackMinutes"></select></label></div>'+
    '<button id="clearTrace" type="button" hidden></button><div id="aisCount" role="status"></div></div>'+
    '<div id="aisList"></div></div><div id="aisDetail" tabindex="0"></div></div>'+
    '<div class="aisFoot"></div>';
  document.body.append(dialog);
  const $=id=>dialog.querySelector('#'+id);
  const labelModes={all:['全表示','All'],near:['近距離のみ','Nearby only'],off:['非表示','Off']};
  for(const mode of Object.keys(labelModes))$('trafficLabels').add(new Option('',mode,mode==='near',mode==='near'));
  for(const n of [0,5,15,30,60])$('trackMinutes').add(new Option(String(n),String(n),n===30,n===30));
  const input=$('aisSearch'),list=$('aisList'),detail=$('aisDetail');
  const tr=(ja,en)=>isEnglish()?en:ja;
  let sim,all,results,selected;
  function pin(id){
    selectContact(sim,id);
    const clear=$('clearTrace');
    clear.hidden=id==null;
    clear.textContent=tr('航跡の選択を解除','Clear selected track');
  }
  $('clearTrace').addEventListener('click',()=>pin(null));
  function select(index,reveal,explicit=true){
    if(selected>=0)list.children[selected]?.removeAttribute('aria-current');
    selected=index;
    const next=list.children[index];
    if(next){
      if(explicit)pin(results[index].id);
      next.setAttribute('aria-current','true');
      if(reveal)next.scrollIntoView({block:'nearest'});
    }
    renderRecord(detail,sim,results[index],tr);
  }
  function filter(id){
    results=searchAIS(all,input.value);
    $('aisCount').textContent=results.length+' / '+all.length+tr(' 件　自船から近い順',' results · nearest first');
    const items=document.createDocumentFragment();
    for(const r of results){
      const button=el('button','aisRow');
      button.type='button';
      button.dataset.shipId=r.id;
      const meta=r.masked?tr('識別情報非表示','Identity hidden'):r.mmsi===dash?r.id:r.mmsi;
      button.append(el('b','',r.name),el('strong','',r.rangeText),el('small','',meta+'  ·  '+r.label),el('small','',r.bearing));
      const m=r.motion;
      if(m?.destination||m?.reason){
        const destination=m.destination?(m.arrived?tr('到達 ','Arrived '):'→ ')+m.destination:'';
        button.append(el('small',m.reason?'aisIntent adjusting':'aisIntent',[destination,m.reason].filter(Boolean).join(' · ')));
      }
      items.append(button);
    }
    list.replaceChildren(items);
    list.scrollTop=0;
    selected=-1;
    select(Math.max(0,results.findIndex(r=>r.id===id)),true,false);
  }
  function open(id){
    if(dialog.open||document.getElementById('aisDetails').disabled)return;
    sim=getSim();
    if(!sim?.feed)return;
    all=aisRecords(sim,isEnglish());
    $('aisTitle').textContent=tr('AIS 詳細','AIS details');
    const gaps=all.filter(r=>r.missing).length;
    $('aisSummary').textContent=sim.feed.localSample?tr('演習中・現地のAISは未取得','Exercise · local AIS not loaded'):sim.feed.morning?historyStamp(sim.feed)+
      (sim.feed.automatic?tr(' 履歴・自動選択した船のみ',' · auto-selected tracks only'):tr(' 履歴・指定船のみ',' · selected tracks only'))+
      (gaps?tr('・欠測 '+gaps+'隻',' · '+gaps+' missing'):''):
      sim.feed.real?tr('取得時点で固定・自動更新なし','Snapshot · no live updates')+
        (sim.feed.presetTime?tr(' · 模擬時刻とは別',' · separate sim clock'):''):
      sim.feed.failed==='morning'?historyStamp(sim.feed)+tr(' 履歴取得失敗・添付例で代用',' tracks unavailable · saved reports'):
      tr('保存データ・実時間ではありません','Saved reports · not live');
    if(sim.feed.real||sim.feed.morning){
      const {received,placed,truncated}=sim.feed;
      $('aisSummary').textContent+=tr(' · 取得 '+received+'隻 · 配置 '+placed+'隻',' · '+received+' received · '+placed+' placed')+
        (truncated?tr(' · 一部のみ',' · partial'):'');
    }
    $('aisClose').ariaLabel=tr('閉じる','Close');
    $('trafficCaption').textContent=tr('他船ラベル','Ship labels');
    for(const o of $('trafficLabels').options)o.textContent=tr(...labelModes[o.value]);
    const near=formatDistance(NEAR_METRES),cpa=formatDistance(CPA_METRES);
    $('trafficLabels').title=tr(
      `「近距離のみ」は自船から${near}以内の船と、最接近距離（CPA）が${cpa}以内の接近船を表示。重なる場合は近い船を優先します。`,
      `Nearby only shows vessels within ${near} and approaching vessels with a CPA of ${cpa} or less. Closer vessels take priority when labels overlap.`);
    $('traceCaption').textContent=tr('航跡','Tracks');
    for(const o of $('trackMinutes').options)o.textContent=Number(o.value)?o.value+tr('分',' min'):tr('なし','Off');
    $('trackMinutes').title=tr(`選択船とCPAが${cpa}以内の接近船のみ。実線は報告時点までのAIS、破線は架空交通。`,`Selected ship and approaching ships with CPA ≤ ${cpa}. Solid tracks end at the AIS report. Dashed tracks show simulated traffic.`);
    input.placeholder=tr('船名・MMSI・仕向地・経路・操船判断','Name, MMSI, destination, route, action');
    input.title=tr('IMO・呼出符号・模擬目的地・調整相手でも検索できます','Also searches IMO, call sign, simulated destination and contacts');
    input.ariaLabel=tr('AIS検索','Search AIS');
    if(publicEdition&&(sim.feed.failed||sim.feed.simulated)){
      $('aisTitle').textContent=tr('交通船の詳細','Traffic details');
      $('aisSummary').textContent=(sim.feed.failed==='morning'?historyStamp(sim.feed)+tr(' 履歴取得不可 · ',' · history unavailable · '):'')+
        tr('架空の交通・実AIS不使用','Simulated traffic · No real AIS');
      input.ariaLabel=tr('交通船を検索','Search traffic');
      input.placeholder=tr('船名・模擬目的地・経路','Name, destination, route');
      input.title=input.placeholder;
    }
    // On touch devices do not obscure the incidentally selected vessel with a keyboard.
    input.autofocus=!matchMedia('(pointer: coarse)').matches;
    input.value='';
    dialog.querySelector('.aisFoot').textContent=tr('シミュレーション専用。実航海には使用不可　／　— は情報なし','Simulation only. Not for navigation.   —  Unavailable');
    if(!sim.feed.localSample&&!sim.feed.simulated&&(!publicEdition||!sim.feed.failed)){
      const credits=document.getElementById('aisAttribution').cloneNode(true);
      credits.removeAttribute('id');
      credits.hidden=false;
      dialog.querySelector('.aisFoot').prepend(credits);
    }
    dialog.showModal();
    pin(id??selectedContact(sim));
    filter(selectedContact(sim));
  }
  input.addEventListener('input',()=>filter());
  list.addEventListener('click',e=>{
    const row=e.target.closest('.aisRow');
    if(row)select(results.findIndex(r=>r.id===row.dataset.shipId),false);
  });
  dialog.addEventListener('keydown',e=>{
    if(!e.isComposing&&e.key==='Escape'){
      e.preventDefault();
      dialog.close();
      return;
    }
    if(e.isComposing||e.target===detail||e.target.closest('.trafficSettings')||!results.length)return;
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();
      select(Math.max(0,Math.min(results.length-1,selected+(e.key==='ArrowUp'?-1:1))),true);
      if(e.target!==input)list.children[selected].focus({preventScroll:true});
    }else if(e.target===input&&e.key==='Enter'){
      e.preventDefault();
      pin(results[selected].id);
      detail.focus({preventScroll:true});
    }
  });
  $('aisClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    stopHorns();sim=all=results=null;
    list.replaceChildren();
    detail.replaceChildren();
  });
  document.getElementById('aisDetails').addEventListener('click',()=>open());
  dialog.openFor=open;
  return dialog;
}
