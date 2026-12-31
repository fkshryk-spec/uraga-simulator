// 三管区水路通報（2026年）。原文の「緯度N 経度E」を [lon, lat] に変換。
// 日付だけの終日は翌日 00:00 JST を排他的終端とする。予備日は含めない。
const degree = (s) => {
  const [d, m, sec = 0] = s.split('-').map(Number);
  return d + m / 60 + sec / 3600;
};
const ne = (n, e) => [degree(e), degree(n)];
const source = (issue, page) =>
  `https://www1.kaiho.mlit.go.jp/KAN3/tuho/2026/pdffile/2026${issue}.pdf#page=${page}`;
const days = (from, until) => [from + 'T00:00:00+09:00', until ? until + 'T00:00:00+09:00' : null];
const warning = (id) =>
  `https://www1.kaiho.mlit.go.jp/TUHO/keiho/cgi/local_disp_warnings.cgi?TANA=03260${id}&LANG=JP`;
// When the issue records only the observed condition, start the simulation on
// publication. The onset and end of the condition are not inferred.
const misaki = {
  issueDate: '2026-12-04', source: source(46, 12), windows: [days('2026-12-04')], radiusM: 0,
};
const katsunan = {
  issueDate: '2026-12-25', source: source(49, 7), windows: [days('2026-12-25')], radiusM: 0, kind: 'shoal',
};

