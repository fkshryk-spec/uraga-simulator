import {bayQuays} from './bay-landmarks-data.js';

// Reference points are scenery anchors. The named berth alone defines the
// scope of the dimensions. The cards never set clearance or traffic limits.
function quayPoint(name){
  const [,,lon,lat]=bayQuays.find(q=>q[0]===name);
  return {lat,lon,point:name+'付近（収録岸線の代表点）'};
}
const pilotAct=['e-Gov｜水先法 第35条','https://laws.e-gov.go.jp/law/324AC0000000121'];
const pilotOrder=['e-Gov｜水先法施行令 第5条・別表第二','https://laws.e-gov.go.jp/law/339CO0000000354'];
const portAct=['e-Gov｜港則法 第16条','https://laws.e-gov.go.jp/law/323AC0000000174'];
const vtsGuide=['海上保安庁｜東京湾海上交通センター・入域通報','https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=22'];
const chibaBoarding=['東京湾水先区水先人会｜千葉・木更津','https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html'];
const bayPilot='東京湾区は原則1万総トン以上。対象外・免除あり';
const bayReport='東京湾VTSへ長さ50 m以上は入域通報。所定事項をAISで適正送信する船を除く';
const portSpeed='港内・港界付近では他船を危険にさらさない速力。数値上限は未確認';
const nga='https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view';
const jica='https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf';
const checked=(text,...refs)=>[text,'確認済み',refs];
const partial=(text,...refs)=>[text,'一部確認',refs];

