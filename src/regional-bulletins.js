// 2026-12-31 海上保安庁・各管区水路通報から期間と座標を抽出・加工。
// 各原文は source。N E の順の公表値をゲーム用 [lon, lat] に変換する。
const degree = s => {
  const [d,m,t=0]=s.split('-').map(Number);
  return d+m/60+t/3600;
};
const points = s => s.split(' ').map(pair=>{
  const [north,east]=pair.split('/');
  return [degree(east),degree(north)];
});
const days = (from,to) => [[from+'T00:00:00+09:00',to+'T00:00:00+09:00']];
function morningsAndAfternoons(from,to){
  const dates=[];
  for(let t=Date.parse(from);t<Date.parse(to);t+=86400000){
    const day=new Date(t).toISOString().slice(0,10);
    dates.push([day+'T08:00:00+09:00',day+'T17:00:00+09:00']);
  }
  return dates;
}

export const regionalBulletins = [
  {
    district:1, year:2026, id:'712', kind:'works', issueDate:'2026-11-27',
    source:'https://www1.kaiho.mlit.go.jp/KAN1/tuho/2026/202645.pdf#page=4',
    title:'苫小牧港第2区 掘下げ', en:'Dredging in Tomakomai, Section 2',
    windows:days('2026-12-01','2027-03-06'), radiusM:0, daylightOnly:true, openLine:true,
    points:points('42-38-30.7/141-37-35.8 42-38-29.3/141-37-31.8 42-38-37.5/141-37-26.8'),
    note:'公表された線のみ。', noteEn:'Published line only.',
  },
  {
    district:1, year:2026, id:'714', kind:'works', issueDate:'2026-11-27',
    source:'https://www1.kaiho.mlit.go.jp/KAN1/tuho/2026/202645.pdf#page=5',
    title:'釧路港東区 掘下げ', en:'Dredging in Kushiro East',
    windows:days('2026-11-27','2027-03-24'), radiusM:0, daylightOnly:true,
    points:points('42-58-49.0/144-22-15.7 42-58-51.7/144-22-32.2 42-58-52.3/144-22-33.3 42-58-52.5/144-22-34.6 42-58-48.3/144-22-36.3 42-58-46.5/144-22-25.8 42-58-44.2/144-22-17.2'),
    note:'発表時点で工事中。開始日不明。', noteEn:'In progress at publication. Start unknown.',
  },
  {
    district:1, year:2026, id:'734', kind:'works', issueDate:'2026-12-25',
    source:'https://www1.kaiho.mlit.go.jp/KAN1/tuho/2026/202649.pdf#page=4',
    title:'函館港第6区 魚礁設置', en:'Reef installation in Hakodate, Section 6',
    windows:days('2027-01-08','2027-03-21'), radiusM:0, daylightOnly:true,
    points:points('41-46-10/140-41-36'),
  },
  {
    district:2, year:2026, id:'708', kind:'works', issueDate:'2026-12-24',
    source:'https://www1.kaiho.mlit.go.jp/KAN2/tsuho/html/2026/20260708.html',
    title:'久慈港 掘下げ・測量', en:'Dredging and survey at Kuji',
    windows:days('2027-01-01','2027-03-16'), radiusM:0, daylightOnly:true,
    points:points('40-11-50.0/141-48-05.9 40-11-50.0/141-48-07.8 40-11-46.7/141-48-07.7 40-11-46.7/141-48-05.8'),
  },
  {
    district:4, year:2026, id:'608', kind:'works', issueDate:'2026-12-22',
    source:'https://www1.kaiho.mlit.go.jp/KAN4/koukai/tuho/CGI/html/2026/080608.html',
    title:'名古屋港第4区 R2桟橋撤去', en:'Pier removal at Nagoya R2',
    windows:days('2027-01-04','2027-12-01'), radiusM:0, daylightOnly:true,
    points:points('35-02-28.5/136-50-03.6 35-02-30.6/136-50-11.0 35-02-21.1/136-50-15.0 35-02-19.0/136-50-07.6'),
    note:'予備日を含む。', noteEn:'Includes reserve days.',
  },
  {
    district:4, year:2026, id:'615', kind:'works', issueDate:'2026-12-28',
    source:'https://www1.kaiho.mlit.go.jp/KAN4/koukai/tuho/CGI/html/2026/080615.html',
    title:'名古屋港第2区 潜水作業', en:'Diving in Nagoya, Section 2',
    windows:days('2027-01-12','2027-01-21'), radiusM:0, daylightOnly:true,
    points:points('35-04-02.4/136-52-52.3 35-04-02.0/136-52-54.4 35-03-56.3/136-52-52.3 35-03-56.6/136-52-50.1'),
  },
  {
    district:5, year:2026, id:'309-1', kind:'works', issueDate:'2026-11-13',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=5&YEAR=2026&GOSU=43&KOSU=309',
    title:'神戸区 護岸築造', en:'Seawall construction at Kobe',
    windows:days('2026-11-20','2027-07-31'), radiusM:0, daylightOnly:true,
    points:points('34-40-19/135-15-28 34-40-20/135-15-37 34-40-26/135-15-36 34-40-28/135-15-52 34-40-22/135-15-53 34-40-21/135-15-43 34-39-48/135-16-05 34-39-42/135-15-52'),
  },
  {
    district:5, year:2026, id:'309-2', kind:'works', issueDate:'2026-11-13',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=5&YEAR=2026&GOSU=43&KOSU=309',
    title:'神戸区 護岸築造', en:'Seawall construction at Kobe',
    windows:days('2026-11-20','2027-07-31'), radiusM:0, daylightOnly:true,
    points:points('34-39-57/135-16-42 34-40-27/135-16-37 34-40-28/135-16-45 34-39-58/135-16-49'),
  },
  {
    district:5, year:2026, id:'308-1', kind:'works', issueDate:'2026-11-13',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=5&YEAR=2026&GOSU=43&KOSU=308',
    title:'大阪区 南港南防波堤付近 ボーリング', en:'Boring near Osaka Nanko',
    windows:days('2026-11-16','2027-02-09'), radiusM:0,
    points:points('34-37-28/135-23-46'),
    note:'予備日を含む。', noteEn:'Includes reserve days.',
  },
  {
    district:5, year:2026, id:'308-2', kind:'works', issueDate:'2026-11-13',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=5&YEAR=2026&GOSU=43&KOSU=308',
    title:'大阪区 南港南防波堤付近 ボーリング', en:'Boring near Osaka Nanko',
    windows:days('2026-11-16','2027-02-09'), radiusM:0,
    points:points('34-37-16/135-23-58'),
    note:'予備日を含む。', noteEn:'Includes reserve days.',
  },
  {
    district:5, year:2026, id:'304', kind:'works', issueDate:'2026-11-13',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=5&YEAR=2026&GOSU=43&KOSU=304',
    title:'高知港 防波堤改修', en:'Breakwater repairs in Kochi',
    windows:days('2026-11-15','2027-07-01'), radiusM:0, daylightOnly:true,
    points:points('33-30-30/133-35-44 33-30-36/133-35-50 33-30-32/133-35-56 33-30-26/133-35-50'),
  },
  {
    district:6, year:2026, id:'445', kind:'works', issueDate:'2026-12-11',
    source:'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2026/2647.pdf#page=5',
    title:'宮ノ窪瀬戸 能島 桟橋撤去', en:'Pier removal at Noshima',
    windows:days('2026-12-19','2027-03-16'), radiusM:0, daylightOnly:true,
    points:points('34-10-56/133-04-50'),
    note:'予備日を含む。', noteEn:'Includes reserve days.',
  },
  {
    district:6, year:2026, id:'450-1', kind:'works', issueDate:'2026-12-11',
    source:'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2026/2647.pdf#page=7',
    title:'徳山下松港第1区付近 漁具設置', en:'Fishing gear near Tokuyama-Kudamatsu',
    windows:days('2026-12-15','2027-04-01'), radiusM:0, openLine:true,
    points:points('34-00-47/131-48-06 34-00-45/131-48-04'),
    note:'公表された線のみ。', noteEn:'Published line only.',
  },
  {
    district:6, year:2026, id:'450-2', kind:'works', issueDate:'2026-12-11',
    source:'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2026/2647.pdf#page=7',
    title:'徳山下松港第1区付近 漁具設置', en:'Fishing gear near Tokuyama-Kudamatsu',
    windows:days('2026-12-15','2027-04-01'), radiusM:0, openLine:true,
    points:points('34-02-01/131-47-38 34-01-59/131-47-36'),
    note:'公表された線のみ。', noteEn:'Published line only.',
  },
  {
    district:6, year:2026, id:'439', kind:'works', issueDate:'2026-12-04',
    source:'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2026/2646.pdf#page=4',
    title:'福山港 浮桟橋築造', en:'Floating pier construction at Fukuyama',
    windows:days('2026-12-08','2027-05-22'), radiusM:0, daylightOnly:true, openLine:true,
    points:points('34-23-31/133-22-51 34-23-32/133-22-57 34-23-28/133-22-59 34-23-26/133-22-56'),
    note:'公表された線のみ。予備日を含む。', noteEn:'Published line only. Includes reserve days.',
  },
  {
    district:7, year:2026, id:'729-1', kind:'works', issueDate:'2026-12-25',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=7&YEAR=2026&GOSU=49&KOSU=729',
    title:'長崎港西方 水中作業', en:'Underwater work west of Nagasaki',
    windows:days('2027-01-07','2027-01-13'), radiusM:0, daylightOnly:true,
    points:points('32-43.0/129-41.0 32-43.0/129-45.4 32-41.3/129-45.4 32-41.3/129-41.0'),
  },
  {
    district:7, year:2026, id:'729-2', kind:'works', issueDate:'2026-12-25',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=7&YEAR=2026&GOSU=49&KOSU=729',
    title:'長崎港西方 水中作業', en:'Underwater work west of Nagasaki',
    windows:days('2027-01-07','2027-01-13'), radiusM:0, daylightOnly:true,
    points:points('32-42.0/129-25.0 32-42.0/129-29.0 32-39.0/129-29.0 32-39.0/129-25.0'),
  },
  {
    district:8, year:2026, id:'749', kind:'works', issueDate:'2026-12-23',
    source:'https://www1.kaiho.mlit.go.jp/KAN8/tuho/cgi/html/080749.html',
    title:'境港第2区 磁気探査・ボーリング', en:'Survey and boring at Sakaiminato',
    windows:days('2027-01-06','2027-02-01'), radiusM:0, daylightOnly:true,
    points:points('35-32-37/133-15-39'),
  },
  {
    district:8, year:2026, id:'745', kind:'works', issueDate:'2026-12-25',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=8&YEAR=2026&GOSU=49&KOSU=745',
    title:'敦賀港第1区 地盤改良・ボーリング', en:'Ground improvement at Tsuruga',
    windows:days('2027-01-04','2027-04-01'), radiusM:0, daylightOnly:true,
    points:points('35-39-59/136-04-01 35-40-10/136-04-01 35-40-10/136-04-21 35-39-59/136-04-21'),
  },
  {
    district:9, year:2027, id:'7', kind:'works', issueDate:'2026-12-28',
    source:'https://www1.kaiho.mlit.go.jp/TUHO/tuho/cgi/local_notice_display.cgi?KANKU=9&YEAR=2027&GOSU=1&KOSU=7',
    title:'輪島港 掘下げ（区域1）', en:'Dredging at Wajima, area 1',
    windows:days('2027-01-01','2027-02-01'), radiusM:0,
    points:points('37-23-56.6/136-54-22.8 37-23-52.8/136-54-38.7 37-23-50.4/136-54-34.4 37-23-52.8/136-54-24.7'),
    note:'付図のみの区域2は未収録。', noteEn:'Area 2 omitted. Map only.',
  },
  {
    district:10, year:2026, id:'438', kind:'works', issueDate:'2026-12-09',
    source:'https://www1.kaiho.mlit.go.jp/KAN10/koukai/CGI/html/080438.html',
    title:'細島港 地盤改良', en:'Ground improvement at Hososhima',
    windows:days('2026-12-14','2027-03-20'), radiusM:0, daylightOnly:true,
    points:points('32-26-27.3/131-38-49.6 32-26-26.5/131-38-50.6 32-26-22.3/131-38-47.8 32-26-22.9/131-38-47.2'),
  },
  {
    district:10, year:2026, id:'451', kind:'works', issueDate:'2026-12-22',
    source:'https://www1.kaiho.mlit.go.jp/KAN10/koukai/CGI/html/080451.html',
    title:'本渡瀬戸 護岸改修', en:'Seawall repairs in Hondo Seto',
    windows:days('2027-01-05','2027-03-13'), radiusM:0, daylightOnly:true, openLine:true,
    points:points('32-26-37/130-12-15 32-26-37/130-12-16 32-26-35/130-12-17 32-26-35/130-12-16'),
    note:'公表された線のみ。', noteEn:'Published line only.',
  },
  {
    district:10, year:2026, id:'454', kind:'works', issueDate:'2026-12-24',
    source:'https://www1.kaiho.mlit.go.jp/KAN10/koukai/CGI/html/080454.html',
    title:'鹿児島湾 鹿屋港 掘下げ', en:'Dredging at Kanoya, Kagoshima Bay',
    windows:morningsAndAfternoons('2027-01-05','2027-03-17'), radiusM:0,
    points:points('31-24-21/130-45-54'),
  },
  {
    district:11, year:2026, id:'858', kind:'works', issueDate:'2026-12-09',
    source:'https://www1.kaiho.mlit.go.jp/KAN11/tuho/2026/20260858.html',
    title:'那覇港新港ふ頭 護岸整備', en:'Seawall works at Naha Shinko',
    windows:days('2026-12-09','2027-01-21'), radiusM:0, daylightOnly:true,
    points:points('26-13-55.7/127-40-11.9 26-13-43.4/127-40-11.9 26-13-43.4/127-40-23.4 26-13-44.7/127-40-25.1 26-13-52.7/127-40-28.0 26-13-54.2/127-40-26.7 26-13-54.5/127-40-24.5 26-13-55.7/127-40-23.8'),
    note:'発表時点で工事中。開始日不明。', noteEn:'In progress at publication. Start unknown.',
  },
  {
    district:11, year:2026, id:'888', kind:'works', issueDate:'2026-12-21',
    source:'https://www1.kaiho.mlit.go.jp/KAN11/tuho/2026/20260888.html',
    title:'那覇港新港ふ頭 地盤改良', en:'Ground improvement at Naha Shinko',
    windows:days('2027-01-06','2027-03-19'), radiusM:0, daylightOnly:true, openLine:true,
    points:points('26-13-55.7/127-40-11.2 26-13-43.4/127-40-11.2 26-13-43.4/127-40-22.7 26-13-45.1/127-40-23.8 26-13-53.7/127-40-27.1 26-13-54.2/127-40-26.7 26-13-54.5/127-40-24.5 26-13-55.7/127-40-23.8'),
    note:'公表された線のみ。', noteEn:'Published line only.',
  },
];
