// Tokyo MARTIS exercise. The only state here is the simulated radio log.
// JCG guide IV, V.3, VI.1–3; see VHF.md for editions and approximations.
import {unproject} from './coordinates.js';
import {inBayLane} from './bay-rules.js';

const routes={
  uraga:['浦賀水道航路','Uraga Channel'],nakanose:['中ノ瀬航路','Nakanose Channel'],
  bay:['東京湾広域','Tokyo Bay area']
};
const ports={
  tokyoPort:['とうきょう','Tokyo'],kawasakiPort:['かわさき','Kawasaki'],
  chibaPort:['ちば','Chiba'],yokohamaPort:['よこはま','Yokohama']
};
// Lighthouse positions from data/marks.json and the Suno Saki entry of
// data/light-survey.json (NGA M 6452). NOT the E line or Uraga south gate.
const [x0,y0]=[139.67694444,35.14138889],dx=139.7576-x0,dy=34.9752-y0;
function gate({lon,lat}){return dx*(lat-y0)-dy*(lon-x0)}
function inbound(a,b){
  if(!a||gate(a)>=0||gate(b)<0)return false;
  const cross=a.lon+(b.lon-a.lon)*gate(a)/(gate(a)-gate(b));
  return cross>=x0&&cross<=x0+dx;
}
export function tokyoSector(sim){
  if(!sim?.own?.spec||sim.ended||sim.cover||sim.atPark||sim.ocean)return null;
  const {lon,lat}=unproject(sim.own);
  // Game availability only, not the statutory VTS or listening boundary.
  if(!(lat>=34.945&&lat<=35.748&&lon>=139.54&&lon<=140.18))return null;
  if(lat<35.15&&(lon<139.65||lon>139.88))return null;
  if(lat<35.33&&lon<139.602)return null;
  const local=!sim.west||sim.west.geography?.mode==='bay';
  const lane=local&&inBayLane(sim.own),route=local&&sim.zone?.id;
  const id=route==='uraga'||route==='nakanose'?route:lane?.id||'bay';
  return {id,label:routes[id]||[lane.name,lane.en],prefix:ports[id],lon,lat};
}

export function watchEntry(sim,state,sector){
  const previous=state.lastFix;
  state.lastFix=sector&&{lat:sector.lat,lon:sector.lon,time:sim.time};
  if(!sector){delete state.link;delete state.entry;return}
  if(!previous||sim.time-previous.time>3||!inbound(previous,sector))return;
  state.entry=sim.time;
  if(sim.own.spec.length<50||state.ais)return;
  return {
    key:'martis/entry',kind:'gate',
    text:'剱埼・洲埼間から入湾。長さ50 m以上は入域通報の対象です。所定事項をAISで適正送信中の船は除きます。',
    textEn:'Entering Tokyo Bay between Tsurugi and Suno. Entry reporting applies from 50 m, except when the required AIS data is correctly transmitted.'
  };
}

export function tokyoNotice(sector,m){
  if(!sector||!m||m.kind==='limit')return m;
  const warning=m.kind!=='traffic'||m.reason==='wrong-way'||m.reason==='cpa'||
    Number.isFinite(m.distance)&&m.distance<=75&&m.seconds<=120;
  return {...m,martis:sector.id,
    text:'東京マーチス・'+(warning?'警告':'情報')+'　'+(m.kind==='traffic'?sector.label[0]+'。':'')+m.text,
    textEn:'Tokyo MARTIS · '+(warning?'WARNING':'INFORMATION')+' · '+(m.kind==='traffic'?sector.label[1]+'. ':'')+m.textEn};
}

const onAir=(sim,state,sector)=>!!state.link&&state.link.id===sector.id&&sim.time-state.link.time<180;
const current=(sim,state)=>Number.isFinite(state.entry)&&sim.time-state.entry<120;
export function stationMenu(sim,state){
  const sector=tokyoSector(sim);
  if(!sector)return null;
  return {...sector,connected:onAir(sim,state,sector),ais:!!state.ais,report:sim.own.spec.length>=50,
    crossing:current(sim,state)};
}
export function tokyoRequest(sim,state,op,traffic){
  const at=stationMenu(sim,state);
  if(!at)return;
  const {id,label,prefix,connected,ais,report,crossing}=at;
  const out=(text,textEn)=>({kind:'martis',martis:id,text,textEn});
  if(op==='ais'&&report){
    state.ais=!ais;
    return out(state.ais?'練習設定　所定のAIS情報を適正送信中と仮定。入域通報は省略。':'練習設定　AISによる入域通報の免除を仮定しません。',
      state.ais?'Exercise · Required AIS details assumed correct. Entry report omitted.':'Exercise · No exemption assumed for AIS.');
  }
  if(op==='call13'||op==='call16'){
    if(connected)return;
    const ch=op.slice(-2);
    state.link={id,time:sim.time};
    return out('CH'+ch+'　とうきょうマーチス、こちらは模擬船01。\n模擬船01、こちらはとうきょうマーチス。CH14へ（模擬）。',
      'CH'+ch+' · Tokyo MARTIS, this is SIM 01.\nSIM 01, this is Tokyo MARTIS. Change to CH14 (simulation).');
  }
  if(!connected)return;
  if(op==='end'){
    delete state.link;
    return out('模擬交信を終了しました。','Simulated call ended.');
  }
  if(op==='info'){
    const lead=prefix?prefix[0]+'、':'',en=prefix?prefix[1]+'. ':'';
    const lane=id==='uraga'?['航路中央から右側を通航。','Keep to the right of the centre line.']:
      id==='nakanose'?['北航の一方通航。','Northbound traffic only.']:['',''];
    const notice=traffic?tokyoNotice(at,traffic):null;
    return out('CH14　'+lead+label[0]+'の航行情報をお願いします。\n'+(notice?.text||'東京マーチス・情報　'+lane[0]+
      (sim.zone?.limit&&lane[0]?'対水12 kt制限。':'')+'模擬交通の接近情報はありません。'),
      'CH14 · '+en+'Request traffic information for '+label[1]+'.\n'+(notice?.textEn||'Tokyo MARTIS · INFORMATION · '+lane[1]+
      (sim.zone?.limit&&lane[1]?'12 kt STW limit. ':'')+'No active simulated traffic notice.'));
  }
  if(op!=='entry'||ais||!report)return;
  const draft=sim.draft??sim.own.spec.draft;
  const destination=sim.mode==='harumiRun'?['東京港・晴海','Harumi, Tokyo']:
    sim.mode==='yokosuka'?['横須賀港','Yokosuka']:null;
  const pos=at.lat.toFixed(4)+'° N '+at.lon.toFixed(4)+'° E';
  const data='SIM 01 / SIM-01 · '+sim.own.spec.length+' m · '+pos;
  const detail=Number.isFinite(draft)?draft.toFixed(1)+' m':null;
  return out('CH14　'+(crossing?'入域通報（模擬）':'入域通報例（入域線の通過未判定）')+'\n船名／呼出符号・全長・現在位置　'+data+
    '。喫水 '+(detail||'未確認')+'。'+(destination?'仕向港 '+destination[0]+'。':'仕向港は確定時に付記。'),
    'CH14 · '+(crossing?'Simulated entry report':'Example only · no recent entry detected')+'\nVessel / call sign · length · position: '+data+
    '. Draught '+(detail||'unknown')+'. '+(destination?'Destination '+destination[1]+'.':'Include destination when known.'));
}
