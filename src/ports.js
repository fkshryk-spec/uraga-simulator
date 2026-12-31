// Port identifiers are shared with chart file names. UTC offsets apply to
// the December preset, including summer time in south-eastern Australia.
const commercialPorts=[
  ['newyork','ニューヨーク港','New York',-74.035,40.631,-5,'America/New_York'],
  ['losangeles','ロサンゼルス港','Los Angeles',-118.265,33.71,-8,'America/Los_Angeles'],
  ['longbeach','ロングビーチ港','Long Beach',-118.195,33.73,-8,'America/Los_Angeles'],
  ['houston','ヒューストン港','Houston',-94.98,29.592,-6,'America/Chicago'],
  ['neworleans','ニューオーリンズ港','New Orleans',-90.075,29.93,-6,'America/Chicago'],
  ['seattle','シアトル港','Seattle',-122.377,47.606,-8,'America/Los_Angeles'],
  ['sanfrancisco','サンフランシスコ港','San Francisco',-122.46,37.809,-8,'America/Los_Angeles'],
  ['miami','マイアミ港','Miami',-80.12,25.76,-5,'America/New_York'],
  ['rotterdam','ロッテルダム港','Rotterdam',4.091,51.966,1,'Europe/Amsterdam'],
  ['hamburg','ハンブルク港','Hamburg',9.899,53.543,1,'Europe/Berlin'],
  ['antwerp','アントワープ港','Antwerp',4.32,51.301,1,'Europe/Brussels'],
  ['lehavre','ル・アーヴル港','Le Havre',0.104,49.469,1,'Europe/Paris'],
  ['felixstowe','フェリクストウ港','Felixstowe',1.302,51.936,0,'Europe/London'],
  ['genoa','ジェノヴァ港','Genoa',8.896,44.388,1,'Europe/Rome'],
  ['barcelona','バルセロナ港','Barcelona',2.17,41.342,1,'Europe/Madrid'],
  ['piraeus','ピレウス港','Piraeus',23.586,37.941,2,'Europe/Athens'],
  ['djibouti','ジブチ港','Djibouti',43.15,11.65,3,'Africa/Djibouti']
];
// Keep original projection IDs stable. Selection order is independent of X offsets.
const list=[
  ['kaohsiung','高雄港','Kaohsiung',120.276,22.583,8],
  ['keelung','基隆港','Keelung',121.76,25.161,8],
  ['taichung','台中港','Taichung',120.515,24.27,8],
  ['busan','釜山港','Busan',129.069,35.093,9],
  ['incheon','仁川港','Incheon',126.559,37.445,9],
  ['ulsan','蔚山港','Ulsan',129.389,35.478,9],
  ['miyako','平良港','Hirara',125.27,24.831,9],
  ['shanghai','上海港・洋山','Shanghai · Yangshan',122.067,30.609,8],
  ['ningbo','寧波港・北侖','Ningbo · Beilun',121.87,29.95,8],
  ['shenzhen','深圳港・塩田','Shenzhen · Yantian',114.284,22.561,8],
  ['guangzhou','広州港・南沙','Guangzhou · Nansha',113.702,22.645,8],
  ['qingdao','青島港・前湾','Qingdao · Qianwan',120.263,36.029,8],
  ['tianjin','天津港','Tianjin',117.778,38.984,8],
  ['manila','マニラ港','Manila',120.934,14.598,8],
  ['cebu','セブ港','Cebu',123.921,10.285,8],
  ['haiphong','ハイフォン港・ラックフェン','Haiphong · Lach Huyen',106.916,20.806,7],
  ['hcmc','ホーチミン港・カットライ','Ho Chi Minh City · Cat Lai',106.798,10.746,7],
  ['klang','クラン港','Port Klang',101.288,2.963,8],
  ['singapore','シンガポール港','Singapore',103.798,1.24,8],
  ['jakarta','ジャカルタ港','Jakarta',106.881,-6.064,7],
  ['surabaya','スラバヤ港','Surabaya',112.736,-7.185,7],
  ['makassar','マカッサル港','Makassar',119.395,-5.105,8],
  ['mumbai','ムンバイ港','Mumbai',72.884,18.929,5.5],
  ['chennai','チェンナイ港','Chennai',80.324,13.086,5.5],
  ['kolkata','コルカタ港','Kolkata',88.282,22.533,5.5],
  ['mundra','ムンドラ港','Mundra',69.697,22.726,5.5],
  ['sydney','シドニー港・ボタニー','Sydney · Port Botany',151.247,-33.987,11],
  ['melbourne','メルボルン港','Melbourne',144.92,-37.876,11],
  ['brisbane','ブリスベン港','Brisbane',153.178,-27.355,10],
  ['fremantle','フリーマントル港','Fremantle',115.707,-32.05,8],
  ['porthedland','ポートヘッドランド港','Port Hedland',118.566,-20.272,8],
  ...commercialPorts
];
// Keep the existing projected origins stable when adding new chart packs.
const northernAustralia=[
  ['darwin','ダーウィン港','Darwin',130.83,-12.45,9.5],
  ['cairns','ケアンズ港','Cairns',145.79,-16.87,10]
];
const homeHarbours=[
  ['aomori','青森港・沖館','Aomori · Okidate',140.75,40.885,9],
  ['hakodate','函館港・港町','Hakodate · Minatocho',140.66,41.755,9],
  ['niigata','新潟港・西港','Niigata West',139.06,37.973,9],
  ['maizuru','舞鶴港・西港','Maizuru West',135.348,35.516,9],
  ['sendai','仙台塩釜港・仙台区','Sendai-Shiogama · Sendai',141.065,38.247,9],
  ['oarai','大洗港','Oarai',140.620,36.277,9]
];
// Append to preserve the projection origins used by saved voyages.
import {nzPorts} from './new-zealand.js';
const southPacific=[
  ['portmoresby','ポートモレスビー港・パプアニューギニア','Port Moresby · Papua New Guinea',147.13,-9.48,10,'Pacific/Port_Moresby'],
  ['honiara','ホニアラ港・ガダルカナル島（ソロモン諸島）','Honiara · Guadalcanal, Solomon Islands',159.96,-9.39,11,'Pacific/Guadalcanal'],
  ['suva','スバ港・フィジー','Suva · Fiji',178.405,-18.15,12,'Pacific/Fiji'],
  ...nzPorts
];
export const portNames=[...commercialPorts,...list.slice(0,-commercialPorts.length),...northernAustralia,...homeHarbours,...southPacific].map(r=>r[0]);
list.push(...northernAustralia,...homeHarbours,...southPacific);
export const portAreas=Object.fromEntries(portNames.map(id=>{
  const i=list.findIndex(p=>p[0]===id);
  const [,ja,en,lon,lat,utc,zone]=list[i];
  const label=id==='miyako'?['宮古島・平良港','Miyako · Hirara']:[ja,en];
  const homePort=homeHarbours.some(row=>row[0]===id);
  const local=homePort||id==='miyako',direction=['自由航行','Free sailing'];
  // The Los Angeles and Long Beach charts share water and one continuous plane.
  const plane=['klang','singapore','longbeach','aomori','hakodate'].includes(id)?{}:{
    lon,lat,x:4100000+40000*i,kx:Math.round(111320*Math.cos(lat*Math.PI/180)),kz:110900,span:id==='losangeles'?.18:.117,latSpan:id==='losangeles'?.135:.117
  };
  if(id==='newyork')Object.assign(plane,{span:.255,latSpan:.21});
  if(id==='rotterdam')Object.assign(plane,{x:6500000,span:.94,latSpan:.14});
  if(id==='djibouti')Object.assign(plane,{x:6700000,span:.21,latSpan:.115});
  const nz=nzPorts.findIndex(row=>row[0]===id);
  // The usual next offsets overlap Rotterdam. Use the gap before Sunda.
  if(nz>=0)Object.assign(plane,{x:6760000+38000*nz,nz:true,civilOnly:true});
  const tz=zone??{3:'Europe/Istanbul',5.5:'Asia/Kolkata',7:'Asia/Bangkok',8:'Asia/Singapore',9:'Asia/Tokyo',
    9.5:'Australia/Darwin',10:'Australia/Brisbane',11:'Australia/Sydney'}[utc];
  return [id,{...plane,domestic:local,homePort,port:true,commercial:commercialPorts.some(r=>r[0]===id),label,route:direction,direction,utc,tz}];
}));

