import {sadoSites,sadoFits,sadoSite,sadoNote} from './sado-ports.js';
import {izuSites,izuFits,izuPort} from './izu-ports.js';
import {bayTrialLine} from './bay-trial-line.js';
import {shodoStarts,shodoStart,shodoFits,shodoNote} from './shodo.js';
import {nagoyaStarts,nagoyaStart,nagoyaGuide,nagoyaFit} from './nagoya-berths.js';
import {approaches,isCall,callStarts} from './amami-calls.js';
// Departure planner. Marks are representatives, never injected positions.
import {iseTrack,isIseFerry,iseStarts} from './ise-ferry.js';
import {isSakura,sakuraTrack,fitsSakura} from './sakura-route.js';
import {isTane,taneStarts,taneApproach,taneTrack,taneShip,tanePort,fitsTane} from './tane-route.js';
import {globeAreas} from './globe-areas.js';
import {northPlaces} from './north-places.js';
import {shukutsu,hokkaidoLabels} from './hokkaido-ports.js';
import {harbours,harbourFacts} from './harbour-directory.js';
import {waterDimensions,fitReasons} from './harbour-dimensions.js';
import {regions} from './world.js';
import {hiddenShip,excluded,navalHull} from './passage-rules.js';
import {fitsTatsumi} from './tatsumi.js';
import {inletFits,inletWaypoints} from './uraga-inlet.js';
import {routes,ports,notes} from './north-routes.js';
import {apronLimits,apronIssue} from './atlantic-plans.js';
import {gulfDimensions} from './gulf-dimensions.js';
import {initial,chart,limits,fleet,groupFor,offset} from './north-voyage.js';
import {restricted} from './globe-geo.js';
import lines from '../data/atlas-lines.json' with {type:'json'};
import jpEn from '../data/atlas-names.json' with {type:'json'};
import photos from '../data/atlas-photos.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

export const zones={jp:'日本',ea:'東アジア',sea:'東南アジア',oc:'オセアニア',india:'南アジア',me:'中東',
  eu:'ヨーロッパ',no:'北欧',na:'北アメリカ',sa:'南アメリカ',af:'アフリカ',arctic:'北極',south:'南極'};
export const kinds={port:'港',route:'航路',area:'海域',strait:'海峡',river:'河川',view:'鑑賞モード'};
const groupNames={ne:'Northeast Passage',nw:'Northwest Passage',is:'Iceland',fk:'Falkland Islands',cu:'Cuba Caribbean',
  no:'Nordic Norway Baltic',me:'Oman Middle East',ak:'Alaska',uk:'United Kingdom',cn:'China',sa:'South America',jp:'Japan',af:'Africa',gulf:'Gulf of Mexico'};
const aliases={...jpEn,'ベルゲン':'Bergen','コペンハーゲン':'Copenhagen','ロンドン':'London','トロムソ':'Tromso','ヘルシンキ':'Helsinki',
  'ムルマンスク':'Murmansk','プロヴィデニヤ':'Provideniya','ウシュアイア':'Ushuaia','ポート・スタンリー':'Port Stanley',
  'レイキャビク':'Reykjavik','ストックホルム':'Stockholm','タリン':'Tallinn','ルレオ':'Lulea','オウル':'Oulu','モンテビデオ':'Montevideo',
  'ケープタウン':'Cape Town','サントス':'Santos','ハバナ':'Havana','浦賀':'Uraga','東京':'Tokyo','佐世保':'Sasebo','別府':'Beppu','大分':'Oita',
  '志布志':'Shibushi','上海':'Shanghai','香港':'Hong Kong','アラスカ':'Alaska','北西航路':'Northwest Passage','北東航路':'Northeast Passage'};
Object.assign(aliases,{'北海道':'Hokkaido','石狩湾':'Ishikari Bay','小樽':'Otaru','第３号ふ頭':'Pier 3','小樽運河沖':'Otaru Canal',
  '浦河':'Urakawa','釧路':'Kushiro','幣舞橋沖':'Nusamai Bridge','網走':'Abashiri','羅臼':'Rausu','知床':'Shiretoko','三崎':'Misaki',
  '城ヶ島':'Jogashima','三浦半島':'Miura Peninsula','油壺':'Aburatsubo','諸磯':'Moroiso','剱埼':'Tsurugisaki','剱崎':'Tsurugisaki',
  '横浜':'Yokohama','大さん橋':'Osanbashi','神戸':'Kobe','玄界灘':'Genkai Sea','博多':'Hakata','西港':'West Port','東港':'East Port',
  '東京湾':'Tokyo Bay','伊勢湾':'Ise Bay','大阪湾':'Osaka Bay','瀬戸内海':'Seto Inland Sea','オホーツク':'Okhotsk','太平洋':'Pacific'});
