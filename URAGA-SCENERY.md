# 浦賀水道の沿岸景観

> **対象**　浦賀水道・横須賀・東京湾 ／ 浦賀水道の沿岸景観
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

## 建物・岸壁と設備

この景観は操船シミュレーターの背景です。場所によって元資料の時期が異なります。接岸の可否や水深の判断を含め、実際の航海には使用できません。

| 対象 | 元資料と利用条件 | 加工と推定 |
| --- | --- | --- |
| 既存の沿岸建物 | 国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/) 横須賀市・横浜市・川崎市の2020年度の3D都市モデルを加工した [shiwaku / plateau-lod1-bldg-pmtiles](https://github.com/shiwaku/plateau-lod1-bldg-pmtiles)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）と国土地理院の[最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap) | 既存の外形と高さのデータをタイルごとに簡略化。外装、窓、屋上設備は推定です。 |
| 追加の建物外形 | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)） [Overpass API](https://overpass-api.de/) の2026年12月27日17時09分06秒 UTC 時点のデータ | 三浦半島側397棟と千葉県側649棟。全1,046棟の高さを推定しています。 |
| 岸壁候補とクレーン | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)）海岸線は2026年12月26日03時35分21秒、クレーンは翌27日17時11分06秒 UTC 時点 | 岸壁として扱う区間と設備は推定。クレーンは [way 1514348177](https://www.openstreetmap.org/way/1514348177) と [way 1514348180](https://www.openstreetmap.org/way/1514348180) の中心を使い、向き・形・色・寸法は推定しました。 |
| 屋根の色と地盤 | 国土地理院 [地理院タイルの全国最新写真（シームレス）・標高タイル](https://maps.gsi.go.jp/development/ichiran.html)を加工 | 写真の色に屋根の基調色を混ぜています。隣接する樹木や影の影響が残ります。傾斜地の基礎と擁壁は描画用の推定です。 |

### 加工手順

1. 三浦半島と房総半島の沿岸で OSM の建物外形を抽出し、既存建物と重なるものや水面にかかるものを除きました。面積と岸からの距離で選び、頂点を簡略化した後に陸地との重なりを再検査しています。
2. 8棟は階数に3.1 mを掛けて0.6 mを加えました。残る1,038棟は建築面積300 m²以下で5.8 m、300 m²超で8.1 m、1,000 m²超で10.8 mを基準に、地物ごとに0～1 mを加えました。
3. 横須賀、久里浜、金谷、富津などで67 m以上の直線的な岸線から陸と海の向きを確認し、255区間を岸壁の候補としました。表示時に地形の高さと距離で絞ります。防舷材、係船柱、はしご、塗装は景観用です。
4. 建物の外形と表示地形が交差する位置で地盤の高低差を求め、床を水平にし、下り斜面側に擁壁を描きます。急斜面では擁壁が高く見えることがあります。クレーンの台座も同じ地形に合わせています。

加工済みの追加地図データ [建物](data/uraga-osm.json) と [岸壁候補・クレーン](data/uraga-front.json) は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。建物は [build-roofs.mjs](build-roofs.mjs) で既存の建物と別のタイルに分けます。岸壁とクレーンは [src/uraga-front.js](src/uraga-front.js) で視点の近くに表示します。
