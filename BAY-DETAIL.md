# 東京湾沿岸・橋・双眼鏡の資料一覧

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京湾沿岸・橋・双眼鏡の資料一覧
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

- [双眼鏡の分画と3通りの測距](OPTICS.md)
- [国内の橋ごとの通過判定と出典](BRIDGES-JP.md) · [海外の橋](BRIDGES-WORLD.md) · [船の模型の高さ](SHIP-HEIGHTS.md)
- [音戸瀬戸から呉港沖](ONDO.md) · [木更津港の全天候岸壁付近と水深の扱い](KISARAZU.md)
- [港別の施設・岸線](docs/scenery-tokyo.md) · [目印と灯火](TOKYO-BAY-LANDMARKS.md) · [駅・鉄道と旅客施設の座標表](BAY-TRANSIT.md) · [港の仕様と資料](docs/harbour-east.md)

## どこまで再現しているか

沿岸の道路、鉄道、工業用地、広場や緑地には地図の線と面を使い、既存の地形上に色を重ねます。道路の幅、外壁・屋根の意匠、樹木の大きさや色、クレーン、係船柱、防舷材、照明の個数と並びは推定です。建物は収録した輪郭や位置資料に合わせ、岸壁ごとに一定間隔で同じ上屋を建てる処理を外しました。岸線・建物・灯台・橋のデータには作成年と精度の違いがあります。すべての建物、駅間の全線や全岸壁の設備を個別に測量したものではありません。**実航海には使用できません。**

### 港ごとの座標の根拠

| 地区 | 参照先と対象 |
| --- | --- |
| 浦賀水道・中ノ瀬 | [第三管区の水路通報に基づく標識一覧](MARKS.md)の灯台・灯浮標・灯標。[航路周辺の図](https://www.nikkaibo.or.jp/pdf/R05_08.pdf#page=56)に掲載された[海しる](https://www.msil.go.jp/)の東京湾口の表示例を広域の参考としました。海しるの画像や航路データは収録していません。 |
| 横浜港 | [本牧・南本牧・大黒・山下・大さん橋の岸壁軸](src/bay-landmarks-data.js)、[横浜市の港湾施設案内](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/port_of_yokohama_top.html)。新港ふ頭客船ターミナルは地理院の建物外形を加工。 |
| 川崎港・鶴見 | [川崎市港湾局](https://www.city.kawasaki.jp/580/page/0000022057.html)の施設案内と東扇島・扇島の岸線。鶴見つばさ橋の寸法は[橋別資料](BRIDGES-JP.md)を参照。 |
| 東京港 | 大井・青海・晴海・豊洲は[岸壁軸](src/bay-landmarks-data.js)と収録海岸線。竹芝は[建物の位置と海岸線の照合](BAY-TRANSIT.md)、有明は[鉄道と駅の線形](docs/ariake-rail.md)を参照。 |
| 千葉港・船橋 | 中央・美浜・船橋の埠頭は[港湾資料と岸線](docs/scenery-tokyo.md)、駅区間は[国土数値情報](BAY-TRANSIT.md)。市原、葛南、袖ケ浦の標識も[灯火の資料](TOKYO-BAY-LANDMARKS.md)に従います。 |
| 木更津港・君津 | [千葉県港湾事務所の地区図・水深資料と日本製鉄の配置図](KISARAZU.md)。全天候岸壁の屋根は地理院の空中写真で外形を確認。通称の範囲と現地の岸壁前水深は未確認です。 |
| 富津 | [岸線と施設の位置](src/bay-landmarks-data.js)と[港湾資料](docs/harbour-east.md)。タンクや発電所の付属物の外観は推定です。 |
| 横須賀・久里浜 | 新港・平成・久里浜の岸壁軸、[地理院の外形と運航会社の案内に基づく旅客施設](BAY-TRANSIT.md)。港名の代表点は[港別の案内](docs/harbour-east.md)を参照。 |
| 金谷・館山方面 | [金谷港フェリーターミナルと駅](BAY-TRANSIT.md)、船形港の標識。収録した陸域の南限は北緯35度です。館山港の中心部や館山駅の立体表示は範囲外です。 |

### 加工したデータと利用条件

- [沿岸地表データ](data/bay-surfaces.json)は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) のデータを加工した独立の地理データベースです。[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) に従って同じリンクから再利用できます。配信は [OpenFreeMap](https://openfreemap.org/)、スキーマは [OpenMapTiles](https://openmaptiles.org/schema/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）です。ズーム14の258タイルから、岸線付近およそ775 mの地物を抽出し、約2.5 mの許容差で簡略化して174区画に収録しました。点は東経139.75度・北緯35.25度を原点とする平面上で東へ91,000 m/度、南へ111,000 m/度としてメートル単位に丸め、区画の左上からの差で格納します。地図上の道路幅と実測幅は一致しません。
- 国土地理院の[ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)と[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)を加工。[地理院タイルの利用条件](https://maps.gsi.go.jp/help/use.html)。国土交通省 [PLATEAU](https://www.mlit.go.jp/plateau/) の建物、[国土数値情報 鉄道2024年](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html)の駅区間・軌道を加工（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）。各棟・各駅の根拠は[座標表](BAY-TRANSIT.md)に記載しています。
- 港内の水深判定に使っていた [GEBCO 2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) は[利用条件](https://www.gebco.net/data-products/gridded-bathymetry-data/gebco-grid/terms-of-use)に従います。木更津港で格子の解像度が不足する範囲は[判定から除外](KISARAZU.md)しました。現況値は未確認です。

### 照合に限った資料

- [Overture Maps Buildings](https://docs.overturemaps.org/guides/buildings/) の2026-12-16.0版の17タイルで岸線近くの建物中心を照合しました。抽出した7,615件中3,629件は既存の建物中心から18 m以内でした。この比較では同一建物の特定はできません。抽出した座標や外形は収録していません。[データの利用条件](https://docs.overturemaps.org/attribution/)は出所ごとに異なります。
- [Google Open Buildings V3](https://sites.research.google/open-buildings/) の収録範囲に日本が含まれないため、東京湾の建物には使っていません。
- [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) は観音埼・富津沖・木更津・海ほたる・久里浜・横浜の標高の照合用です。標高格子を水深や橋の高さに転用していません。
- [ESAのSentinel-2Aによる東京湾](https://www.esa.int/ESA_Multimedia/Images/2018/03/Tokyo)のアクアラインの位置説明と[Landsatの東京湾の参照位置](https://landsat365.org/2017-061)を広域の照合に用いました。建物単位の位置決めには使っていません。衛星画像は東京湾の表示用データに取り込んでいません。資料の画像・図版の利用条件は各提供者に従います。
