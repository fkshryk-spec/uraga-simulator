// Reference data in metres. Null means unknown or inapplicable, never zero.
// See GULF-BERTHS.md for dates, berth IDs and datum/contract distinctions.
// depth = reported alongside depth (or SPM depth), NOT draft or design dredge.
// beam = operator or loading-contract vessel envelope, NOT fairway width.
// length = published berthing space, NOT ship LOA or a surveyed quay polygon.
// channel = cited approach reach, NOT local clearance or a passage guarantee.
export const gulfDimensions={
  houston:{depth:null,beam:null,length:null,channel:138.68,
    note:'ベイポート入口。原油岸壁は模擬。近隣の石化岸壁とは別。'},
  freeport:{depth:14.17,beam:54.8,length:320.04,channel:182.88,
    note:'LNG 1号。右舷付け。全長上限345m・喫水上限12.8m。水深は施設資料。'},
  corpus:{depth:12.19,beam:null,length:304.8,channel:161.54,
    note:'イングルサイド原油岸壁。水深は報告値。航路と岸壁で異なる。'},
  sabine:{depth:null,beam:53.34,length:null,channel:152.4,
    note:'既設LNG岸壁。旧許可浚渫深13.72m。船幅は契約上の目安。'},
  golden:{depth:null,beam:null,length:null,channel:152.4,
    note:'西岸LNG船だまり。申請浚渫深14.01m。現況は未確認。'},
  cameron:{depth:null,beam:49.99,length:null,channel:121.92,
    note:'LNG 2バース。契約上の全長上限320.04m・淡水到着喫水12.19m。'},
  calcasieu:{depth:null,beam:null,length:null,channel:121.92,
    note:'河口東岸LNG船だまり。計画浚渫深12.80m。現況は未確認。'},
  plaquemines:{depth:null,beam:null,length:null,channel:579.12,
    note:'下流55マイル標付近。航路幅は概算。桟橋前面水深は未確認。'},
  loop:{depth:35.05,beam:null,length:null,channel:null,
    note:'一点係留ブイの海域水深。岸壁なし。浮遊ホースで接続。'}
};