export const notices = [
  {
    id: '936', issueDate: '2026-12-11', source: source(47, 8),
    title: '横須賀港第1区 花火打上げ', en: 'Fireworks in Yokosuka Port, Section 1',
    kind: 'fireworks', windows: [['2027-01-01T00:00:00+09:00', '2027-01-01T00:05:00+09:00']],
    points: [ne('35-17-16', '139-39-23')], radiusM: 150,
    note: '台船から打上げ。灯付浮標8基（黄・4秒1閃）、警戒船を配備。',
    noteEn: 'Barge launch. Eight yellow buoys flashing every 4 s and a guard vessel.',
  },
  {
    id: '959', issueDate: '2026-12-25', source: source(49, 5),
    title: '館山湾 重量物荷役', en: 'Heavy cargo operations in Tateyama Bay',
    kind: 'works', windows: [days('2026-12-30', '2027-01-03')],
    points: [ne('35-01.5', '139-48.5')], radiusM: 375,
    note: '運搬船による荷役。警戒船を配備。予備日1月3日は表示対象外。',
    noteEn: 'Cargo vessel and guard vessel. Reserve date Jan 3 excluded.',
  },
  {
    id: '960', issueDate: '2026-12-25', source: source(49, 6),
    title: '千葉港葛南区 桟橋新設', en: 'Pier construction in Katsunan, Chiba',
    kind: 'works', daylightOnly: true, windows: [days('2027-01-06', '2027-06-01')],
    points: [ne('35-40-31', '139-57-24')], radiusM: 0,
    note: '地点付近で潜水士と起重機船が作業。6月の予備日は表示対象外。',
    noteEn: 'Divers and a floating crane near this point. June reserve dates excluded.',
  },
  {
    id: '949', issueDate: '2026-12-18', source: source(48, 7),
    title: '風の塔 機器点検', en: 'Inspection at Kawasaki artificial island',
    kind: 'works', daylightOnly: true,
    windows: [days('2027-01-19', '2027-01-20'), days('2027-02-10', '2027-02-11'), days('2027-03-11', '2027-03-12')],
    points: [ne('35-29-25', '139-50-02')], radiusM: 0,
    note: '地点付近で潜水作業中はA旗を掲揚。1〜3月の予備日は表示対象外。',
    noteEn: 'Flag A during dives near this point. Reserve dates in Jan–Mar excluded.',
  },
  {
    id: '950', issueDate: '2026-12-18', source: source(48, 7),
    title: '横須賀港第2区 ジャケット据付', en: 'Jacket installation in Yokosuka Port, Section 2',
    kind: 'works', daylightOnly: true, windows: [days('2027-01-01', '2027-04-01')],
    points: [ne('35-18-09', '139-38-27')], radiusM: 0,
    note: '据付地点付近。可航幅最小85 m。えい航経路は付図参照。',
    noteEn: 'Near the installation site. Minimum navigable width 85 m. See the source for the tow route.',
  },
  {
    id: '951', issueDate: '2026-12-18', source: source(48, 8),
    title: '横須賀港第5区 漁場改良', en: 'Fishing ground works in Yokosuka Port, Section 5',
    kind: 'works', daylightOnly: true, windows: [days('2027-01-04', '2027-07-01')],
    points: [ne('35-16-54', '139-43-12'), ne('35-16-36', '139-43-39'),
      ne('35-16-15', '139-43-19'), ne('35-16-34', '139-42-52')], radiusM: 0,
    note: '潜水時はA旗。錨位置に灯付浮標（黄・4秒1閃）。警戒船を配備。',
    noteEn: 'Flag A during dives. Yellow anchor buoys flash every 4 s. Guard vessel on site.',
  },
  {
    id: '896', issueDate: '2026-11-27', source: source(45, 7),
    title: '京浜港川崎区第1区 掘下げ', en: 'Dredging in Kawasaki, Section 1',
    kind: 'works', daylightOnly: true, windows: [days('2026-12-01', '2027-04-01')],
    points: [ne('35-31-56', '139-45-46')], radiusM: 0,
    note: '地点付近で浚渫と潜水調査。潜水時はA旗。夜間停泊時は四隅に黄灯。',
    noteEn: 'Dredging and dive survey nearby. Flag A during dives. Yellow lights at four corners when moored at night.',
  },
  {
    id: '242', issueDate: '2026-04-17', source: source(15, 6),
    title: '横須賀港第3区 航泊禁止境界', en: 'No-entry and no-anchoring boundary, Yokosuka Section 3',
    kind: 'restricted', openLine: true, windows: [days('2026-04-17')],
    points: [ne('35-18-02.7', '139-39-43.3'), ne('35-18-13.4', '139-39-42.1'),
      ne('35-18-13.9', '139-39-44.9'), ne('35-18-16.9', '139-39-45.4'),
      ne('35-18-18.4', '139-39-51.7'), ne('35-18-19.0', '139-39-56.7'),
      ne('35-18-05.2', '139-39-59.0')], radiusM: 0,
    note: '発行時点。禁止区域は7点を結ぶ線と岸線の間。海側の境界線のみ表示。',
    noteEn: 'At publication. The restriction covers the water between the marked line and the shore. Only the seaward boundary is shown.',
  },
  {
    id: '968', issueDate: '2026-12-25', source: source(49, 13), warningSource: warning(478),
    title: '第2海堡灯台 消灯・仮灯', en: 'Dai-ni Kaiho lighthouse out, temporary light',
    kind: 'unlit', windows: [['2026-12-18T17:30:00+09:00', null]],
    points: [ne('35-18.7', '139-44.5')], radiusM: 0,
    note: '地域航行警報478発表時点。仮灯は白・5秒1閃。復旧未定。',
    noteEn: 'As of local warning 478. Temporary white light flashing every 5 s. Restoration unknown.',
  },
  {
    id: '931', issueDate: '2026-12-11', source: source(47, 4), warningSource: warning(458),
    title: '千葉港千葉区第4区 簡易標識灯消灯', en: 'Light out in Chiba, Section 4',
    kind: 'unlit', windows: [['2026-12-07T17:40:00+09:00', null]],
    points: [ne('35-31-57', '140-02-56')], radiusM: 0,
    note: '地域航行警報458発表時点。地点付近の赤・4秒1閃。復旧未定。',
    noteEn: 'As of local warning 458. Red light normally flashing every 4 s nearby. Restoration unknown.',
  },
  {
    id: '937', issueDate: '2026-12-11', source: source(47, 9), warningSource: warning(459),
    title: '横須賀港第6区 簡易標識灯消灯', en: 'Light out in Yokosuka Port, Section 6',
    kind: 'unlit', windows: [['2026-12-07T18:30:00+09:00', null]],
    points: [ne('35-14-02.6', '139-43-51.4')], radiusM: 0,
    note: '地域航行警報459発表時点。地点付近の緑・4秒1閃。復旧未定。',
    noteEn: 'As of local warning 459. Green light normally flashing every 4 s nearby. Restoration unknown.',
  },
  {
    id: '491', sourceType: 'warning', issueDate: '2026-12-29', source: warning(491),
    title: '千葉港市川第9号仮設灯浮標 消灯・仮灯', en: 'Ichikawa temporary light buoy No. 9 out, temporary light',
    kind: 'unlit', windows: [['2026-12-29T16:20:00+09:00', null]],
    points: [ne('35-40.2', '139-57.0')], radiusM: 0,
    note: '警報発表時点。仮灯は緑・4秒1閃。番号488を削除。',
    noteEn: 'At warning time. Temporary green light flashing every 4 s. Warning 488 cancelled.',
  },
  {
    id: '275', sourceType: 'warning', issueDate: '2026-07-27', source: warning(275),
    title: '横須賀港第6区 沈船', en: 'Wreck in Yokosuka Port, Section 6',
    kind: 'obstacle', windows: [['2026-07-27T17:55:00+09:00', null]],
    points: [ne('35-14-25.1', '139-44-48.3')], radiusM: 0,
    note: '警報発表時点。地点付近に沈船。水深は記載なし。',
    noteEn: 'Wreck near this point at warning time. Depth unspecified.',
  },
  ...[
    ['35-08-31.2', '139-37-20.8', '2.7', 'shoal'],
    ['35-08-20.8', '139-37-13.3', '4.6', 'shoal'],
    ['35-08-19.1', '139-36-55.2', '4.7', 'obstacle'],
  ].map(([n, e, depth, kind], i) => ({
    ...misaki, id: '918-' + (i + 1), kind, points: [ne(n, e)],
    title: kind === 'shoal' ? '三崎港 浅所' : '三崎港 水中障害物',
    en: kind === 'shoal' ? 'Shoal in Misaki' : 'Underwater obstruction in Misaki',
    note: `発行時点の水深約${depth} m。`, noteEn: `Approx. depth ${depth} m at publication.`,
  })),
  ...[
    ['35-41-16.9', '139-57-13.8', '0.1'], ['35-41-07.9', '139-57-16.6', '2.6'],
    ['35-40-41.0', '139-57-35.0', '4.9'], ['35-40-18.4', '139-57-23.9', '3.5'],
    ['35-40-26.1', '139-56-22.6', '5.1'], ['35-40-13.8', '139-56-01.5', '5.4'],
    ['35-40-12.8', '139-55-59.2', '3.0'], ['35-40-12.2', '139-55-56.4', '3.3'],
    ['35-40-11.6', '139-55-53.7', '3.5'], ['35-40-10.4', '139-55-48.2', '3.7'],
    ['35-40-13.0', '139-55-44.6', '3.9'], ['35-40-15.5', '139-55-48.4', '3.9'],
  ].map(([n, e, depth], i) => ({
    ...katsunan, id: '961-' + (i + 1), points: [ne(n, e)],
    title: '千葉港葛南区 浅所', en: 'Shoal in Katsunan, Chiba',
    note: `発行時点の水深約${depth} m。`, noteEn: `Approx. depth ${depth} m at publication.`,
  })),
  {
    ...katsunan, id: '961-13',
    points: [ne('35-40-37.7', '139-56-33.3'), ne('35-40-32.8', '139-56-33.6'), ne('35-40-35.8', '139-56-30.5')],
    title: '千葉港葛南区 水深減少', en: 'Reduced depth in Katsunan, Chiba',
    note: '発行時点で海図図載より約1.0〜2.0 m浅い。',
    noteEn: 'About 1.0–2.0 m shallower than charted at publication.',
  },
  ...[
    ['35-40-29.4', '139-56-22.0', '35-40-27.8', '139-56-19.2', '2.0', true],
    ['35-40-20.0', '139-56-28.9', '35-40-18.7', '139-56-22.1', '1.5', true],
    ['35-40-33.3', '139-57-38.2', '35-40-24.1', '139-57-30.2', '2.0'],
    ['35-40-14.2', '139-57-20.2', '35-40-03.0', '139-57-19.5', '0.5–1.0'],
    ['35-39-55.5', '139-57-15.8', '35-39-36.8', '139-57-29.0', '0.5'],
    ['35-40-21.6', '139-56-11.2', '35-40-21.0', '139-56-08.3', '1.0–1.5'],
  ].map(([n1, e1, n2, e2, depth, maximum], i) => ({
    ...katsunan, id: '961-' + (i + 14), openLine: true, points: [ne(n1, e1), ne(n2, e2)],
    title: '千葉港葛南区 水深減少', en: 'Reduced depth in Katsunan, Chiba',
    note: `発行時点で線上付近は海図図載より${maximum ? '最大' : '約'}${depth} m浅い。`,
    noteEn: `${maximum ? 'Up to' : 'About'} ${depth} m shallower than charted near this line at publication.`,
  })),
];