// Search tags for the Japanese coastal directory, including either bank of a strait.
// No nearest-prefecture guessing across a channel or straight line between ports.
const prefectures=[
 ['青森県 Aomori',/青森|八戸|津軽海峡/],['秋田県 Akita',/秋田/],['福井県 Fukui',/敦賀/],
 ['北海道 Hokkaido',/石狩湾|小樽|室蘭|苫小牧|浦河|釧路|幣舞橋|網走|知床|羅臼|函館|津軽海峡/],
 ['青森県 Aomori',/青森|津軽海峡/],['宮城県 Miyagi',/仙台|塩釜/],['茨城県 Ibaraki',/大洗/],
 ['千葉県 Chiba 東京湾 Tokyo Bay',/千葉|木更津|船橋沖|富津|君津|浦賀水道/],
 ['東京都 Tokyo',/東京港|辰巳|芝浦|伊豆諸島|小笠原|二見港|硫黄島|南鳥島/],['東京湾 Tokyo Bay',/東京港|辰巳|芝浦|川崎|横浜|横須賀|久里浜/],
 ['神奈川県 Kanagawa',/浦賀|横浜|川崎|横須賀|久里浜|三崎|三浦半島|城ヶ島|剱[埼崎]|油壺|諸磯|昭和基地/],
 ['新潟県 Niigata',/新潟|佐渡|小木港|両津/],['愛知県 Aichi 伊勢湾 Ise Bay',/名古屋|伊良湖|伊勢湾/],['三重県 Mie',/伊良湖|伊勢湾/],
 ['京都府 Kyoto',/舞鶴/],['大阪府 Osaka',/大阪|天保山|安治川|夢洲|咲洲/],['和歌山県 Wakayama',/紀伊水道/],
 ['兵庫県 Hyogo',/神戸|姫路|明石|鳴門|播磨|淡路島/],['鳥取県 Tottori',/鳥取|境港|境水道|米子|美保湾|中海/],
 ['島根県 Shimane',/七類|西ノ島|西郷|菱浦|来居|中海|隠岐|宍道湖|境水道/],
 ['岡山県 Okayama',/岡山|備讃瀬戸|水島|宇野/],['広島県 Hiroshima',/広島|呉|江田島|切串|小用|音戸/],
 ['山口県 Yamaguchi',/関門/],['徳島県 Tokushima',/紀伊水道|鳴門/],['香川県 Kagawa',/高松|備讃瀬戸/],['愛媛県 Ehime',/来島/],
 ['福岡県 Fukuoka',/博多|関門|壱岐・対馬|玄界灘/],
 ['長崎県 Nagasaki',/佐世保|壱岐|郷ノ浦|芦辺|厳原|比田勝|浅茅湾|対馬|立神|前畑|崎戸|崎辺|針尾|浦頭|倉島|新みなと|相浦|九十九島|大村湾/],
 ['大分県 Oita',/大分|別府(?!港・西ノ島)|国東|日出|杵築/],['宮崎県 Miyazaki',/日向灘/],
 ['鹿児島県 Kagoshima',/奄美|鹿児島|名瀬|亀徳|和泊|与論|志布志|若浜|種子島|屋久島|西之表/],['沖縄県 Okinawa',/沖縄|本部港|那覇|宮古島/],
 ['瀬戸内海 Seto Inland Sea',/明石|播磨|備讃|来島|呉|広島|江田島|宇品|水島|宇野|岡山|高松|音戸|切串|小用|姫路/]
];
export function sizeBand(length){return length<50?'s':length<100?'m':length<200?'l':'xl';}
const names=['ハバナ','マリエル','マタンサス','ヌエビタス','アンティージャ','シエンフエゴス','サンティアゴ・デ・クーバ','バタバノ',
  'キーウェスト','マイアミ','ポート・エバーグレーズ','タンパ','ニューオーリンズ','サンフアン'];
