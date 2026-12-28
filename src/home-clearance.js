// Published dimensions of a specific approach or basin (m), not port-wide
// legal maxima or chart soundings. Use the lower end of a published range.
// No substitution of berth depths or a turning basin at a different wharf.
export const homeClearance={
  aomori:{depth:13,width:300,
    url:'https://www.pref.aomori.lg.jp/soshiki/kendo/ao-kokan/files/2025-shisetsu-pr.pdf#page=2',
    note:'青森県「港湾施設」2025年版。沖館フェリーふ頭方面の西航路のみ。フェリー桟橋前面・回頭径は別。'},
  hakodate:{width:300,
    url:'https://www.city.hakodate.hokkaido.jp/docs/2015081200070/file_contents/file_20264164163954_1.pdf#page=3',
    note:'函館市「函館港港湾施設の現況」水域施設（1）。北防波堤南端と西防波堤副堤の間を通る南航路。北航路には適用しない。'},
  niigata:{depth:10.5,width:150,
    url:'https://www.mlit.go.jp/kankocho/cruise/jp/pfs/pfs/area/area-pdf/05/05_25_01_niigata.pdf#page=3',
    note:'国土交通省「新潟港」3・9頁。西港区の山の下・中央ふ頭に共通する航路のみ。両ふ頭の回頭径は異なる。'},
  maizuru:{depth:10,width:400,basin:450,
    url:'https://www.mlit.go.jp/kankocho/cruise/jp/pfs/pfs/area/area-pdf/06/06_37_01_kyoto.pdf#page=3',
    note:'国土交通省「京都舞鶴港」3・6頁。西港・第2ふ頭方面の航路（水深10～12 m）と同ふ頭回頭泊地。国際ふ頭と東港は別。'},
  maizuruEast:{depth:9,
    url:'https://www.mlit.go.jp/tec/hyouka/public/jghks/karute/img/2021/11/21311191007/21311191007_0.pdf',
    note:'国土交通省「舞鶴港前島地区複合一貫輸送ターミナル（改良）事業」事後評価。東港・前島地区フェリー用の航路・泊地のみ。'},
  sendai:{depth:17,width:400,
    url:'https://www.pref.miyagi.jp/documents/16133/227277.pdf#page=74',
    note:'宮城県「仙台塩釜港港湾計画資料（その1）」表Ⅲ－6－1。仙台港区の既設中央航路（幅400～500 m）のみ。ふ頭前面は別。'},
  oarai:{depth:8,width:140,
    url:'https://www.pref.ibaraki.jp/doboku/kowan/documents/17-18_portsofibaraki2026.pdf#page=1',
    note:'茨城県「茨城港大洗港区計画平面図」2026年版の現況表示。大洗航路の幅140～220 m、中央地区の航路・泊地水深8 m。計画値は除外。'}
};
