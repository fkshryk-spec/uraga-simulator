// Approximate departure points in the fairway, not berth or aid positions.
// Sources, channel adjustments and omissions are in GULF.md.
export const gulfPorts=[
  ['houston','ヒューストン航路','Houston Ship Channel',-94.99376,29.615616,'crude','ガルベストン湾へ。石油岸壁と航路幅は推定。'],
  ['freeport','フリーポート','Freeport',-95.305,28.939,'lng','LNG船用の水域。岸壁の公称水深例は42 ft。現況は未確認。'],
  ['corpus','コーパスクリスティ・イングルサイド','Corpus Christi / Ingleside',-97.19972,27.8204,'crude','湾内の石油地区からポート・アランサスへ。岸壁は推定。'],
  ['sabine','サビン・パス','Sabine Pass',-93.874,29.7417,'lng','水路東岸のLNG地区沖。対岸も含めて岸線を簡略化。'],
  ['golden','ゴールデン・パス','Golden Pass',-93.921,29.767,'lng','水路西岸のLNG地区沖。稼働状況は再現していません。'],
  ['cameron','キャメロン','Cameron',-93.334,30.04,'lng','カルカシュー航路の内陸側。水路形状・幅は推定。'],
  ['calcasieu','カルカシュー・パス','Calcasieu Pass',-93.345,29.7705,'lng','河口付近のLNG地区沖。水路形状・幅は推定。'],
  ['plaquemines','プラケマインズ','Plaquemines',-89.863615,29.616114,'lng','ミシシッピ川下流。川岸の施設は模式配置。'],
  ['loop','ルイジアナ沖・海上原油港','Louisiana offshore oil port',-89.98,28.88,'loop','洋上の原油荷役海域。陸上岸壁はありません。ブイ位置は推定。']
].map(([key,name,en,lon,lat,kind,note])=>({key,name,en,lon,lat,kind,note,gulf:true,region:'cu'}));