const rad=Math.PI/180;
const distance=points=>points.slice(1).reduce((d,[x,y],i)=>{
  const [u,v]=points[i],h=Math.sin((y-v)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((x-u)*rad/2)**2;
  return d+6880.13*Math.asin(Math.min(1,Math.sqrt(h)));
},0);
export const fold=s=>String(s??'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s·・/ー→↔-]+/g,'');
function zone(item){
  const {id,region,lat,lon}=item;
  if(id==='syowa')return 'south';
  if(item.kind==='view')return 'world';
  const z=({ne:'arctic',nw:'arctic',is:'no',no:'no',me:'me',af:'af',ak:'na',uk:'eu',jp:'jp',cn:'ea',fk:'sa',sa:'sa',cu:'na',gulf:'na'})[region];
  if(z)return z;
  if(!regions[id]||regions[id].domestic)return 'jp';
  if(lon< -32)return lat< -1?'sa':'na';
  if(lon<45)return lat>=35?'eu':lon<36||lat<15?'af':'me';
  if(lon<65)return 'me';
  if(lon<99)return 'india';
  if(lat< -11||lon>146)return 'oc';
  return lat>22?'ea':'sea';
}
const aliasesIn=s=>Object.entries(aliases).filter(([jp])=>s.includes(jp)).sort((a,b)=>s.indexOf(a[0])-s.indexOf(b[0])).map(([,en])=>en).join(' ');
const kindOf=(s,fallback='route')=>/川|河口|河川|アマゾン/.test(s)?'river':/海峡|水道|瀬戸/.test(s)?'strait':fallback;
export function atlasCatalogue(){
  const all=[];
  function add(p){
    if(!Number.isFinite(p.lon+p.lat)||restricted(p.lon,p.lat))return;
    const z=zone(p),both=p.id==='syowa'||p.route?.crossBorder===true||
      (p.route&&p.route.points.some(v=>/東京港|横浜港|神戸港|横須賀|博多港|長崎港/.test(v[2]))&&z!=='jp');
    const s=[p.name,p.en,p.full,p.id,p.portId,p.portId==='naha'?'唐口 トウクチ とうくち Tokuchi 那覇水路 防波堤外側 倭口 ヤマトクチ やまとくち Yamatokuchi 那覇新港 新港ふ頭':null,p.route?.name,p.note,groupNames[p.region],zones[z],kinds[p.kind]].filter(Boolean).join(' ');
    const line=p.line??lines[p.id]??[];
    const place=String(p.name),pref=z==='jp'||both?prefectures.filter(([,pattern])=>pattern.test(place)).map(([k])=>k).join(' '):'';
    const hasStandard=line.length>1&&!p.route?.localOnly&&!(p.port&&p.near>0.5);
    // A port at the end of a leg can be approached, but starting the dock
    // exercise there would silently use the previous port. Only offer its own berth.
    const origin=p.route&&ports.find(q=>p.route.gulf?q.gulf&&p.route.key===q.key:
      q.coastal&&q.region===p.region&&q.kind!=='barge'&&q.name===p.track.stages[p.defaults.start]?.name);
    const dockPort=origin&&(!p.terminal||origin===p.terminal)?origin:null;
    all.push({...p,z,both:!!both,hasStandard,dockPort,dockable:!!dockPort,line,nm:distance(line),search:fold(s+' '+aliasesIn(s)+' '+pref)});
  }
  for(const p of globeAreas){
    const home=p.id==='north',id=home?'cargo':p.id,port=p.kind==='port';
    if(isCall(id,p.part)){
      const i=p.part-227;
      add({...p,uid:'local.'+p.portId,port,line:approaches[i],
        full:callStarts[p.part].join(' ')+' 鹿児島 奄美 補完港 荒天 フェリー '+(i?'与論港 茶花港 ちゃばな 供利':'沖永良部島 いのべ 伊延港 和泊港')});
      continue;
    }
    if(isTane(id,p.part)){
      add({...p,uid:'local.'+p.portId,port,full:taneStarts[p.part].join(' '),line:taneTrack(p.part)});
      continue;
    }
    const place=harbours.find(h=>h.id===p.portId);
    const zoneInfo=regions[id];
    const crossing=isSakura(id,p.part),ise=isIseFerry(id,p.part);
    const line=ise?iseTrack(p.part):crossing?sakuraTrack(p.part):home?bayTrialLine('auto'):p.portId==='uragaPort'?inletWaypoints():lines[id];
    add({...p,id,uid:'local.'+(p.portId||id),full:ise?iseStarts[p.part].join(" ")+" 伊勢湾フェリー 伊良湖水道 横断 鳥羽港 伊良湖港 Isewan Ferry":crossing?zoneInfo.starts[p.part].join(" "):zoneInfo?.route?.join(' '),place,line,
      kind:port?'port':kindOf(p.name,zoneInfo?.route||p.name.includes('→')?'route':'area'),
      name:home?'浦賀水道':p.name,main:home,port});
  }
  for(const s of sadoSites){
    const [lon,lat]=s.line.at(-1);
    add({uid:'local.sado-'+s.part,id:'sadoRun',part:s.part,portId:'sado-'+s.key,kind:'route',port:false,lon,lat,
      name:s.name,en:s.en,full:'新潟県 佐渡島 佐渡 さど Sado '+s.name+' '+s.en,line:s.line,sado:s});
  }
  for(const s of izuSites){
    const [lon,lat]=s.line.at(-1);
    add({uid:'local.izu-'+s.key,id:'izuRun',part:s.part,portId:'izu-'+s.key,kind:'port',port:true,lon,lat,
      name:s.name,en:s.en,full:'東京都 伊豆諸島 伊豆 いず Izu Islands '+(s.key==='aoga'?'小型船':'貨客船 118m 竹芝航路'),line:s.line,izu:s});
  }
  for(const s of shodoStarts.filter(x=>!x.near&&!x.quay)){
    const [lon,lat]=s.tide?s.points[0]:s.points.at(-1);
    if(s.atata){
      const name=(s.stop?'広島 · ':'')+s.ja;
      add({id:s.mode,uid:'local.atata-'+s.part,portId:'atata-'+s.part,kind:s.stop?'port':'route',port:!!s.stop,lon:s.stop?s.points[0][0]:lon,lat:s.stop?s.points[0][1]:lat,part:s.part,name,en:s.en,
        full:'広島 大竹 小方港 阿多田島 あたたじま おがた フェリー ハマチ 晴海 Atata Ogata',line:s.stop?[]:s.points});
      continue;
    }
    add({id:'bisan',uid:'local.shodo-'+s.part,portId:'shodo-'+s.part,kind:s.tide?'port':'route',port:!!s.tide,lon,lat,part:s.part,
      name:'小豆島 · '+s.ja,en:'Shodoshima · '+s.en,full:'香川県 小豆島 瀬戸内海 しょうどしま Shodoshima '+({tonosho:'とのしょう 迷路のまち',fukuda:'ふくだ 姫路',sakate:'さかて 醤の郷 映画村',ikeda:'いけだ オリーブ公園 寒霞渓',sand:'余島 土庄 砂州'}[s.port]),line:s.tide?[]:s.points});
  }
  for(const s of nagoyaStarts){
    const [lon,lat]=s.face?s.face[0]:s.points[0],a=s.key??'lane'+s.part;
    add({id:'irago',uid:'local.nagoya-'+a,portId:'nagoya-'+a,kind:'port',port:true,lon,lat,part:s.part,
      name:s.ja,en:s.en,full:'名古屋 愛知 名港 伊勢湾 '+(s.key?.startsWith('TS')?'TCB':s.key?.startsWith('R')?'NCB':''),line:s.points??[]});
  }
  for(const part of Object.keys(taneStarts).map(Number)){
    if(taneApproach(part)===part)continue;
    const [name,en]=taneStarts[part],line=taneTrack(part);
    const [lon,lat]=line[Math.floor(line.length*.7)];
    add({id:'ryukyu',part,uid:'course.tane.'+part,kind:'route',name,en,lon,lat,line,
      full:ships[taneShip(part)].name+' '+(part<222?'高速船 ジェットフォイル hydrofoil jetfoil':'貨物 ferry freight')});
  }
  for(const [id,lon,lat,name,en] of [
    ['yoshikura',139.65565,35.29592,'吉倉','Yoshikura'],['taura',139.64044,35.29839,'田浦','Taura']]){
    add({uid:'local.'+id,id,lon,lat,name:'横須賀・'+name+'　目差し係留',en:'Yokosuka · '+en+' · Rafting',
      kind:'port',port:true,alongside:true,part:0,note:'練習用。追加の係留船は架空の配置。AIS取得時の在船は未確認。'});
  }
  // Retain the normal route when an area's only atlas point is a calling port.
  for(const [id,line] of Object.entries(lines)){
    if(all.some(p=>p.id===id&&!p.port))continue;
    const meta=regions[id],ref=all.find(p=>p.id===id);
    if(!meta||meta.port||!ref)continue;
    const [lon,lat]=line[Math.floor(line.length/2)];
    add({id,uid:'course.'+id,kind:kindOf(meta.label[0]),name:meta.pack==='bay'?meta.route[0]:meta.label[0],en:meta.pack==='bay'?meta.route[1]:meta.label[1],lon,lat,part:0,full:meta.route?.join(' ')});
  }
  const legs=routes.map(route=>{
    const track=chart(route),region=groupFor(route),defaults=initial(track),line=route.points.map(v=>v.slice(0,2));
    const entry={id:route.id,uid:'sea.'+route.id,name:route.name,en:northPlaces[route.name]||route.en||aliasesIn(route.name)||groupNames[region],region,
      route,track,defaults,line,kind:kindOf(route.name),note:route.note,lon:line[0][0],lat:line[0][1]};
    add(entry);return entry;
  });
  for(const [j,port] of ports.entries()){
    const region=groupFor(port);
    let best,stage=0,metres=Infinity;
    for(const a of legs){
      if(a.region!==region||port.gulf&&a.route.key!==port.key)continue;
      for(const [i,p] of a.track.stages.entries()){
        const d=offset(port,p).d;
        if(d<metres||d===metres&&best&&stage===best.track.stages.length-1&&i<a.track.stages.length-1){metres=d;best=a;stage=i;}
      }
    }
    if(!best)continue;
    const last=best.track.stages.length-1;
    const start=stage===last?last-1:stage;
    const full=best.track.stages[start].name+' → '+best.track.stages[start+1].name;
    const line=best.line.slice(best.track.points.indexOf(best.track.stages[start]),best.track.points.indexOf(best.track.stages[start+1])+1||undefined);
    add({...best,...port,terminal:port,id:best.id,uid:'pier.'+region+'.'+(port.key??j),region,kind:'port',port:true,line,
      routeTitle:best.en,en:northPlaces[port.name]||port.en||aliases[port.name]||aliasesIn(port.name)||best.en,full,near:metres/1852,
      defaults:{...best.defaults,start,end:start+1}});
  }
  add({uid:'world',id:'world',kind:'view',lon:145,lat:37,name:'世界マップ鑑賞',en:'World globe viewer',region:'na'});
  return all;
}
// Use the configured middle stage even for port pins whose default leg
// covers only the local approach. Never change the catalogue defaults.
export function atlasLeg(item,mode){
  const {stages,points}=item.track;
  const end=mode==='mid'?stages.length-1:item.defaults.end;
  const start=mode==='mid'?Math.floor(end/2):mode==='dock'&&item.route.gulf?0:item.defaults.start;
  const from=stages[start],to=stages[end];
  return {start,end,from:from.name,to:to.name,nm:(to.at-from.at)/1852,point:points.indexOf(from)};
}
export function fits(item,key,mode='auto'){
  if(!key||item.kind==='view')return '';
  if(ships[key]?.cutter||key.startsWith('cutter'))return '浦賀水道航路外の専用練習から選択';
  if((item.both||item.z&&item.z!=='jp')&&navalHull(ships[key]))return '軍艦は国内海域のみ選択できます';
  if(item.route){
    if(ships[key]?.patrol&&['ne','nw'].includes(item.region))return '北極海航路の対象船外';
    const ship=fleet(item.region).find(s=>s.id===key);
    if(!ship)return '航路の対象船外';
    const port=item.terminal||(mode==='dock'?item.dockPort:null);
    // A patrol starts on the route, not on a dedicated oil or LNG berth.
    const apron=ship.patrol&&mode!=='dock'&&apronLimits(port);
    const offshore=(apron?.oil||apron?.gas)&&!(ship.draft>=port?.berth?.depth);
    return (!offshore&&apronIssue(port,ship))||limits({...item.defaults,ship},item.track).error||'';
  }
  const ship=ships[key];
  if(!ship)return 'この航路の対象船外';
  if(item.main)return '';
  if(!sadoFits(sadoSite(item.id,item.part),ship))return '佐渡・模擬岸壁の対象船外';
  if(!izuFits(izuPort(item.id,item.part),ship))return '伊豆諸島・模擬岸壁の対象船外';
  const shodo=shodoStart(item.id,item.part);
  if(!shodoFits(shodo,key))return shodo.atata?'この便の対象船外':shodo.tide?'小型艇から鑑賞':'小豆島の練習船型を選択';
  if(!nagoyaFit(nagoyaStart(item.id,item.part),ship))return '模擬岸壁に対し全長・喫水超過';
  if(isIseFerry(item.id,item.part))return ship.patrol||key==='ferry73'?'':'73m級カーフェリー専用';
  if(isTane(item.id,item.part))return fitsTane(ship,item.part)?'':ships[taneShip(item.part)].name+'専用';
  if(isSakura(item.id,item.part)&&!fitsSakura(ship))return '桜島の模擬経路は全長175 m以下';
  if(item.portId==='uragaPort'&&!inletFits(ship))return '浦賀港は全長30 m・喫水2.5 m以下（模擬）';
  if(item.alongside)return ship.patrol||(['ropax','coastal499','escort','escort150'].includes(key)||item.id==='yoshikura'&&['cruise230','escort161','escort133'].includes(key))?'':'この地点では選べない船型です';
  if(item.portId==='tatsumi'&&!fitsTatsumi(ship))return '辰巳の模擬着岸範囲を超過';
  if(['ashibe','izuhara'].includes(item.portId)&&key==='cargoFerry121')return '芦辺経由の121 m級は選択不可';
  if(item.portId==='chiba'&&item.part===127&&!ship.coastal499)return '499総トン型限定';
  const why=excluded(item.id,key);
  if(why||hiddenShip(item.id,key))return why||'この航路の対象船外';
  const dims=waterDimensions[item.id];
  return dims?fitReasons(ship,dims).join('、'):'';
}
const isShukutsu=p=>p.terminal?.berth?.code==='shukutsu'||p.dockPort?.berth?.code==='shukutsu';
export function detailsFor(p){
  if(p.sado)return {size:sadoNote(p.sado,false),depth:'水深未確認',law:'進入線と岸壁は練習用の推定。実航海不可。',routeNote:'港内は手動操船。',source:'SADO-PORTS'};
  if(p.izu)return {size:p.izu.key==='aoga'?'三宝港・物揚場54 m。小型船のみ':'伊豆諸島型貨客船ほか・模擬岸壁',
    depth:'進入経路の水深未確認',law:'入港許否・港内規則は未確認。実航海不可。',routeNote:'手動で横付け。進入線と係留位置は推定。',source:'IZU-PORTS'};
  if(p.portId==='naha')return {size:'倭口練習は内航499総トン型・73m級カーフェリー・小型の巡視船艇',depth:'水深未確認・浅礁あり',
    law:'進路表示は目的地別の模擬表示。実管制との接続なし。',routeNote:'唐口は那覇ふ頭へ、倭口は新港ふ頭沖へ。北側の従来コースは港内から。',source:'NAHA-ENTRY'};
  if(isShukutsu(p))return {size:shukutsu.practice,depth:shukutsu.reference,portNote:shukutsu.plan,routeNote:p.route?.note,
    law:'入出港条件・進入路水深は未確認。実航海不可。',source:'MURORAN'};
  const s=shodoStart(p.id,p.part);
  if(s?.atata)return {size:s.stop?'観察用小型艇':'73 m級代用フェリー・小型艇',depth:'水深未確認',law:'年末の誘導は模擬。実航海不可。',routeNote:shodoNote(s,false),source:'ATATA-ROUTE'};
  if(s)return {size:s.tide?'小型艇':'73 m級フェリー・小型艇'+(s.port==='tonosho'?'・高速艇':''),depth:'港内・航路水深未確認',law:'海上交通安全法の航路は別途確認。実航海不可。',routeNote:shodoNote(s,false),source:'SHODO-ROUTES'};
  if(nagoyaStart(p.id,p.part))return {size:nagoyaStart(p.id,p.part).size||'航路通航',depth:'進入路水深未確認',law:'管制は模擬',routeNote:nagoyaGuide(nagoyaStart(p.id,p.part),false),source:'NAGOYA-BERTHS'};
  if(isCall(p.id,p.part))return {size:'8,000トン級・岸壁190 m（県資料）',depth:'岸壁 −9 m、進入路は未確認',
    law:'海象による変更を想定。運航可否・通報条件は未確認',routeNote:'経路・導灯位置は推定。実航海不可。',source:'AMAMI-CALLS'};
  if(isTane(p.id,p.part))return {size:ships[taneShip(p.part)].name+'・巡視船艇（模擬）',depth:'着岸地点の水深未確認',
    law:'出入港時の規制・運航可否は未確認',routeNote:'推定経路・港内は手動操船。岸壁位置は概略。',source:'TANE-PORTS'};
  if(isIseFerry(p.id,p.part))return {size:'73m級カーフェリー・巡視船艇（模擬）',depth:'港内水深未確認',law:'航路船を避航。横断時は対水12 kt制限の対象外。',routeNote:'経路は推定・大型船は模擬交通',source:'ISE-FERRY'};
  const f=p.place?harbourFacts(p.place).fields:{},dims=waterDimensions[p.id];
  const terminal=p.terminal,b=apronLimits(terminal),spec=terminal?.gulf?gulfDimensions[terminal.key]:terminal?.berth??null;
  const berth=b&&[b.gas?'LNG船のみ':b.oil?'タンカーのみ':'',b.buoy?'沖合一点係留':b.width?'模擬岸壁 '+b.width+' m':'',
    b.arm?'アーム位置を考慮した全長上限 '+b.maxLength+' m':'',spec?.beam?'資料上の船幅目安 '+spec.beam+' m':''].filter(Boolean).join('、');
  const size=isSakura(p.id,p.part)?'全長175 m以下（ゲーム上の制限）':berth||f.size?.[0]||f.loa?.[0]||(dims?.width?'航路幅 '+dims.width.toFixed(1)+' m':null);
  const depth=spec?.depth?spec.depth+' m（資料値・現況未確認）':f.depth?.[0]||(dims?.depth?dims.depth.toFixed(1)+' m（参考）':null);
  const law=f.vts?.[0]||f.pilot?.[0]||f.speed?.[0]||(p.main?'海上交通安全法・右側通航':notes[p.region]);
  const portNote=spec?.note||terminal?.note||(!p.route&&p.note);
  const routeNote=p.route?.note;
  const source=({ne:'NORTH-ICE',nw:'ARCTIC-SUPPLY',ak:'ARCTIC-SUPPLY',me:'MIDEAST',no:'NORDIC',uk:'BRITAIN',af:'AFRICA',
    cn:'ASIA-SOUTH',sa:'ASIA-SOUTH',jp:'COASTAL-PASSAGES',gulf:'GULF-BERTHS',cu:'ATLANTIC-PORTS',fk:'NORTH-ROUTES',is:'NORTH-ROUTES'})[p.region]||'HARBOURS';
  return {size,depth,law,routeNote,portNote,source:regions[p.id]?.nz?'NEW-ZEALAND':isSakura(p.id,p.part)?'SAKURA-PORTS':p.portId==='uragaPort'?'URAGA-PORT':source};
}
const pierPhotos={"ドーバー":"pier-uk-calais-0","ティルベリー":"pier-uk-thames-2","コディアック":"pier-ak-chain-1","ベルゲン":"pier-no-0","コペンハーゲン":"pier-no-sound-1","ドラレ石油ターミナル":"pier-me-doraleh-3","ソハール":"pier-me-oman-1","コロン":"pier-sa-panama-0","サンタレン":"pier-sa-amazon-2","ジェームズタウン":"pier-af-helena-1","立神沖":"pier-jp-2","佐世保・鯨瀬":"pier-jp-hario-0","倉島":"pier-jp-yard-3","別府":"pier-jp-bay-1","志布志フェリー":"pier-jp-bulk-0","鳥取港":"pier-jp-tottori-0","境港":"pier-jp-oki-0","横浜・大さん橋":"pier-jp-yokohama-back-0","小樽・第３号ふ頭":"pier-jp-hokkaido-2","浦河":"pier-jp-hidaka-1","釧路・東港":"pier-jp-hidaka-5","油壺":"pier-jp-miura-1","三崎・本港":"pier-jp-misaki-0","網走":"pier-jp-ice-1","比田勝":"pier-jp-tsushima-2","小樽・フェリー":"pier-jp-hokkaido-1","上海":"pier-cn-4","西郷":"pier-jp-oki-1"};
// Only provide dimensions for a specified reference. Free-text Japanese
// quay descriptions may contain multiple berths with different limits.
export function englishRows(p){
  if(p.sado)return [['Passage',sadoNote(p.sado,true)],['Approach','Manual · estimated track and berth. Depth unverified.']];
  if(p.izu)return [['Landing',p.izu.key==='aoga'?'54 m landing · small vessels only':'Simulated berth'],['Depth','Unverified'],['Approach','Manual · estimated track and berth. Not for navigation.']];
  if(p.portId==='naha')return [['Tokuchi','Naha Wharf · simulated traffic signal'],['Yamatokuchi','Off Shinko Wharf · 499 GT coaster or 73 m car ferry'],['North start','Already inside the port'],['Depth','Reefs · depth unverified. Simulated tracks. Not for navigation.']];
  if(isShukutsu(p))return [['Berth',hokkaidoLabels[shukutsu.practice]],['Reference',hokkaidoLabels[shukutsu.reference]],
    ['Development',hokkaidoLabels[shukutsu.plan]],['Tide','Current local level unverified'],
    ['Accuracy','Entry requirements and approach depths unverified. Not for navigation.']];
  const s=shodoStart(p.id,p.part);
  if(s)return [[s.atata?'Ogata · Atata':'Shodoshima',shodoNote(s,true)],['Depth','Unknown · Not for navigation']];
  if(nagoyaStart(p.id,p.part))return [['Exercise',nagoyaGuide(nagoyaStart(p.id,p.part),true)]];
  if(isCall(p.id,p.part))return [['Facilities','8,000 t class · 190 m quay'],['Depth','9 m at berth · channel unverified'],['Route','Simulated diversion. Estimated track and light positions.']];
  if(isTane(p.id,p.part))return [['Vessel',taneShip(p.part)==='jetfoil30'?'30 m hydrofoil':'121 m freight ferry'],
    ['Depth','Unverified at the simulated berth'],['Rules','Local restrictions and port clearances unverified.'],
    ['Accuracy','Estimated track and quays. Steer manually in port. Not for navigation.']];
  if(isIseFerry(p.id,p.part))return [['Vessel','73 m car ferry'],['Depth','Port depths unverified'],['Rules','Give way to through traffic. 12 kt STW except when crossing.'],['Accuracy','Estimated track and simulated traffic. Not for navigation.']];
  const dims=waterDimensions[p.id],t=p.terminal,b=apronLimits(t);
  const ref=t?.gulf?gulfDimensions[t.key]:t?.berth??null;
  const size=[b?.gas?'LNG carriers only':b?.oil?'Oil tankers only':'',
    b?.buoy?'Offshore single-point mooring':b?.width?'Simulated quay '+b.width+' m':'',
    b?.arm?'LOA up to '+b.maxLength+' m for arm access':'',
    ref?.beam?'Reference beam '+ref.beam+' m':'',dims?.width?'Channel width '+dims.width.toFixed(1)+' m':'',
    isSakura(p.id,p.part)?'LOA ≤175 m (simulation)':'',
    p.portId==='uragaPort'?'Small craft only · LOA ≤30 m, draft ≤2.5 m (simulation)':'',
    p.portId==='tatsumi'?'LOA ≤80 m, draft <5 m (simulation)':''].filter(Boolean).join(' · ');
  const depth=ref?.depth?ref.depth+' m at the reference berth':p.portId==='tatsumi'?'5 m at the reference quay':
    dims?.depth?dims.depth.toFixed(1)+' m (reference)':'See source for berth-specific depths. Current depths unverified.';
  const law=p.main?'Uraga Channel · keep to the right of the centre line':
    p.portId==='uragaPort'?'Watch for the local ferry. The brick dock is closed.':
    'Check local rules, pilotage and reporting requirements in the cited sources.';
  return [['Vessel and berth',size||'Ships listed for simulated conditions only'],['Depth',depth],
    ['Tide','Current local level unverified'],['Rules and reporting',law],
    ['Accuracy','Representative positions. Tracks and durations are estimates. Not for navigation.']];
}
export function photo(p){
  const home=p.terminal?.berth?.area||p.route?.points.map(a=>ports.find(q=>q.berth&&q.name===a[2])?.berth.area).find(Boolean);
  if(home)return {id:home,caption:'接近時の操船画面'};
  for(const area of ['jp-muroran','jp-tomakomai']){
    if(p.id===area||p.id===area+'-back'||p.uid?.startsWith('pier.jp.'+area+'-'))return {id:area,caption:'接近時の操船画面'};
  }
  const shodo=shodoStart(p.id,p.part);
  if(shodo?.atata)return {id:'atata-'+shodo.port,caption:'接近時の操船画面'};
  if(shodo)return {id:'shodo-'+shodo.port,caption:shodo.tide?'砂州の推定表示':shodo.returning?'操船画面':'入港練習画面'};
  const ng=nagoyaStart(p.id,p.part);
  if(ng?.face)return {id:'nagoya-'+ng.key,caption:'接近時の操船画面'};
  if(isCall(p.id,p.part))return {id:Number(p.part)===227?'inobe':'chabana',caption:'接近時の操船画面'};
  if(isTane(p.id,p.part)){
    if(taneShip(p.part)==='cargoFerry121')return {id:'nishinoomote',caption:'参考画面 · 西之表港の高速船'};
    return {id:p.portId??tanePort(p.part,true).key,caption:'接近時の操船画面'};
  }
  if(isIseFerry(p.id,p.part)||isSakura(p.id,p.part))return {id:p.portId,caption:'接近時の操船画面'};
  if(p.port&&Object.hasOwn(pierPhotos,p.name))return {id:pierPhotos[p.name],caption:'接近時の操船画面'};
  const n=names.findIndex(name=>p.name.replace(/港$/,'')===name);
  const id=p.main?'uraga':p.route?.gulf?'gulf-'+p.route.key:n>=0?'cu-'+String(n+1).padStart(2,'0'):
    p.region==='ne'||p.region==='nw'?p.region:p.portId||p.id;
  const exists=photos.includes(id);
  return {id:exists?id:'uraga',caption:!exists?'参考画面 · 浦賀水道':id==='ne'?'参考画面 · 北東航路':id==='nw'?'参考画面 · 北西航路':'操船画面'};
}