export const EAST_HARBOURS=[
  {
    id:'kimitsu',name:'木更津港・君津地区',en:'Kisarazu · Kimitsu',...quayPoint('君津・西'),
    sources:[['千葉県｜地区ごとの概要（木更津港）','https://www.pref.chiba.lg.jp/cs-kisarazu-k/shoukai/gaiyou/chiku.html'],
      ['千葉県｜木更津港・君津地区','https://www.pref.chiba.lg.jp/kouwan/news/documents/26kisarazuall.pdf#page=6'],
      ['千葉県｜木更津港の主要施設（10ページ）','https://www.pref.chiba.lg.jp/kouwan/shingikai/chiba-cnp/documents/260331cnpkeikaku.pdf#page=10']],
    fields:{
      berth:partial('専用岸壁のうち西岸壁7〜12号は計1,495 m・水深11 m。全天候岸壁奥は未確認',1,2,3),
      cargo:checked('鉄鉱石・石炭の輸入、薄板材の輸出',1)
    }
  },
  {
    id:'futtsu',name:'木更津港・富津地区',en:'Kisarazu · Futtsu',...quayPoint('富津'),
    sources:[['千葉県｜木更津港 富津地区 公共ふ頭','https://www.pref.chiba.lg.jp/kouwan/futou/kisarazu/futtsu.html']],
    fields:{
      berth:checked('富津ふ頭 F岸壁（公共・耐震）',1),
      length:checked('130 m',1),depth:checked('所定 7.5 m',1),size:checked('5,000重量トン',1)
    }
  },
  {
    id:'kanaya',name:'浜金谷港',en:'Hamakanaya',point:'金谷港付近（収録地図の代表点）',
    sources:[['千葉県｜専用施設一覧 浜金谷港','https://www.pref.chiba.lg.jp/cs-kisarazu-k/shisetsu/senyou.html']],
    fields:{
      berth:checked('専用物揚場（2020年4月の資料。フェリー桟橋は対象外）',1),
      length:checked('60 m',1),depth:checked('4.0 m',1)
    }
  },
  {
    id:'tateyama',name:'館山港',en:'Tateyama',lon:139.8517,lat:34.9867,
    point:'千葉県資料の宮城地区の代表位置。岸壁の座標は未確認',
    sources:[['千葉県｜公共ふ頭 館山港','https://www.pref.chiba.lg.jp/kouwan/futou/tateyama.html'],
      ['千葉県｜表10.6-1 宮城地区の位置','https://www.pref.chiba.lg.jp/bousai/jishin/higaichousa/documents/36-syou10-6.pdf#page=1']],
    fields:{
      berth:checked('第1岸壁（所定水深5.5 m・耐震桟橋）',1),
      length:checked('90 m',1),depth:checked('所定 5.5 m',1),size:checked('2,000重量トン',1),
      cargo:partial('館山港全体では砂・砂利、廃土砂など',1)
    }
  },
  {
    id:'chiba',name:'千葉港',...quayPoint('千葉中央'),
    sources:[
      ['千葉県｜千葉中央ふ頭・千葉出洲ふ頭','https://www.pref.chiba.lg.jp/kouwan/futou/chiba/dezu.html'],
      ['千葉市｜旅客船運航情報','https://www.city.chiba.jp/toshi/toshi/machizukuri/umibe_minato/unkoujoho.html'],
      pilotAct,pilotOrder,chibaBoarding,vtsGuide,portAct,
      ['海上保安庁｜千葉港の管制信号','https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=11'],
      ['海上保安庁｜千葉港の事前通報','https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=17']
    ],
    fields:{
      berth:checked('千葉中央ふ頭 G岸壁',1),
      length:checked('240 m',1),depth:checked('12.0 m',1),
      size:checked('対象船舶 30,000 DWT',1),
      pilot:checked(bayPilot,3,4),
      boarding:partial('千葉1〜3区の中小型船は千葉航路第1号灯標から264°・2 NM付近。大型深喫水船は別地点',5),
      vts:partial('千葉・市原航路は信号管制。東京湾VTSへの事前通報は各140 m・125 m以上、油送船は各1,000総トン以上。省略条件・別途入域通報あり',6,8,9),
      speed:partial(portSpeed,7),
      cargo:checked('千葉中央地区でコンテナ・自動車など',1),
      passenger:partial('千葉みなと1号さん橋に港内遊覧船。フェリーは未確認',2)
    }
  },
  {
    id:'yokosuka',name:'横須賀港',...quayPoint('横須賀・新港'),
    sources:[
      ['横須賀市｜新港ふ頭','https://www.city.yokosuka.kanagawa.jp/5820/minato/guide_wharves/shin.html'],
      pilotAct,pilotOrder,
      ['東京湾水先区水先人会｜横須賀港','https://www.tokyobay-pilot.jp/guide/yosei_yokosuka.html'],
      vtsGuide,portAct
    ],
    fields:{
      berth:checked('新港ふ頭 1・2号岸壁',1),
      length:checked('2バース合計 400 m',1),depth:checked('10.0 m',1),
      size:checked('接岸能力 15,000 DWT × 2',1),
      pilot:checked('この岸壁は東京湾区。原則1万総トン以上、免除あり。新港桟橋は横須賀区で別基準',1,2,3),
      boarding:partial('横須賀港の乗船例は横須賀港東北防波堤東灯台から100°・1.5 NM',4),
      vts:partial(bayReport,5),speed:partial(portSpeed,6),
      cargo:checked('新港地区で完成自動車を輸出',1),
      passenger:partial('新港地区から北九州へフェリー。クルーズ船は未確認',1)
    }
  },
  {
    id:'kisarazu',name:'木更津港',...quayPoint('木更津・南'),
    sources:[
      ['千葉県｜木更津南部地区','https://www.pref.chiba.lg.jp/kouwan/futou/kisarazu/nanbu.html'],
      ['千葉県｜木更津港のクルーズ船寄港実績','https://www.pref.chiba.lg.jp/kouwan/press/2024/documents/21-yakuwari.pdf#page=23'],
      pilotAct,pilotOrder,chibaBoarding,vtsGuide,portAct
    ],
    fields:{
      berth:checked('木更津南部地区 木更津ふ頭 H岸壁',1),
      length:checked('260 m',1),depth:checked('12.0 m',1),
      size:checked('対象船舶 30,000 DWT',1),
      pilot:checked(bayPilot,3,4),
      boarding:partial('木更津航路第1号灯標から340°・0.9 NM付近。大型専用船等は別条件',5),
      vts:partial(bayReport,6),speed:partial(portSpeed,7),
      cargo:checked('木更津南部地区で山砂の積み出し',1),
      passenger:partial('H岸壁にクルーズ船の寄港実績。フェリーは未確認',2)
    }
  },
  {
    id:'havana',name:'ハバナ港',lat:23.137834,lon:-82.346829,point:'収録した客船ターミナル北桟橋の中点',
    sources:[
      ['米国NGA｜Pub.147 ハバナの係留施設',nga+'#page=58'],
      ['米国NGA｜Pub.147 入港・水先・速力',nga+'#page=59'],
      ['キューバ運輸省｜決議03/08（FAOLEX）','https://faolex.fao.org/docs/pdf/cub79900.pdf#page=2'],
      ['JICA｜ハバナ港の施設と船型',jica+'#page=6'],
      ['JICA｜客船ターミナルと渡船',jica+'#page=7']
    ],
    fields:{
      berth:checked('シエラ・マエストラ 第1桟橋北側',1,4,5),
      length:checked('202 m（NGA）',1),depth:checked('9.7 m（NGA）',1),
      loa:partial('NGA 264.3 m／JICA 275 m。現地の上限は未確認',1,4),
      draft:partial('NGA 9.0 m。JICAの喫水欄は6.9〜10.2 m。上限は未確認',1,4),
      size:partial('NGAの最大船幅 32.2 m、載貨重量 7,260 DWT。現地の許可条件は未確認',1),
      pilot:partial('NGAでは外国船は原則必要。キューバの決議は危険物積載時の義務と例外を明記',2,3),
      boarding:partial('入港時はモロ灯台の北1〜3 NM。気象・海象で変動（決議03/08）',3),
      vts:partial('NGAでは入港前にモロ信号所へ連絡。VTSの適用条件は未確認',2),
      speed:partial('港内は安全に操船できる最低速力、上限6 kt（NGA）。現行の港則は未確認',2),
      cargo:partial('港内の別施設で一般貨物・冷凍貨物など（JICA調査時）',4),
      passenger:partial('北桟橋で客船、湾内に渡船の記録。現在の運航は未確認',5)
    }
  }
];
