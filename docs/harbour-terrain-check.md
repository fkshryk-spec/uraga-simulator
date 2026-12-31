# ハバナ湾と浦賀水道の海岸線・陸地標高の照合

> **対象**　地形・建物・設備・資料 ／ ハバナ湾と浦賀水道の海岸線・陸地標高の照合
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

公開データを使って、シミュレーターの陸と水面の境界、陸地の起伏を照合しました。いずれも景観の確認用です。衛星画像、判定マスク、照合先の標高ファイルは配布物に含めていません。

## 範囲と資料

範囲は WGS 84 の西端・南端を含み、東端・北端を除きます。

| 範囲 | Landsat Collection 2 Level-2 | Copernicus DEM |
|---|---|---|
| ハバナ湾口・市街地　西経82.380～82.325°、北緯23.125～23.160° | [Landsat 9　2025年3月20日](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC09_L2SP_016044_20250320_02_T1)　016/044 | [GLO-30　N23 W083](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N23_00_W083_00_DEM/Copernicus_DSM_COG_10_N23_00_W083_00_DEM.tif)　1秒角 |
| 浦賀水道周辺　東経139.650～139.910°、北緯35.180～35.310° | [Landsat 8　2025年9月2日](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LC08_L2SP_107035_20250902_02_T1)　107/035 | [GLO-90　N35 E139](https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_N35_00_E139_00_DEM/Copernicus_DSM_COG_30_N35_00_E139_00_DEM.tif)　3秒角 |

浦賀は同じ配布先の GLO-30 を取得できず、GLO-90 を使いました。上の DEM リンクは GeoTIFF の直接ダウンロードです。

## 岸線の照合

シミュレーターの陸地ポリゴンと、Landsat が水域と分類した画素の中心を突き合わせました。岸線近くでは一致率が下がります。30 m の画素に含まれる細い桟橋や護岸の角、潮位の違いは個別に判別できません。

| 対象 | 有効画素に対する一致数 | 岸線の両側約60 mに限った一致数 |
|---|---:|---:|
| ハバナ湾 | 23,858 / 24,230（98.46%） | 2,387 / 2,734（87.31%） |
| 浦賀水道 | 318,773 / 320,222（99.55%） | 8,628 / 9,626（89.63%） |

再現手順

1. [ハバナ](../data/cuba.json)と[浦賀](../data/coast.json)の `polygons` を使用。浦賀は経度を `139.75 + x/91000`、緯度を `35.25 - z/111000` で復元します。各ポリゴンの自己交差を修復し、表の範囲から四方へ0.005°拡張した矩形で切り出して結合します。
2. 観測ごとに Landsat の `QA_PIXEL` を開き、GeoTIFF の画素中心を使います。投影はハバナが EPSG:32617、浦賀が EPSG:32654。対象画素はそれぞれ24,262、379,023です。[USGSのビット定義](https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands)に従い、ビット0～5のいずれかが立つ画素（欠測、雲、その周囲、巻雲、雲影、雪氷）を除外し、ビット7で水域を判定します。
3. 画素中心が陸地内かどうかと水域判定を比較し、陸同士・水同士を一致と数えます。岸線付近の集計は UTM 上の陸地を60 m拡張した領域から60 m縮小した領域を除いた範囲です。

## 陸地標高の照合

岸線から約60 m以上内側の点で、収録標高と Copernicus の最寄り格子の値を比較しました。標高差の絶対値について、半分の点が中央値以下、9割の点が90パーセンタイル以下です。

| 対象 | 点数 | 標高差の絶対値の中央値 | 90パーセンタイル |
|---|---:|---:|---:|
| ハバナ湾 | 13,584 | 1.69 m | 4.51 m |
| 浦賀水道 | 5,362 | 3.69 m | 14.33 m |

ハバナは[収録格子](../data/havana-relief.json)の `bytes` を Base64 から符号なし8ビットに戻し、[収録手順](../scripts/havana-relief.mjs)の N23 W083 の座標で比較しました。海際の[描画時補正](../src/havana-terrain.js)を適用する前の値です。浦賀は[地形メッシュ](../data/terrain.json)の `positions` を x・高さ・z の順に読み、重複する三つ組を除いています。

Copernicus は樹冠や屋根を含む地表面の高さです。測定時期、標高基準、格子間隔、標高の丸め方の差も含みます。表の値は資料間の差であり、実地測量に対する精度や岸壁の高さを保証しません。水深、船底余裕、通航可否はこの方法では確認できません。実航海には使用できません。

## 出典と利用条件

- 米国地質調査所 EROS Center [Landsat 8–9 Collection 2 Level-2](https://doi.org/10.5066/P9OGBGM6)。[USGS の引用案内](https://www.usgs.gov/media/images/landsat-product-citation-screenshot)に基づき出典を記載。パブリックドメイン。取得窓口は [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2) です。
- [Copernicus DEM](https://doi.org/10.5270/ESA-c5d3d65) の GLO-30、GLO-90。無償ライセンスで、[提供元の利用条件・出典表示](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)に従います。[AWS の配布案内](https://registry.opendata.aws/copernicus-dem/)。
- Copernicus WorldDEM-30 / WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved
- 海岸線は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。ハバナの既存の地形については[景観資料](scenery-havana.md)を参照してください。
