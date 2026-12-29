import {bayQuays} from './bay-landmarks-data.js';

// Port labels point at a representative stretch of the modelled shoreline.
// Berth dimensions and pilot stations belong to separate, named facilities.
function quayPoint(key){
  const [, ,lon,lat]=bayQuays.find(row=>row[0]===key);
  return {lat,lon,point:key+'付近（収録岸線の代表点）'};
}
const controls=['東京湾海上交通センター｜利用の手引き','https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18'];
const pilotLaw=['e-Gov｜水先法施行令','https://laws.e-gov.go.jp/law/339CO0000000354'];
const pilotAreas=['海上保安庁海洋情報部｜強制水先区','https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-06.pdf#page=7'];
const pilotYK=['東京湾水先区水先人会｜横浜・川崎区','https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html'];
const speed=['港内・港界付近では他船に危険のない速力。数値上限は未確認','一部確認',[2]];

// Source numbers are one-based within each port. Keep individual vessel calls
// and pilot acceptance limits distinct from port-wide LOA and draft maxima.
export const WEST_HARBOURS=[
  {
    id:'yokohama',name:'横浜港',...quayPoint('南本牧・東'),
    sources:[
      ['横浜市｜南本牧ふ頭','https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html'],
      controls,pilotLaw,pilotAreas,pilotYK,
      ['横浜市｜南本牧の寄港実績','https://www.city.yokohama.lg.jp/city-info/yokohamashi/yokohamako/kkihon/keikaku/yamashita/joi/kentouiinkai.files/gakushikikaigisiryoR051130.pdf#page=33'],
      ['横浜市｜客船ターミナル','https://www.city.yokohama.lg.jp/kanko-bunka/minato/kyakusen/terminal.html']
    ],
    fields:{
      berth:['南本牧ふ頭 MC-3・4','確認済み',[1]],
      length:['MC-3 は400 m、MC-4 は500 m（連続900 m）','確認済み',[1],'連続900 m'],
      depth:['MC-3 は18 m、MC-4 は18 m以上','確認済み',[1],'両岸壁とも18 m以上'],
      size:['MC-4 に23,656 TEUの寄港実績（2021年）','一部確認',[6]],
      pilot:['横浜側の一般船は原則1万総トン以上。危険物船・免除は別条件','一部確認',[3,4]],
      boarding:['横浜航路経由の例 35°25.2′N 139°42.8′E 付近','一部確認',[5]],
      vts:['横浜航路は信号管制。長さ160 m以上、油送船は1,000総トン以上で原則事前通報','一部確認',[2]],
      speed,
      cargo:['海上コンテナ（南本牧）','確認済み',[1]],
      passenger:['大さん橋などに客船。フェリーは未確認','一部確認',[7]]
    }
  },
  {
    id:'kawasaki',name:'川崎港',...quayPoint('川崎・東扇島'),
    sources:[
      ['川崎市｜川崎港コンテナターミナル','https://www.city.kawasaki.jp/580/page/0000022057.html'],
      controls,pilotLaw,pilotAreas,pilotYK,
      ['川崎市｜川崎港クルーズツアー','https://www.city.kawasaki.jp/kawasaki/cmsfiles/contents/0000175/175422/kawasakiport.pdf']
    ],
    fields:{
      berth:['東扇島・川崎港コンテナターミナル','確認済み',[1]],
      length:['431 m','確認済み',[1]],
      depth:['14 m','確認済み',[1]],
      size:['全長200 m級のコンテナ船2隻を同時着岸可能','一部確認',[1]],
      pilot:['東扇島の当ふ頭は一般船1万総トン未満が対象外。運河等は3,000総トン以上が対象。例外あり','一部確認',[1,3,4]],
      boarding:['川崎航路経由の例 35°28.7′N 139°48.3′E 付近','一部確認',[5]],
      vts:['川崎・鶴見航路は信号管制。1,000総トン以上は原則事前通報','一部確認',[2]],
      speed,
      cargo:['海上コンテナ（東扇島）','確認済み',[1]],
      passenger:['港内クルーズの募集例あり。定期客船・フェリーは未確認','一部確認',[6]]
    }
  },
  {
    id:'tokyo',name:'東京港',...quayPoint('大井・南'),
    sources:[
      ['東京港埠頭｜大井コンテナ埠頭','https://www.tptc.co.jp/guide/oi/about'],
      controls,pilotLaw,pilotAreas,
      ['東京湾水先区水先人会｜東京区','https://tokyobay-pilot.jp/guide/yosei_tokyo.html'],
      ['東京湾水先区水先人会｜バース別引受基準','https://www.tokyobay-pilot.jp/guide/tkberthhikiuke.html'],
      ['東京港埠頭｜竹芝客船ターミナル','https://www.tptc.co.jp/terminal/guide/takeshiba'],
      ['東京港埠頭｜東京港フェリーターミナル','https://www.tptc.co.jp/terminal/guide/ferry']
    ],
    fields:{
      berth:['大井コンテナ埠頭 O1〜O7','確認済み',[1]],
      length:['O3 は354 m、O7 は350 m、ほか各330 m（計2,354 m）','確認済み',[1],'計2,354 m'],
      depth:['15 m（7バース）','確認済み',[1,6]],
      draft:['港の上限は未確認。大井の水先常時引受喫水は13.63 m','一部確認',[6]],
      size:['大井に1万TEU級の着岸実績','一部確認',[1]],
      pilot:['東京湾区の指定水域は原則1万総トン以上。免除あり','一部確認',[3,4]],
      boarding:['東京沖灯浮標の北1海里を中心に半径1.5海里以内','確認済み',[5]],
      vts:['信号管制。東京東航路は長さ150 m以上、西は300 m以上で原則事前通報。油送船は別条件','一部確認',[2]],
      speed,
      cargo:['海上コンテナ（大井）','確認済み',[1]],
      passenger:['竹芝から伊豆・小笠原へ客船。徳島経由で新門司へフェリー','確認済み',[7,8]]
    }
  }
];
