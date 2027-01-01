// Build-time data only. The public page never needs the route geometry,
// launch settings, hidden vessel definitions, or the simulator itself.
import {readFileSync} from 'node:fs';
import {atlasCatalogue,fits,zones,kinds} from './src/atlas-index.js';
import {fleet} from './src/north-voyage.js';
import {merchantRoutes,patrolRoutes} from './src/simulation.js';
import {regions} from './src/world.js';
import models from './data/ships.json' with {type:'json'};
import {periodKeys} from './src/carrier-register.js';

// launch-atlas.js reads the localized westShip options, not all of ships.json.
// Include route-specific options even when initially hidden. fits resolves them.
function localFleet(){
  const html=readFileSync(new URL('./src/shell.html',import.meta.url),'utf8');
  const select=html.match(/<select\b[^>]*\bid="westShip"[^>]*>([\s\S]*?)<\/select>/)?.[1];
  if(!select)throw Error('No departure fleet found');
  const list=[];
  for(const [,id,label] of select.matchAll(/<option\s+value="([^"]+)"[^>]*>([^<]+)<\/option>/g)){
    if(!models[id])throw Error('Unknown departure vessel '+id);
    if(models[id].selectable!==false)list.push({...models[id],id,name:label.trim()});
  }
  // main.js adds these dynamically, before mounting the atlas.
  for(const id of ['icebreaker','escort190']){
    if(id==='escort190'&&models[id]?.selectable!==true)continue;
    if(!list.some(v=>v.id===id))list.push({...models[id],id});
  }
  return list;
}

const uses={
  cadetGinga:'汽船練習船・可変ピッチの1軸船',cadetSeiun:'汽船練習船・可変ピッチの1軸船',
  cadetNippon:'帆船練習船・帆走と2軸機走',cadetKaiwo:'帆船練習船・帆走と2軸機走',
  container:'コンテナ輸送',container364:'大型コンテナ輸送',container400:'大容量コンテナ輸送',
  lng:'液化天然ガスの輸送',windlng:'硬翼帆で推進を補助するLNG輸送',cape290:'鉱石・石炭の輸送',
  roro:'車両・トレーラーの輸送',pctc:'完成車の輸送',bunker95:'船舶への燃料補給',
  cable:'海底ケーブルの敷設',coastal499:'鋼材・一般貨物の内航輸送',box499:'コンテナの内航輸送',
  oil499:'化学品・油の内航輸送',cement499:'セメント・石灰石の輸送',bulk190:'ばら積み貨物輸送',
  izu118:'伊豆諸島の旅客・コンテナ輸送',cargoFerry121:'離島への貨物輸送',jetfoil30:'水中翼による高速旅客輸送',
  tanker:'油類の輸送',vlcc:'原油の大量輸送',pleasure:'沿岸の遊覧',liner1912:'歴史客船での航海',
  cruise230:'クルーズ旅行',icebreaker:'南極への補給・砕氷',cargo:'一般貨物の輸送',
  trawler:'底引き網漁',squid:'イカ釣り漁',tuna:'まぐろ漁',reefer:'冷凍貨物の輸送',
  bulk:'ばら積み貨物輸送',research:'海洋調査',cruise:'探検クルーズ',tour:'クルーズ旅行',
  whale:'ホエールウォッチング',shortsea:'沿岸の貨物輸送',supply:'寒冷地への補給',breaker:'砕氷・船団の先導',
  crude:'原油の輸送',suezmax:'原油の輸送',aframax:'原油の輸送',lpg:'液化石油ガスの輸送',product:'石油製品の輸送'
};
const limits={
  icebreaker:'昭和基地コース専用',pctc:'伊良湖水道・名古屋港で選択',bulk190:'ジブチ港で選択',
  container400:'パナマ運河は対象外',liner1912:'歴史上の民間客船',ferry199:'推進方式を出航設定で選択'
};
const rank={civil:0,patrol:1,naval:2,history:3};
function shipFor(v,ocean){
  if(v.patrol)ocean=null; // One public entry for the same hull on both chart types.
  const {id:key,name,beam}=v;
  // Use the published overall length in the reference table, keeping the simulation dimensions unchanged.
  const length=!ocean&&key==='usCruiser'?172.8216:v.length; // 567 ft
  // The ocean and local modes can reuse the same hull key for different ships.
  // Two 190 m bulkers differ in beam, and two 56 m options in regional display names.
  const history=!ocean&&((v.carrierPeriod||v.periodExtra)||['historic132','kurofune','destroyer129','destroyer118a','destroyer118b','historic263'].includes(key));
  const group=history?'history':!ocean&&v.patrol?'patrol':!ocean&&v.model==='escort'?'naval':'civil';
  const id=ocean?['sea',key,length,beam,...(key==='shortsea'?[ocean]:[])].join('-'):
    group==='civil'?key:[group,length,beam,...((v.carrierPeriod||v.periodExtra)?[(v.carrierPeriod||v.periodExtra)]:[])].join('-');
  const use=history?'歴史船の操船':group==='patrol'?'国内・海外の操船（北極海航路と昭和基地を除く）':group==='naval'?'国内海域の操船':
    /^ferry|^ropax$/.test(key)?'旅客・車両の輸送':ocean&&key==='pleasure'?'ヨットでの遊覧':uses[key]??'用途未確認';
  if(!use||!Number.isFinite(length)||!Number.isFinite(beam))throw Error('Incomplete public vessel '+id);
  const limit=ocean?'遠洋モードの対象区間で選択':group==='patrol'?'操船のみ・接触前に一時停止。ゴースト共有は対象外。':group!=='civil'||v.domesticOnly?'国内のみ':limits[key];
  return {id,name,group,length,beam,use,...(limit?{limit}:{})};
}

