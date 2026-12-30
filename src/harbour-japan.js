import points from '../data/harbour-index.json' with {type:'json'};

const checked=(text,...refs)=>[text,'確認済み',refs];
const partial=(text,...refs)=>[text,'一部確認',refs];
const act=['e-Gov｜港則法 第16条','https://laws.e-gov.go.jp/law/323AC0000000174'];
const maizuru=['京都舞鶴港｜港湾施設','https://www.port.maizuru.kyoto.jp/port/facilities'];
const wharves=['京都府｜ふ頭・岸壁等一覧表','https://www.pref.kyoto.jp/kowan/documents/02siryou-itiran.pdf#page=1'];

// One point per harbour or district from the map index. No area geometry
// needs to load to look up a port, even when two entries share an area.
function port(id,sources,fields){
  const [,name,lon,lat]=points.find(p=>p[0]===id);
  const speed=partial('港内・港界付近では他船を危険にさらさない速力。数値上限は未確認',sources.length+1);
  return {id,name,lon,lat,point:'収録地図の代表点（概略）',sources:[...sources,act],fields:{...fields,speed}};
}

export const JAPAN_HARBOURS=[
  {id:'uragaPort',name:'浦賀港',en:'Uraga Harbour',lon:139.71999,lat:35.24197,point:'横須賀港浦賀地区・渡船場沖の代表点（概略）',
    sources:[['横須賀市｜浦賀レンガドック','https://www.city.yokosuka.kanagawa.jp/0810/uraga-dock.html'],['浦賀の渡し｜運航案内','https://ponponsen.jp/']],
    fields:{berth:partial('旧造船所のレンガドックを海上から見学。入渠はできません。',1),
      passenger:checked('東西の両岸を結ぶ渡し船',2),size:partial('ゲーム内の見学コースは小型船用。実際の制限と水深は未確認。',1)}},
  port('tatsumi',[
    ['東京都港湾局｜東京港の主な港湾施設','https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_1#page=17'],
    ['貨物輸送のご案内｜辰巳貨物営業所','https://www.tokaikisen.co.jp/cargo/'],
    ['辰巳営業所｜案内図','https://www.tokaikisen.co.jp/cargo/pdf/tatsumi_map.pdf']
  ],{
    berth:partial('内貿雑貨用のNA～NM（13船席）。上屋前の接岸位置は模擬です。伊豆諸島向け貨物船が使う船席は未確認です。',1,2,3),
    length:checked('計1,040 m',1),depth:checked('前面 5.0 m',1),
    size:checked('1,000載貨重量トン級',1),
    cargo:checked('大島・利島・新島・式根島・神津島向けに車両、建材、家電、家具などを受け付け',2)
  }),
  port('nagoya',[
    ['名古屋港管理組合｜金城ふ頭の岸壁','https://www.port-of-nagoya.jp/english/aboutport/facilities/1001388.html'],
    ['名古屋港管理組合｜客船案内','https://www.port-of-nagoya.jp/kanko/senpaku/cruiseguide/1004445.html'],
    ['海上保安庁｜名古屋港海上交通センター','https://www6.kaiho.mlit.go.jp/nagoyako/info/tebiki/tebiki202507jpn.pdf'],
    ['第四管区海上保安本部｜伊勢湾の水先','https://www.kaiho.mlit.go.jp/04kanku/safety/item/pdf/2syo_000.pdf#page=6']
  ],{
    berth:checked('金城ふ頭 80・81号岸壁',1),
    length:checked('2バース計400 m',1),depth:checked('10〜10.5 m',1),
    size:checked('15,000載貨重量トン級 × 2',1),
    cargo:checked('完成自動車',1),passenger:partial('金城ふ頭80・81号に客船の着岸案内あり',2),
    vts:partial('名古屋港海上交通センター。管制・通報は航路や船型による',3),
    pilot:partial('伊勢湾の指定水域では原則1万総トン以上。免除等あり',4)
  }),
  port('aomori',[
    ['青森県｜令和6年 青森港港湾統計年報','https://www.pref.aomori.lg.jp/soshiki/kendo/ao-kokan/files/R6-port_statistics-pr.pdf#page=79'],
    ['青森港湾事務所｜フェリーふ頭','https://www.pa.thr.mlit.go.jp/aomori/090/030/060/20200101025000.html']
  ],{
    berth:checked('沖館・フェリー埠頭 第4バース',1),
    length:checked('185 m',1),
    depth:checked('7.5 m',1),
    size:checked('対象は7,000総トン級・1隻',1),
    cargo:checked('農水産品や宅配貨物',2),
    passenger:checked('函館行きフェリー',2)
  }),
  port('hakodate',[
    ['函館市｜港湾脱炭素化推進計画資料・施設別貨物','https://www.city.hakodate.hokkaido.jp/docs/2020102800153/file_contents/hakodatekoudatutanntokeikaku.pdf#page=17'],
    ['函館開発建設部｜港町ふ頭','https://www.hkd.mlit.go.jp/hk/tikkou/m8lgt80000000e7d.html'],
    ['函館市｜フェリー航路','https://www.city.hakodate.hokkaido.jp/docs/2014021200286/']
  ],{
    berth:checked('港町ふ頭 A・B岸壁（フェリー桟橋とは別）',1),
    length:checked('A は280 m、B は240 m',1),
    depth:checked('A は14 m、B は12 m',1),
    size:partial('港町ふ頭に全長290 mの客船が着岸（2014年）',2),
    cargo:checked('A は金属くず・鋼材、B は内貿コンテナなど',1),
    passenger:checked('港町に客船の寄港例。港町地区の別ふ頭から青森へフェリー',2,3)
  }),
  port('niigata',[
    ['新潟県｜新潟西港の施設一覧','https://www.pref.niigata.lg.jp/sec/niigata_kouwan/1356847017999.html'],
    ['新潟市｜新潟港の概要','https://www.city.niigata.lg.jp/kurashi/doro/port/port.html']
  ],{
    berth:checked('万代島・信濃川右岸 第1・第2バース',1),
    length:checked('各193 m',1),
    depth:checked('いずれも7.5 m',1),
    size:checked('係船能力は各6,000 DWT・1隻',1),
    cargo:partial('カーフェリーで自動車を輸送。品目別の内訳は未確認',2),
    passenger:checked('西港から佐渡・北海道へカーフェリー',2)
  }),
  port('maizuru',[
    maizuru,wharves,
    ['京都舞鶴港｜クルーズ客船の乗り場','https://www.port.maizuru.kyoto.jp/cruise/caraccess']
  ],{
    berth:checked('舞鶴国際ふ頭 1号岸壁',1,2),
    length:checked('350 m',1,2),
    depth:checked('14 m',1,2),
    size:checked('係船能力は55,000重量トン・1隻',2),
    cargo:checked('コンテナ貨物・珪砂',1),
    passenger:partial('西港にクルーズ客船の乗り場。小樽航路は東港',3)
  }),
  port('maizuruEast',[
    maizuru,wharves,
    ['京都府｜前島ふ頭','https://www.pref.kyoto.jp/kowanji/documents/maezima.pdf#page=2'],
    ['京都府｜前島ふ頭の増深','https://www.pref.kyoto.jp/trade/documents/150226siryou.pdf#page=8'],
    ['舞鶴市｜定期航路','https://www.city.maizuru.kyoto.jp/shigoto/0000009157.html']
  ],{
    berth:checked('前島ふ頭 2号岸壁',1,2),
    length:checked('250 m',1,2),
    depth:partial('港の施設案内は9 m。府の一覧は8 mで、別資料に増深の記載あり',1,2,4),
    size:partial('府の資料に全長224.8 mのフェリーの例',3),
    cargo:partial('北海道航路のフェリー貨物。品目別の内訳は未確認',5),
    passenger:checked('前島ふ頭から小樽へフェリー',3,5)
  }),
  port('sendai',[
    ['東北地方整備局｜高砂コンテナターミナル','https://www.pa.thr.mlit.go.jp/shiogama/120/R8/20261120/tohoku_CNP_kouhushiki.pdf#page=2'],
    ['塩釜港湾・空港整備事務所｜仙台港区','https://www.pa.thr.mlit.go.jp/shiogama/020/030/index.html'],
    ['宮城県｜フェリー埠頭の現況','https://www.pref.miyagi.jp/documents/16133/227277.pdf#page=68']
  ],{
    berth:checked('仙台港区 高砂コンテナターミナル',1),
    length:checked('岸壁の総延長830 m',1),
    depth:checked('12 m・14 mの区間あり',1),
    cargo:checked('高砂はコンテナ、中野は完成自動車・RORO貨物など',1,2),
    passenger:checked('中野のフェリー埠頭から苫小牧・名古屋へ',2,3)
  }),
  port('oarai',[
    ['茨城県｜大洗港区の公共港湾施設','https://www.pref.ibaraki.jp/doboku/kowan/documents/17-18_portsofibaraki2026.pdf#page=1'],
    ['茨城県｜大洗港フェリー案内','https://www.pref.ibaraki.jp/doboku/ibako/okoku/009ferryinfo.html']
  ],{
    berth:checked('茨城港大洗港区 第3埠頭 中央G（東）・H（西）',1),
    length:checked('G は300 m、H は270 m',1),
    depth:checked('いずれも8 m',1),
    size:checked('係船能力は各5,000 DWT・1隻',1),
    cargo:checked('乗用車・トラックによる貨物輸送',2),
    passenger:checked('苫小牧行きカーフェリー',2)
  })
];
