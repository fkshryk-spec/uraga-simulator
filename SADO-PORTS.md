# 佐渡航路の地形と目標物　2027年1月1日

[国土地理院の標高タイル](https://maps.gsi.go.jp/development/demtile.html)のズーム11を佐渡は3、他は4標本おきに加工。佐渡70,400点、直江津11,978点、新潟34,010点。最高格子点は佐渡1,164→1,138m、直江津側1,200→1,168m、新潟側670→643m。未提供6タイル・欠測・負値は0m。山頂測量・海底地形には使えない。

[国土地理院最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)のズーム16建物外形 BldA と佐渡汽船ガイドの位置関係から選んだ仮ターミナル4棟の最小外接矩形。車列用の仮枠4面は陸域内で既存建物外形と交差なし。高さ・待機区域・車線・構内動線は推定、現況未確認。

|運航社の港ガイド|建物長辺 × 短辺 m|方位|高さ推定 m|車列仮枠 m|
|---|---:|---:|---:|---:|
|[新潟](https://www.sadokisen.co.jp/access-map/terminal-guide-niigata/)|98 × 51|115.7°|15|71 × 20|
|[両津](https://www.sadokisen.co.jp/access-map/terminal-guide-ryoutsu/)|64 × 61|157.9°|14|83 × 26|
|[直江津](https://www.sadokisen.co.jp/access-map/terminal-guide-naoetsu/)|70 × 41|62.4°|13|85 × 34|
|[小木](https://www.sadokisen.co.jp/access-map/terminal-guide-ogi/)|59 × 27|110.4°|11|110 × 34|

佐渡航路のNGA標識54件中5塔を国土地理院の図上位置（ズーム16、Anno、vt_code 3221）へ更新。岸線はズーム14・16の水域 WA を加工。角田岬は更新前のゲーム岸線から約447m沖だったが修正後の地形で5基とも陸上。移動距離は旧データとの差の概算。灯質・光達距離、残り49件、港口の個々の灯浮標は未照合。

|現地資料|既存NGA番号|更新後経度・緯度|移動概算 m|
|---|---|---|---:|
|[姫埼灯台](https://www.visitsado.com/spot/detail0156/)|M 7096|138.5627554, 38.0868401|50|
|[弾埼灯台](https://visitsado.com/spot/detail0155/)|M 7092|138.5136965, 38.3308854|196|
|[沢崎鼻灯台](https://www.visitsado.com/spot/detail0160/)|M 7103|138.2051995, 37.8218077|28|
|[佐渡大埼灯台](https://www.visitsado.com/spot/detail0157/)|M 7106|138.2484408, 38.0941368|665|
|[角田岬灯台](https://www.kaiho.mlit.go.jp/soshiki/koutsuu/toudai/card/map03.html)|M 7117|138.8204138, 37.7938701|1,217|

姫埼は佐渡観光交流機構が鉄造とするため、記述を訂正。[海上保安庁の所在地表](https://www.kaiho.mlit.go.jp/soshiki/koutsuu/toudai/card/map03.html)に姫埼・佐渡大埼・角田岬を確認。

## 往復の参考時間

[佐渡汽船のダイヤ](https://www.sadokisen.co.jp/reservation/timetables/)と[2027年運航計画](https://www.sadokisen.co.jp/news/20261030-2/)（[時刻表](https://www.sadokisen.co.jp/news/wp-content/uploads/sites/14/2026/10/timetable_2027.pdf#page=2)）を参照。新潟～両津はフェリー150分・ジェットフォイル67分、直江津～小木はフェリー160分で冬期休航あり。シミュレーター内は通年練習可。既存の新潟～小木は自由練習扱い。航路線、港内の進入・係留位置は推定。

[新潟県・直江津港](https://www.pref.niigata.lg.jp/sec/jouetsu_naoetsu/1200589257478.html)と[佐渡の港湾](https://www.pref.niigata.lg.jp/sec/sado_seibi/1200934851114.html)も参照。

国土地理院[地理院地図Vector](https://maps.gsi.go.jp/vector/)のベクトルタイルを加工。水域の輪郭、港周辺の建物外形、道路中心線などを簡略化。建物の高さ・材質、設備、樹木は推定。広域の背景に [Natural Earth](https://www.naturalearthdata.com/) と [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL）を含みます。実航海には使えません。