function areaDetail(p){
  const kind=p.port?'港・開始地点':p.route||p.name.includes('→')?'航路':kinds[p.kind];
  const specific=p.main?'浦賀水道・東京湾':p.alongside?'目差し係留':
    p.portId==='naha'?'倭口は内航499総トン型・73m級カーフェリー・全長73m以下かつ喫水5m未満の巡視船艇':
    p.terminal?.berth?.code==='shukutsu'?'模擬岸壁 370 m・水深10 m':
    p.route&&p.port?p.route.name:p.route?'遠洋モード':regions[p.id]?.pack==='bay'?'東京湾':null;
  return [zones[p.z],kind,specific].filter(Boolean).join(' · ');
}

export function portalCatalog(){
  const local=localFleet(),areas=[],seen=new Map(),ocean=new Map();
  const uraga=new Set([...merchantRoutes.concat(patrolRoutes).map(v=>v.key),'escort150','escort133','escort161','escort197','escort248',...periodKeys]);
  for(const p of atlasCatalogue()){
    if(p.kind==='view')continue;
    if(p.route&&!ocean.has(p.region))ocean.set(p.region,fleet(p.region));
    const scope=p.both?'both':p.z==='jp'?'domestic':'foreign';
    const ships=[];
    for(const v of p.route?ocean.get(p.region):local){
      if((p.main&&!uraga.has(v.id))||fits(p,v.id))continue;
      const entry=shipFor(v,p.route?p.region:null);
      if(scope!=='domestic'&&entry.group!=='civil'&&!(entry.group==='patrol'&&v.model==='servicePatrol'))throw Error('Overseas course has a restricted option');
      const prev=seen.get(entry.id);
      if(prev&&prev.name!==entry.name)throw Error('Ambiguous public vessel '+entry.id);
      if(!prev)seen.set(entry.id,entry);
      ships.push(entry.id);
    }
    if(!ships.length)continue;
    const main=!!p.main||regions[p.id]?.pack==='bay';
    areas.push({id:p.uid,name:p.name,scope,main,ships,detail:areaDetail(p)});
  }
  const ships=[...seen.values()].sort((a,b)=>rank[a.group]-rank[b.group]);
  const order=new Map(ships.map((s,i)=>[s.id,i]));
  for(const p of areas)p.ships.sort((a,b)=>order.get(a)-order.get(b));
  areas.sort((a,b)=>Number(b.main)-Number(a.main));
  return {areas,ships};
}
