# 東京港・有明と青海の景観資料

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京港・有明と青海の景観資料
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

撮影は浦賀水道シミュレーターのフェリー144m級で行いました。東京西航路側の青海とレインボーブリッジ、有明西運河の船位をカットでつないだ模擬入港です。定期航路や実際の寄港を示す映像ではありません。航行判断には使えません。

## 施設と交通

- [東京ビッグサイトの会議棟・西展示棟・東展示棟・南展示棟](ariake-halls.md)　国土交通省 PLATEAU 東京都23区の3D都市モデルを加工。屋根の形と位置を施設資料と照合しました。
- [有明西ふ頭公園・有明船着場・青海・東京国際クルーズターミナル](ariake-quays.md)　港湾局の資料と OpenStreetMap の建物、岸壁、桟橋を参照しました。
- [ゆりかもめ・りんかい線・あけみ橋](ariake-rail.md)　国土交通省の国土数値情報（鉄道データ）を加工。駅と路線に合わせ、車両・駅舎・高架を簡略化しました。運行時刻は演出用です。
- [レインボーブリッジ](https://www.shutoko.jp/ss/shutokodeikou/blog/2025/05/post-405.html)　首都高速道路の資料で橋の規模を照合し、東京湾モデルの吊り橋を使用しました。写真の転載はしていません。

## 道路と地表

[有明周辺の地表用データ](../data/ariake-ground.json) は © OpenStreetMap contributors。[OpenStreetMap の著作権表示](https://www.openstreetmap.org/copyright)と [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用されます。加工したこのデータベースも同じ ODbL 1.0 で提供します。

Overpass 経由で取得した道路と土地利用のうち、地下、橋上、屋内などを除いて2,404件の線と面を抽出しました。元データの時点はファイルの `date` に UTC で記載しています。各レコードは種別、OSM way 番号、以降は各点の x と z の組です。x は (東経 − 139.75) × 91,000、z は (35.25 − 北緯) × 111,000。メートル単位に丸め、重複点や直線上の点を減らしています。

| 種別 | 描画内容 |
| --- | --- |
| −1 ～ −4 | 歩行者・自転車の通路、構内道路、一般道、幹線道路 |
| 1 ～ 3 | 事業用地、公園、草地などの緑地 |
| 4 ～ 6 | 樹林、平面駐車場、広場などの舗装面 |

会場周辺は建物の下まで地面を連続して描き、道路、広場、緑地、駐車場、護岸を分けました。高精細設定の中心部は一辺1,536 mを3,072画素で描画します。これは描画の細かさです。道路幅、路面標示、植栽、搬入用の駐車区画、車の並び、塗色は景観用の推定です。

### 東展示棟と海側の構内道路

[東京ビッグサイトの駐車場案内](https://www.bigsight.jp/visitor/parking/)で東棟屋外臨時駐車場の案内を参照しました。案内図・写真の転載はありません。実際の営業日や来場台数は再現していません。

[展示棟間の幹線道路](https://www.openstreetmap.org/way/45173868)、[東展示棟沿いの道路](https://www.openstreetmap.org/way/222078268)、[海側の構内道](https://www.openstreetmap.org/way/397864806)、[南展示棟付近の構内道](https://www.openstreetmap.org/way/577614621) と海岸線の位置関係を基に描きました。路面の塗り分け、各区画の使い方、緑地の幅と並木の本数は推定です。

## 位置の照合と利用条件

| 資料 | 使った範囲 |
| --- | --- |
| [国土地理院・地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) | 全国最新写真で高架と道路の位置関係を照合。遠景は既存の東京湾広域モデルの地理院写真を加工して使用。[出典明示の案内](https://www.gsi.go.jp/LAW/2930-meizi.html) |
| [Overture Maps Buildings](https://docs.overturemaps.org/guides/buildings/) | 2026-12-16.0 の建物タイル 13/7277/3227 で展示棟の外形の広がりを照合。タイル自体の収録はありません。© OpenStreetMap contributors, Overture Maps Foundation。[ODbL・帰属表示](https://docs.overturemaps.org/attribution/) |
| [Sentinel-2 の広域合成画像](https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/13/3227/7277.jpg) | 埋立地と運河の大まかな輪郭の確認に限定。建物配置や表面の模様には使用していません。EOxCloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)。[2016年版の条件](https://cloudless.eox.at/documentation/faq)は [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。 |

地理データには各出典の利用条件が適用されます。地図や現地写真の画面を切り貼りせず、シミュレーター内の3Dモデルを撮影しています。
