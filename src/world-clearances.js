// Physical clearance in metres, never a tower or a scenery height.
// airLimit is the published vessel restriction and is kept independently.
// See BRIDGES-WORLD.md for data and model limitations.
const jicaTable='https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29';
const entry=(height,datum,url,airLimit)=>airLimit==null?{height,datum,url}:{height,datum,url,airLimit};
export const worldClearances={
  '7月15日殉教者の橋':entry(64,'中央径間の水面上の高さ','https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Bolgeler/1Bolge/BogaziciKoprusuProjeBilgileri.pdf#page=4'),
  'ファーティフ・スルタン・メフメト橋':entry(64,'船舶用の鉛直限界','https://www.kgm.gov.tr/sitecollectiondocuments/kgmdocuments/bolgeler/1bolge/fatihsultanmehmettarihce.pdf#page=2'),
  'ヤウズ・スルタン・セリム橋':entry(64,'公表クリアランス','https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Projeler/ABProjeleri/5-ICA%20SHMS%20Presentation%20Rev%2006.pdf#page=4'),
  '1915チャナッカレ橋':entry(70,'航路幅1,600 mに対する設計高','https://www.1915canakkale.com/cmsfiles/Galleries/6796/environmental-and-social-impact-assessment-esia.pdf?v=1#page=44'),
  'ヴェラザーノ・ナローズ橋':entry(65.532,'平均高潮面、中央2,000 ft幅','https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_WEB.pdf#page=366'),
  'ベイヨン橋':entry(65.532,'平均高潮面、航路中心線','https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_WEB.pdf#page=375'),
  'アトランティック橋':entry(75,'航路上の最小クリアランス','https://pancanal.com/wp-content/uploads/2019/07/informe-anual-2018.pdf#page=76'),
  'センテニアル橋':entry(80,'高潮時、中央径間','https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub153bk.pdf#page=166'),
  'アメリカ橋':entry(61.3,'高潮時、中央径間','https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub153bk.pdf#page=166'),
  'スエズ運河平和橋':entry(70,'水面から橋桁まで','https://www.jica.go.jp/english/overseas/egypt/activities/activity15.html'),
  'エル・フェルダン鉄道橋':entry(null,'開放中、閉鎖時の高さは未確認','https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=145'),
  '開放中の浮橋':entry(null,'開放中、閉鎖時の高さは未確認','https://www.suezcanal.gov.eg/English/Shipyards/PSShipyard/Documents/Marine%20vessels-built.pdf#page=7'),
  'カンチャナピセーク橋':entry(null,'桁下高未確認','https://openjicareport.jica.go.jp/pdf/12234258_02.pdf#page=51'),
  'プミポン2橋':entry(null,'桁下高未確認、船高制限のみ',jicaTable,54),
  'プミポン1橋':entry(null,'桁下高未確認、船高制限のみ',jicaTable,46.27),
  'トッサマラーチャン橋':entry(null,'桁下高未確認','https://datacenter.otp.go.th/post/view/10335'),
  'ラーマ9世橋':entry(41,'最高高潮面、中央径間','https://openjicareport.jica.go.jp/pdf/11379229_01.pdf#page=74'),
  'クルンテープ橋':entry(null,'閉鎖時の桁下高未確認','https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25'),
  'ラーマ3世橋':entry(34,'平均海面、中央航路の設計高','https://openjicareport.jica.go.jp/pdf/10415073_04.pdf#page=7',32),
  'タークシン橋':entry(null,'桁下高未確認',jicaTable),
  'プラポッククラオ橋':entry(null,'桁下高未確認、船高制限のみ',jicaTable,5.2),
  'メモリアル橋':entry(null,'桁下高未確認','https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25'),
  'ピンクラオ橋':entry(null,'桁下高未確認、船高制限のみ',jicaTable,5),
  'ラーマ8世橋':entry(10.4,'航路幅100 mに対する竣工資料値','https://www.tandfonline.com/doi/abs/10.2749/101686602777965243')
};
