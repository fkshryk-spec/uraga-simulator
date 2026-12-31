# 東京港・青海と有明の水際

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京港・青海と有明の水際
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

海から見た外観を模擬するための資料。座標は東経、北緯の順で、配置の基準点を示す。建物の正確な高さや係船位置、航行可能水域を示すものではない。実航海には使用不可。

## 東京国際クルーズターミナルと青海

| 対象 | 参照した資料と反映範囲 |
| --- | --- |
| 岸壁 | [東京都・施設概要](https://www.spt.metro.tokyo.lg.jp/tosei/hodohappyo/press/2020/08/14/documents/01_01.pdf) による公称延長430 m、幅30 m。[OSMの桟橋](https://www.openstreetmap.org/way/718029290) の海側両端 (139.7698724, 35.6183289) と (139.7721297, 35.6155487) で向きを決めた。連続する床版は約371 m。北西側の[離れた係船部](https://www.openstreetmap.org/way/1122081194) まで含めて表現した。 |
| ターミナルビル | [OSM建物外形](https://www.openstreetmap.org/way/890785379) から主棟中央を (139.771196, 35.617536)、主棟外形を約140 × 43 m とした。東京都の概要による4階建て、最高高さ35 m。[東京都財務局・都有施設だより第8号](https://www.zaimu.metro.tokyo.lg.jp/kouyu/toyu/tayori/tayori8/) の北東側に開く大屋根と送迎デッキ、[東京都港湾局](https://www.kouwan.metro.tokyo.lg.jp/kanko/cruise) の乗降橋2基、[施工者の解説](https://www.penta-ocean.co.jp/business/project/pj_story/2023/40.html) の鋼管杭と曲面屋根を参考にした。 |
| 連絡路・船着場 | OSMの[連絡道路](https://www.openstreetmap.org/way/1071577619)、[歩道橋](https://www.openstreetmap.org/way/1071577620)、[浮桟橋](https://www.openstreetmap.org/way/155164299) と[通路](https://www.openstreetmap.org/way/1124150329) の向きと幅を基に単純化した。青海側の桟橋は OSM way 1595179270、155164313、312878271、155164282、155164296、1123062258 を参照。 |
| 緑地 | OSMの[青海北ふ頭公園](https://www.openstreetmap.org/way/1116590466)、[東八潮緑道公園](https://www.openstreetmap.org/way/1116590465)、[隣接する樹林地](https://www.openstreetmap.org/way/246568689) を目安に植栽を配置した。 |

## 有明西運河

| 対象 | 参照した資料と反映範囲 |
| --- | --- |
| 有明西ふ頭公園 | [OSM公園境界](https://www.openstreetmap.org/way/577631884) の海沿い (139.7933744, 35.6282206) 〜 (139.7952023, 35.6259678)。[水際](https://www.openstreetmap.org/way/577631977) と[奥の園路](https://www.openstreetmap.org/way/577631993) に沿って遊歩道を配置。[東京港埠頭・公園案内](https://www.tptc.co.jp/park/02_05) にある中央の石柱群、隣接する多目的ふ頭を表現した。 |
| 有明客船ターミナル・有明船着場 | [OSMの建物](https://www.openstreetmap.org/way/149126697) の水際側中央付近 (139.792509, 35.629405)。[浮桟橋](https://www.openstreetmap.org/way/1120342643) の中央付近 (139.792143, 35.629140)。[東京都港湾局・船着場案内](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/38686_waterbus_map)、[東京港埠頭・案内図](https://www.tptc.co.jp/cms/terminal/file/file2024/takeshiba_syuun/20240401kiyaku.pdf#page=18) で周辺との位置関係を参照した。 |
| 護岸 | 本体が収録する OpenStreetMap 由来の海岸線 `data/coast.json` に合わせ、対岸を含めて折れ点で区切った。 |
| 歩行者動線 | 船着場と水辺を結ぶ[通路](https://www.openstreetmap.org/way/1123647491) と陸側の[歩道橋](https://www.openstreetmap.org/way/1127507756) を参照した。幅と段差は推定。 |

## 利用条件と精度

© OpenStreetMap contributors。地物の平面位置と輪郭を Overpass API で取得し、シミュレーターのメートル座標に投影して簡略化した。これらの地理データは [ODbL 1.0](https://www.openstreetmap.org/copyright) に従う。位置の再利用時は帰属を表示し、改変したデータベースを配布する場合も同条件を適用する。

東京都、東京港埠頭、施工者の資料は施設の寸法や外観上の特徴を確認するために参照した。各掲載元の画像・図面・文章の転載は行っていない。航空写真や衛星画像をテクスチャに使用していない。

岸壁の天端高、建物の細部や色、屋根の曲率、乗降橋の位置、杭・防舷材・係船柱・街灯・植栽の個数と間隔、石柱の配置は景観用の推定。位置が確認できた建物のみを追加した。追加した構造物は表示専用で、海図・水深・衝突判定は変更していない。
