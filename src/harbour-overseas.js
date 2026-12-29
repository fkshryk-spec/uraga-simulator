// Short examples for the 3D labels. Reuse the reviewed pilot / VTS entries
// from the port directory wherever the same port already has them.
const checked=(text,...refs)=>[text,'確認済み',refs];
const partial=(text,...refs)=>[text,'一部確認',refs];
const florida=['フロリダ州｜州法310.141','https://www.flsenate.gov/Laws/Statutes/2026/310.141'];
const tariff='https://www.miamidade.gov/resources-port/documents/tariff/port-tariff.pdf';
const ngacuba='https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view';
const darwin='https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf';
const cairns='https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d';
const point='収録地図の港代表点（概略）';

export const OVERSEAS_HARBOURS=[
  {
    id:'miami',name:'マイアミ港',lat:25.768,lon:-80.164,point,
    sources:[
      ['マイアミ・デイド郡｜PortMiami 貨物岸壁',tariff+'#page=70'],
      ['マイアミ・デイド郡｜客船ターミナル',tariff+'#page=71'],
      ['マイアミ・デイド郡｜コンテナ船寄港実績','https://www.miamidade.gov/global/release.page?Mduid_release=rel1668783773555476'],
      ['米国NOAA｜Coast Pilot 4 第10章・マイアミ','https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_C10_WEB.pdf#page=29'],
      florida
    ],
    fields:{
      berth:checked('ラマス島南東・南航路沿いのガントリー岸壁群',1),
      length:checked('合計6,120 ft（約1,865 m）',1),depth:checked('50 ft（15.24 m）',1),
      size:partial('港全体の実績に15,536 TEU級コンテナ船（2022年）',3),
      cargo:checked('コンテナなど',3),passenger:partial('客船ターミナルあり。フェリーは未確認',2),
      pilot:partial('州の水先人等が原則必要。連邦法による適用除外等あり',5),
      boarding:partial('マイアミM灯浮標の東約3 NM。船型・指示により変動',4),
      vts:partial('水先用に到着24時間前の連絡、2時間前の再確認を要請。VTSは未確認',4)
    }
  },
  {
    id:'everglades',name:'ポート・エバーグレーズ',lat:26.0937,lon:-80.118,point,
    sources:[
      ['港湾局｜客船ターミナル2','https://www.porteverglades.net/cruise/terminals/terminal-2/'],
      ['港湾局｜貨物','https://www.porteverglades.net/cargo/'],
      ['港湾局｜クルーズと高速フェリー','https://www.porteverglades.net/cruise/'],
      ['米国NOAA｜Coast Pilot 4 第10章・エバーグレーズ','https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_WEB.pdf#page=342'],
      florida,
      ['港湾局｜大型貨物船の寄港実績','https://www.porteverglades.net/articles/post/water-depth-challenges-impact-largest-cargo-ship-to-call-port-everglades/']
    ],
    fields:{
      berth:checked('客船ターミナル2',1),length:checked('488.1 m',1),depth:checked('9.5 m',1),
      size:partial('別の貨物施設に13,050 TEU級が積荷を減らして寄港（2026年）',6),
      cargo:checked('コンテナ、石油、鋼材など',2),passenger:checked('港内に客船とバハマ行き高速フェリー',3),
      pilot:partial('州の水先人等が原則必要。連邦法による適用除外等あり',5),
      boarding:partial('PE灯浮標の東2 NMが目安。個別指示あり',4),
      vts:partial('外海と往来する全長90 ft以上の商船は17番街〜ダニア・カットオフ運河で港長と調整（VHF 14）',4)
    }
  },
  {
    id:'mariel',name:'マリエル港',lat:23.0045,lon:-82.7613,point,
    sources:[
      ['JICA｜マリエル港の施設表','https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=4'],
      ['米国NGA｜Pub.147 マリエルの係留施設',ngacuba+'#page=57'],
      ['米国NGA｜Pub.147 マリエルの乗船位置',ngacuba+'#page=56']
    ],
    fields:{
      berth:checked('マリエル・コンテナターミナル',1,2),
      length:partial('JICA 702 m／NGA 合計700 m',1,2),
      depth:partial('NGAの係留施設表は17.9 m。現地の最新値は未確認',2),
      loa:partial('NGAの上下各バースの欄は211 m。現地の上限は未確認',2),
      draft:partial('JICA調査時11.5 m。現地の上限は未確認',1),
      size:partial('NGAの上下各バースの船幅欄は32.2 m',2),
      cargo:checked('コンテナ。別の岸壁で一般貨物・セメント',1),
      boarding:partial('全長200 m未満は23°03.15′N、82°45.42′W。200 m超のコンテナ船は別地点。200 mちょうどは未確認',3)
    }
  },
  {
    id:'darwin',name:'ダーウィン港',lat:-12.4618,lon:130.8355,point,
    sources:[
      ['Darwin Port｜フォートヒルふ頭',darwin+'#page=11'],
      ['Darwin Port｜寄港できる船型',darwin+'#page=13'],
      ['Darwin Port｜イーストアームふ頭',darwin+'#page=7']
    ],
    fields:{
      berth:checked('フォートヒルふ頭 東・西バース',1),
      length:checked('各150 m、合計300 m',1),depth:checked('東9.9 m・西10.7 m（2026年の公表最小水深）',1),
      loa:partial('同ふ頭のクルーズ船は350 mまで。個別協議あり',2),
      cargo:checked('イーストアームふ頭でコンテナ・自動車・鉱石・燃料など',3),
      passenger:partial('フォートヒルふ頭に客船ターミナル。フェリーは未確認',1)
    }
  },
  {
    id:'cairns',name:'ケアンズ港',lat:-16.926,lon:145.7754,point,
    sources:[
      ['クイーンズランド州MSQ｜表6 施設諸元',cairns+'#page=38'],
      ['クイーンズランド州MSQ｜4.4 船型の上限',cairns+'#page=35'],
      ['クイーンズランド州MSQ｜客船の審査',cairns+'#page=28'],
      ['クイーンズランド州MSQ｜主な輸出入品・客船','https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns'],
      ['Ports North｜客船施設','https://www.portsnorth.com.au/marine-tourism/cruise-shipping/']
    ],
    fields:{
      berth:checked('C12（砂糖・糖蜜）',1),length:checked('190 m',1),depth:checked('設計水深 10.5 m',1),
      loa:partial('港の一般基準200 m、旅客船300 m。200 m超は個別審査あり',2,3),
      size:partial('旅客船を除き港の一般基準は船幅36 mまで。特例あり',2),
      cargo:checked('輸出は粗糖・糖蜜、輸入は石油製品・肥料',4),
      passenger:partial('客船ターミナルは2・3号岸壁。フェリーは未確認',5)
    }
  }
];
