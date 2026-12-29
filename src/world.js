import {offshore} from './offshore.js';
import {cubaStarts} from './cuba-stages.js';
// Coast packs are local planes. Offsets separate the charts for spatial
// queries without applying the projection of Tokyo Bay at foreign latitudes.
// Offsets from UTC are for the preset date in December only.
import {portAreas} from './ports.js';
export const nagoyaDeparture={part:147,ja:'名古屋港・金城ふ頭沖 → 太平洋',en:'Nagoya · off Kinjo Pier to Pacific'};
export const regions={
  irago:{domestic:true,label:['伊良湖水道・伊勢湾','Irago Suido / Ise Bay'],route:['太平洋 ↔ 名古屋港（金城ふ頭沖）','Pacific ↔ Nagoya (off Kinjo Pier)'],
    starts:[['太平洋から','From the Pacific'],['伊良湖水道航路から','Irago Suido'],['名古屋港の手前から','Nagoya approach']],
    direction:['北航','Northbound'],tz:'Asia/Tokyo',utc:9,lon:136.92,lat:34.59,x:3400000,kx:91740,kz:110930,span:.36},
  bay:{domestic:true,label:['東京湾全域','Tokyo Bay'],tz:'Asia/Tokyo',utc:9},
  tsugaru:{domestic:true,label:['津軽海峡','Tsugaru Strait'],route:['青森港沖 → 函館港沖','Aomori to Hakodate'],
    direction:['北航','Northbound'],tz:'Asia/Tokyo',utc:9,lon:140.7,lat:41.4,x:3700000,kx:83600,kz:111050,span:.60},
  suez:{label:['スエズ運河','Suez Canal'],route:['ポートサイド → スエズ（大苦湖経由）','Port Said to Suez via Great Bitter Lake'],
    direction:['南航','Southbound'],tz:'Africa/Cairo',utc:2,lon:32.4,lat:30.6,x:180000,kx:95900,kz:110870},
  gibraltar:{label:['ジブラルタル海峡','Strait of Gibraltar'],route:['地中海 → 大西洋','Mediterranean to Atlantic'],
    direction:['西航','Westbound'],tz:'Europe/Gibraltar',utc:1,lon:-5.6,lat:36,x:440000,kx:90165,kz:110960},
  malacca:{label:['マラッカ海峡・シンガポール海峡','Malacca & Singapore'],route:['クラン沖 → シンガポール海峡','Port Klang approaches to Singapore Strait'],
    direction:['東航','Eastbound'],tz:'Asia/Singapore',utc:8,lon:102.7,lat:2,x:1100000,kx:111250,kz:110575,span:2.12},
  sunda:{label:['スンダ海峡','Sunda Strait'],route:['インド洋 → ジャワ海','Indian Ocean to Java Sea'],
    direction:['北東航','Northeast'],tz:'Asia/Jakarta',utc:7,lon:105.72,lat:-6.05,x:7000000,kx:110705,kz:110587,span:.735,latSpan:.69},
  cuba:{label:['フロリダ海峡・キューバ','Straits of Florida · Cuba'],tz:'America/Havana',utc:-5,
    lon:-79.5,lat:24.595,x:7696522,kx:101300,kz:110770,span:6.15,latSpan:5.55},
  cubaLoop:{label:['キューバ一周','Around Cuba'],route:['全周・区間航行','Full circle or stages'],
    direction:['時計回り','Clockwise'],starts:cubaStarts,tz:'America/Havana',utc:-5,civilOnly:true},
  dover:{label:['ドーバー海峡','Dover Strait'],route:['英仏海峡 → 北海','English Channel to North Sea'],
    direction:['北東航','Northeast'],tz:'Europe/London',utc:0,lon:1.61,lat:51,x:1490000,kx:70200,kz:111250,latSpan:.65},
  panama:{label:['パナマ運河','Panama Canal'],route:['大西洋 → 太平洋（閘門経由）','Atlantic to Pacific via locks'],
    direction:['南航','Southbound'],tz:'America/Panama',utc:-5,lon:-79.765,lat:9.14,x:730000,kx:109915,kz:110600},
  bosporus:{label:['ボスポラス海峡','Bosphorus'],route:['マルマラ海 → 海峡北口手前','Sea of Marmara to northern narrows'],
    direction:['北航','Northbound'],tz:'Europe/Istanbul',utc:3,lon:29.075,lat:41.10,x:1800000,kx:84000,kz:111055},
  dardanelles:{label:['ダーダネルス海峡','Dardanelles'],route:['エーゲ海 → マルマラ海','Aegean to Sea of Marmara'],
    direction:['北東航','Northeast'],tz:'Europe/Istanbul',utc:3,lon:26.39,lat:40.23,x:2160000,kx:85100,kz:111040},
  magellan:{label:['マゼラン海峡','Strait of Magellan'],route:['大西洋 → 太平洋','Atlantic to Pacific'],
    direction:['西航','Westbound'],tz:'America/Punta_Arenas',utc:-3,lon:-71.45,lat:-53,x:2630000,kx:67130,kz:111285,span:3.85},
  chaophraya:{label:['チャオプラヤー川','Chao Phraya'],route:['河口 → バンコク','River mouth to Bangkok'],
    direction:['遡航','Upstream'],tz:'Asia/Bangkok',utc:7,lon:100.54,lat:13.615,x:3100000,kx:108230,kz:110635},
  blacksea:{label:['黒海','Black Sea'],route:['ボスポラス北口 → コンスタンツァ','Bosphorus to Constanța'],
    direction:['北航','Northbound'],tz:'Europe/Istanbul',utc:3},
  hormuz:{label:['ホルムズ海峡','Strait of Hormuz'],route:['ペルシャ湾 → オマーン湾','Persian Gulf to Gulf of Oman'],
    direction:['東航','Eastbound'],tz:'Asia/Muscat',utc:4,lon:56.45,lat:26.10,x:3920000,kx:100060,kz:110790},
  ...portAreas,...offshore
};
// The Black Sea and the Bosphorus share a plane at the mouth.
regions.bosporus.span=1.59;regions.bosporus.latSpan=3.28;
export const worldNames=Object.keys(regions);
// The Florida ports and the strait share a single continuous projection.
// Miami's original harbour exercise keeps its own chart, rules and AIS box.
for(const key of ['x','lat','lon','kx','kz','span','latSpan'])regions.miami[key]=regions.cuba[key];
for(const [id,a,b] of [
  ['havana',['マイアミ','Miami'],['ハバナ','Havana']],
  ['mariel',['ポート・エバーグレーズ','Port Everglades'],['マリエル','Mariel']]
]){
  const route=a.map((name,i)=>name+' → '+b[i]),reverse=b.map((name,i)=>name+' → '+a[i]);
  regions[id]={label:a.map((name,i)=>name+' ↔ '+b[i]),route:['民間船','Civilian vessels'],
    direction:route,pack:'cuba',tz:'America/Havana',utc:-5,
    shortLabel:[b[0]+'航路',id==='havana'?'Miami ↔ Havana':'Everglades ↔ Mariel'],
    starts:[route,['海峡からキューバへ','Mid-passage to Cuba'],reverse]};
}
export const bayRoutes={
  bayTokyo:['浦賀水道 → 東京港','Uraga to Tokyo'],
  bayFunabashi:['浦賀水道 → 船橋沖','Uraga to Funabashi'],
  bayKisarazu:['富津・君津 → 木更津港沖','Futtsu / Kimitsu to Kisarazu'],
  bayYokosuka:['浦賀水道 → 横須賀港沖','Uraga to Yokosuka'],
  bayKurihama:['久里浜港沖','Kurihama'],
  chiba:['千葉港沖','Chiba'],yokohama:['横浜港沖','Yokohama'],kawasaki:['川崎港沖','Kawasaki']};
for(const [id,route] of Object.entries(bayRoutes))regions[id]={...regions.bay,route,direction:['港外から接近','Port approach'],pack:'bay',...(id.startsWith('bay')?{free:true,starts:[['沖合から','Offshore'],['途中から','Midway'],['港沖から出航','Outbound']]}:{})};
// The harbour sandbox keeps its original boundary. The wider strait is
// another departure in that same on-demand pack, with separate AIS bounds.
regions.singaporeStrait={...regions.singapore,pack:'singapore',label:['シンガポール海峡','Singapore Strait']};
regions.maizuruEast={...regions.maizuru,pack:'maizuru',label:['舞鶴港・東港','Maizuru East']};
export const sailingRegions=worldNames.flatMap(id=>id==='cuba'?['havana','mariel']:id==='bay'?Object.keys(bayRoutes):id==='singapore'?[id,'singaporeStrait']:id==='maizuru'?[id,'maizuruEast']:[id]);
export function planeAt(lon,lat){
  return planes.find(p=>Math.abs(lon-p.lon)<(p.span??1.1)&&Math.abs(lat-p.lat)<(p.latSpan??(p.domestic ? .72 : 1.5)));
}
export const planes=Object.values(regions).filter(p=>p.x);