const approaches={
  auckland:[['ランギトト水道北方から','North of Rangitoto Channel'],['ランギトト水道から','Rangitoto Channel'],['ファーガソン埠頭沖から出港','Depart off Fergusson Wharf']],
  wellington:[['クック海峡側から','From Cook Strait'],['ウェリントン港口から','Wellington entrance'],['港内からクック海峡側へ','Harbour to Cook Strait']],
  lyttelton:[['ゴドリー岬沖から','Off Godley Head'],['キャンプ湾沖から','Off Camp Bay'],['カシン埠頭沖から出港','Depart off Cashin Quay']],
  tauranga:[['プレンティ湾から','From Bay of Plenty'],['港口水路から','Entrance channel'],['ステラ水道から出港','Depart via Stella Passage']],
  mumbai:[['ムンバイ港沖へ・推定','Off Mumbai · estimated'],['港への北上区間','Northbound approach'],['ムンバイ港沖から南へ','Southbound from Mumbai']],
  chennai:[['ベンガル湾からチェンナイ港へ・推定','Bay of Bengal to Chennai · estimated'],['防波堤北方から','North of breakwaters'],['チェンナイ港から北東へ','Northeast from Chennai']],
  kolkata:[['フーグリー川を遡る・推定','Up the Hooghly · estimated'],['河川港手前から','River approach'],['港沖からフーグリー川を下る','Down the Hooghly']],
  mundra:[['カッチ湾からムンドラ港へ・推定','Gulf of Kutch to Mundra · estimated'],['港口付近','Harbour approach'],['ムンドラ港からカッチ湾へ','Mundra to Gulf of Kutch']],
  portmoresby:[['パプア湾側からモツケアへ','Approach to Motukea'],['港口付近','Approach'],['モツケア沖から出港','From Motukea']],
  honiara:[['ポイントクルーズ沖へ','Approach to Point Cruz'],['港口付近','Approach'],['ホニアラ沖から出港','From Honiara']],
  suva:[['礁の切れ目からキングス埠頭沖へ','Reef passage to Kings Wharf'],['港口付近','Approach'],['スバ港から出港','From Suva']],
  aomori:[['陸奥湾から沖館へ','Mutsu Bay to Okidate'],['港口付近','Approach'],['港内から函館方面へ','Depart towards Hakodate']],
  hakodate:[['津軽海峡から港町へ','Strait to Minatocho'],['港口付近','Approach'],['港内から青森方面へ','Depart towards Aomori']],
  maizuruEast:[['舞鶴湾から東港へ','Bay to East Port'],['湾内から','Inside bay'],['東港から小樽方面へ出港','East Port · depart towards Otaru']],
  niigata:[['港外から信濃川河口へ','Offshore to Shinano River'],['河口付近','Approach'],['西港から出港','From West Port']],
  darwin:[['エメリー岬沖 → イーストアーム','Emery Point → East Arm'],['フォートヒル埠頭沖','Off Fort Hill Wharf'],['イーストアームから出港','From East Arm']],
  cairns:[['トリニティ湾 → ケアンズ港','Trinity Bay → Cairns'],['進入水路から','Entrance Channel'],['ケアンズ港から出港','From Cairns Wharves']],
  djibouti:[['タジュラ湾 → コンテナ港','Gulf of Tadjoura → Container terminal'],['ドゥラレ港口付近','Doraleh approach'],['コンテナ港から出港','From the container terminal']],
  singaporeStrait:[['西口から東航','Eastbound from the west'],['フィリップ水道付近から東航','Eastbound near Phillip Channel'],['東口から西航','Westbound from the east']],
  rotterdam:[['ユーロフールから市街地手前へ','Eurogeul to city approaches'],['マースラント防潮堰手前','Maeslant barrier approach'],['新水路から北海へ','Nieuwe Waterweg to North Sea']],
  newyork:[['アンブローズ水路 → アッパー湾','Ambrose → Upper Bay'],['ナローズ付近','The Narrows'],['アッパー湾から出港','From Upper Bay']]
};
export function portStart(id,i,en){
  const custom=approaches[id]?.[i];
  if(custom)return custom[en?1:0];
  return (en?['Offshore','Approach','In port']:['港外から','港口付近','港内から'])[i];
}
