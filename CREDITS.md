# 浦賀水道シミュレーターのデータ出典と利用条件

> **対象**　地形・建物・設備・資料 ／ 浦賀水道シミュレーターのデータ出典と利用条件
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[東京湾沿岸の港別資料、地表データの出所と利用条件、橋の高さ、船の模型、分画式の出典](BAY-DETAIL.md)

[青森・函館・新潟・舞鶴・仙台・大洗の港内、参考線、灯火、建物データの出典と推定範囲](JAPAN-PORTS.md)

[ニューヨーク港・ロッテルダム港・シンガポール海峡・ジブチ港の航路、灯火、地形、港湾設備、ばら積み船と推定の範囲](HARBOURS.md)

[ダーウィン港・ケアンズ港の航路、標識、潮位予測と免責、衛星画像、港湾設備の出典と推定範囲](AUSTRALIA.md)

本作は操船を体験するためのシミュレーターです。**実際の航海、接岸、海上の安全判断には使用できません。** 海岸線、航路、灯火、水深、潮流、船の動きには省略や推定が含まれます。各機関・事業者による認定や推奨を受けたものではありません。

以下の利用条件は、それぞれのデータやライブラリに適用されます。編集・加工はシミュレーターの制作者が行いました。

## 地形・空中写真・建物

[43港の市街地に追加した建物の出典・高さの根拠・集計](WATERFRONT-SOURCES.md)

| 対象 | 出典と加工内容 |
| --- | --- |
| 東京湾の海岸線、水域、地名、フェリー経路 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[Overpass API](https://overpass-api.de/) で取得した海岸線・水域を切り出して簡略化し、[東京湾フェリーの経路](https://www.openstreetmap.org/way/369529590)は両端を短縮しました。 |
| 紀伊水道、大阪湾、瀬戸内海、関門周辺の陸域 | 国土交通省 [国土数値情報「行政区域データ」2025年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）を結合・簡略化し、陸域判定と描画に使用しました。 |
| 地形と沿岸の写真 | 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)の[標高タイル](https://maps.gsi.go.jp/development/demtile.html)を補間・間引きして地形を作成しました。浦賀水道、横須賀、呉、関門は「全国最新写真（シームレス）」を切り出し、結合・圧縮して地表に表示します。浦賀の沿岸ではズーム14の168タイルを再投影し、横須賀のズーム16の画像と重ねています。撮影時期は場所ごとに異なり、高さを強調した地形と色調・表面の細部には推定を含みます。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) |
| 沿岸の建物、橋の位置 | 国土地理院 [最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)と[地理院地図Vector](https://github.com/gsi-cyberjapan/gsimaps-vector-experiment)を加工しました。高さがない建物では種類や面積から推定しています。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)を参照してください。 |
| 東京湾岸の建物 | 国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/) の3D都市モデルを基にした [indigo-lab / plateau-lod2-mvt](https://github.com/indigo-lab/plateau-lod2-mvt)（東京都23区）と [shiwaku / plateau-lod1-bldg-pmtiles](https://github.com/shiwaku/plateau-lod1-bldg-pmtiles)（横須賀・横浜・川崎）から外形と高さを抽出し、簡略化しました。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) |
| 呉・門司の建物 | 国土交通省 PLATEAU 3D都市モデルの[呉市](https://www.geospatial.jp/ckan/dataset/plateau-34202-kure-shi-2020)・[北九州市](https://www.geospatial.jp/ckan/dataset/plateau-40100-kitakyushu-shi-2020)（2020年度）から沿岸の建物を抽出し、外形を簡略化して高さを付けました。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) |

OpenStreetMap 由来の加工データには [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用されます。対象には `data/coast.json`、`data/places.json`、`data/ferry.json` の経路、`data/terrain.json` の海岸線に由来する部分、`data/depth.json` の東京湾の陸域除外情報が含まれます。

## 水深・潮位・潮流

- **水深**　GEBCO Bathymetric Compilation Group 2026 (2026). [The GEBCO_2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa). [Source Cooperative 配布版](https://source.coop/ausantarctic/gebco)の15秒角格子から対象海域を抽出し、符号を変換して陸域を除外・補間しました。格子は平均海面を公称基準としています。[GEBCO の利用条件と免責事項](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid)が適用されます。GEBCO・IHO・IOC による本作の認定・推奨はありません。
- **港内の水路**　[横須賀市の港湾図](https://www.city.yokosuka.kanagawa.jp/5810/minato/panhu/documents/2025-map.pdf)、[東京都港湾局の資料](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_9)、[東京港湾事務所の晴海地区の資料](https://www.pa.ktr.mlit.go.jp/tokyo/facility/harumi.html)などを参考に、演習用に水路の幅・深さ・勾配を推定しました。
- **通航用の想定水深**　ゲーム内の航路、港内、出入口、錨地では、潮位補正後の水深を最低10.5 mかつ喫水＋1 m以上としました。横須賀港の消磁装置周辺も対象です。補正値と範囲は創作で、実在の港の可航水域や水深を保証しません。
- **船の外観**　[米海軍の教材（図8-10）](https://media.defense.gov/2014/Feb/21/2002655437/-1/-1/1/140221-N-ZZ182-5355.pdf#page=7)と[ペリー艦隊の31星旗に関する米海軍歴史遺産司令部の解説](https://www.history.navy.mil/content/history/nhhc/about-us/leadership/director/directors-corner/h-grams/h-gram-053/h-053-2.html)を参考にしました。黒船の旗の位置・星の配列は推定です。空母の艦載機と駐機位置は創作です。
- **潮位**　気象庁 [潮位表](https://www.data.jma.go.jp/kaiyou/db/tide/suisan/)と[2026年](https://www.data.jma.go.jp/kaiyou/db/tide/suisan/station2026.php)・[2027年](https://www.data.jma.go.jp/kaiyou/db/tide/suisan/station2027.php)の掲載地点一覧を加工し、天文潮位を時間・位置に応じて補間しました。[気象庁の利用規約](https://www.jma.go.jp/jma/kishou/info/coment.html)
- **海峡の潮流**　海上保安庁の[第五管区](https://www1.kaiho.mlit.go.jp/KAN5/tyouryuu/tyouryuu.html)、[第六管区・来島海峡](https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/forecast/kurushima2026.txt)、[第七管区・早鞆瀬戸](https://www1.kaiho.mlit.go.jp/KAN7/kaisyo/stream_hayatomo1.html)の推算資料を加工し、演習用に流向・流速を近似しました。
- **表層流**　Generated using E.U. Copernicus Marine Service Information, [Global Ocean Physics Analysis and Forecast](https://doi.org/10.48670/moi-00016). [Copernicus Marine の SMOC](https://data.marine.copernicus.eu/product/GLOBAL_ANALYSISFORECAST_PHY_001_024/description) を Open-Meteo 経由で取得し、対象格子の抽出、単位変換、ベクトル補間を行いました。

## 気象と外部サービス

[Weather data by Open-Meteo.com](https://open-meteo.com/) — [予報](https://open-meteo.com/en/docs)、[過去気象](https://open-meteo.com/en/docs/historical-weather-api)、[海洋予報](https://open-meteo.com/en/docs/marine-weather-api)を利用します。気象・海況データは地点と時刻を選んで抽出・整形し、一部を補間しています。[データの利用条件](https://open-meteo.com/en/licence)は [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) です。無償 API は非商用向けで、[サービス利用規約](https://open-meteo.com/en/terms)に呼び出し回数の制限があります。

オンラインでの AIS 取得には [Open Waters AIS](https://openwaters.io/ais/) を利用します。初期配置に用いた船位と、開始後のシミュレーションによる船の動きは異なります。提供元ごとに[表示・保存・再配布の条件](https://openwaters.io/ais/faq/license/)が異なります。

- AISHub のデータを表示する場合　Data: [AISHub contributors](https://www.aishub.net/). [利用条件](https://www.aishub.net/terms)により、生の船位や過去の航跡を第三者に再配布することはできません。
- ボランティア受信網のデータを表示する場合　Contains information from the [Open Waters AIS volunteer database](https://openwaters.io/ais/), available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## 航路・標識・船舶の参考資料

- 航路の範囲や練習経路は、[海上交通安全法施行令](https://laws.e-gov.go.jp/law/348CO0000000005)、[東京湾海上交通センター利用の手引き](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf)、[関門海峡海上交通センターの案内](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf)などを参照しました。国土交通省 [国土数値情報「航路」1984年版](https://nlftp.mlit.go.jp/ksj/gmlold/datalist/gmlold_KsjTmplt-C20.html)は過去の航路との比較に用いています。
- 標識・導灯・錨地は[第三管区水路通報](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2018/pdffile/201806.pdf#page=4)、[海上保安庁の灯台表追補](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-04txt.pdf)、[米国 NGA の灯台表](https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view#page=149)、[横浜海上保安部の錨地資料](https://www.kaiho.mlit.go.jp/03kanku/yokohama/koko/202505anchorage.pdf)などを参照しました。座標の変換や灯火表現の簡略化を行っています。
- 船体は公表諸元、[東京湾フェリーの船体紹介](https://www.tokyowanferry.com/guide/hull/)、[東海汽船の高速ジェット船紹介](https://www.tokaikisen.co.jp/ourship/jetship/)などを参考にモデル化しました。船種別の参照先は `data/ship-sources.json` に記載しています。
- 空の明るさは [NOAA の太陽位置計算](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)を参考にしています。汽笛とラッパの模擬信号はブラウザー内で合成します。

## 国内・海外の港の近景

- 国内では[国土地理院・全国最新写真（シームレス）](https://maps.gsi.go.jp/development/ichiran.html)の空中写真を切り抜き、色と陰影を加工しています。横須賀、浦賀、呉、関門では収録済みの画像も使用します。
- 海外と遠景に [EOxCloudless by EOX IT Services GmbH](https://cloudless.eox.at/) (Contains modified Copernicus Sentinel data 2016, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) を使用。2016年版の色調と海岸線を加工します。撮影後の埋め立てや工事が反映されない場合があります。衛星タイルは表示範囲に応じて配信元から取得します。[ダーウィン港とケアンズ港](AUSTRALIA.md)は、同じ2016年版を切り出し、結合・再投影・縮小した広域画像も各港のデータに1枚ずつ収録しています。
- 国内の建物は[収録済みの建物データ](PLATEAU.md)を優先します。一部の沿岸で国土交通省 Project PLATEAU、Pacific Spatial Solutions、shiwaku による[2023年度全国建築物モデルの加工データ](https://github.com/shiwaku/mlit-plateau-bldg-pmtiles)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）の LOD0 外形と高さを抽出・簡略化しました。高さが欠ける場合は算出値または仮の8 mを用います。
- 建物・産業用地・港湾の地物は [OpenFreeMap](https://openfreemap.org/) · © [OpenMapTiles](https://openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（[ODbL](https://opendatacommons.org/licenses/odbl/1-0/)）。地形の標高は地理院または [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) の既存データです。
- 建物高、壁面・屋根の色、影、岸壁の形、クレーン・コンテナ列・倉庫・タンクなどの寸法と配置は推定を含みます。商業港の周辺や産業区域で、海岸線の直線部分に沿って生成しています。港湾設備の実在や利用可否を示す資料には使えません。

## 描画ライブラリ

[Three.js r180](https://github.com/mrdoob/three.js/tree/r180)　Copyright © 2010–2025 three.js authors. [MIT License](THREE-LICENSE.txt) の著作権表示と許諾文を同梱しています。

## 浦賀水道の船型別簡略表示・第二海堡・観音埼

- 地理院タイル（国土地理院）を加工。[標高タイル DEM1A・DEM5A](https://maps.gsi.go.jp/development/ichiran.html) を観音埼の描画用地盤に補間。
- © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [Zanaga et al. (2022), ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）を樹林域の推定に加工。地盤とともに data/cape-relief.json に収録。
- 第二海堡の岸線は © OpenStreetMap contributors。国土交通省関東地方整備局・東京湾口航路事務所の公表資料を形状照合に使用。点群・CAD・原図の同梱なし。新規の船型別中遠景は既存の自作GLBから生成。
- [加工内容・収録先・照合資料・適用条件](VISUAL-SOURCES.md)。各データの権利と利用条件を維持し、個別ライセンスのある素材はMIT対象外。

## 種子島南東岸
地理院タイル（国土地理院）を加工。[標高タイル DEM5A](https://maps.gsi.go.jp/development/ichiran.html) から描画用地形を作成。国土地理院の空中写真、宇宙航空研究開発機構（JAXA）・日本宇宙少年団の公開資料を外観の照合に使用。模型の形や配置には推定を含む。写真・図版は配布していない。[出典・加工内容と適用条件](VISUAL-SOURCES.md)。

## 沿岸地形と船影　2027年1月2日

国土地理院 [基盤地図情報に基づく標高タイル](https://maps.gsi.go.jp/development/ichiran.html)（DEM5A、DEM10B）を加工して吉信崎の地形を作成。マタンサスの灯台位置は [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL）を参照。調達資料・施設写真は形状や年代の照合用で、図版・写真・録音は収録していません。[対象と加工内容](VISUAL-SOURCES.md)を参照してください。護衛艦197m級は公表諸元に基づく独自模型で、艤装と運動特性は推定です。

## ジェットフォイルの走行音

ジェットフォイル走行音提供：[VENUS003（@Saphir_AIRLINES）](https://x.com/Saphir_AIRLINES) さん。艇走・翼走・着水の貴重な録音をご提供いただき、ありがとうございます。

Copyright (c) 2026 VENUS003. [MIT License](LICENSE). 2027年1月2日受領。ご本人の許諾に基づき、抜粋、帯域・音量の調整、ループ又はフェード処理と符号化を行いました。対象は `assets/audio/` と `docs/audio/` の `foil-hull.mp3`、`foil-flight.mp3`、`foil-landing.mp3` です。改変・商用利用・再配布に際しては著作権表示とライセンス表示を残してください。

## 港と沿岸地形の更新（2027年1月2日）

- 青森・函館・ホニアラの街区は [OpenFreeMap](https://openfreemap.org/) · © [OpenMapTiles](https://openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の20261227_080001_ptを使用。建物の選択・外形と高さの近似、道路と土地利用の簡略化を行い、`data/aomori.json`、`data/hakodate.json`、`data/honiara.json` に収録。OSM由来の加工データベースは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 。商用利用・加工・再配布時は帰属表示や継承等の条件に従ってください。
- クダコ島周辺は国土地理院の[標高タイル DEM10B](https://maps.gsi.go.jp/development/demtile.html)と[最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)を加工して作成。標高を再標本化し一部に推定の灯台基盤を設け、建物を簡略化しました。収録先は `data/west-coast.json` と `data/west-buildings.json`。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) に従い、利用・加工・再配布時に出典と加工を表示してください。
- 上記の地理資料は同日取得、各地点の測量年は未確認。加工した地理データを含む配信用の地域別ファイルにも当該条件が適用されます。
- 西日本の追加灯台周辺も同じ国土地理院標高タイルを再標本化。基礎の平場は推定で、灯高を地表高に流用していません。遠洋版クダコ島は国土交通省[国土数値情報・行政区域データ2025年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）を簡略化した近海版輪郭を再量子化して `assets/north/jp.gz` の該当1島に使用し、上記標高と組み合わせた描画地形を `data/kudako-inset.json` に収録。他の海岸線・標高データには [従来の個別の条件](NORTH-LAND.md) が適用されます。

### 西日本の地形・局地流と横浜の岸辺（2027-01-02）

- 国土地理院 [標高タイル DEM5A・DEM10B](https://maps.gsi.go.jp/development/demtile.html) を加工し、西日本の灯標付近の描画用地形に使用（data/west-coast.json、測量年は地点別に未確認）。[最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap) は照合のみ。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) に従う。支持部は既存の灯標情報からの推定。
- 海上保安庁 [潮汐表第1巻・平成29年及び30年修正版 pp.409–410](https://www1.kaiho.mlit.go.jp/KAN1/tuho/2017/tide_rp0412.pdf#page=13) の地点別の差と流向を参考に、既存の Open-Meteo / Copernicus Marine SMOC と [六管区の推算](https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/tidalc_forecast.html) を加工したゲーム用推定（src/seto-streams.js）。範囲と制約は [STRAIT-ESTIMATES.md](STRAIT-ESTIMATES.md) を参照。
- 海上保安庁 [来島西口の指定経路](https://www.kaiho.mlit.go.jp/06kanku/safety/kurushima-keiroshitei.html)・[2024年26号279項](https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2024/2426.pdf#page=4) は照合用。模擬船の線は独自設定。横浜市 [新港ふ頭](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/sinko.html)・[みなとみらい21](https://ymm21.jp/database/post_55-3/) の説明を参考に、護岸・園路等を独自に推定生成。原図・写真の収録なし。原資料の権利は各提供者に帰属。

### 海峡の表層流と灯火の照合　2027-01-02

- [Open-Meteo Marine](https://open-meteo.com/en/docs/marine-weather-api)・[Copernicus Marine SMOC](https://doi.org/10.48670/moi-00016) を加工。Generated using E.U. Copernicus Marine Service Information. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。商用利用・改変・再配布は帰属と変更表示等を条件に可能。2026年12月～2027年1月の12格子を成分に変換した data/passage-currents.json が対象。データと[APIの条件](https://open-meteo.com/en/terms)は別であり、起動時の外部API呼び出しは追加していない。[時系列と範囲](STRAIT-ESTIMATES.md)。
- [海上衝突予防法第21条](https://laws.e-gov.go.jp/law/352AC0000000062)、[輸送機の色](https://www.law.cornell.edu/cfr/text/14/25.1385)・[角度](https://www.law.cornell.edu/cfr/text/14/25.1387)、[回転翼機の色](https://www.law.cornell.edu/cfr/text/14/29.1385)・[角度](https://www.law.cornell.edu/cfr/text/14/29.1387) は照合のみ。発光表現・寸法・灯具取付位置は独自の模擬。
- 和歌山北港の護岸と離れ防波堤は国土交通省[国土数値情報・行政区域データ2025年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）を加工した同梱西日本岸線の一部を抽出し data/wakayama-shore.json に収録。地理院地図と航空写真は位置の照合のみ。

## パナマ運河の従来閘門

[地理データ、閘門の設計資料、操作棟の写真と利用範囲](PANAMA.md) にまとめました。写真の複製や加工画像の収録はありません。湖と運河の地理データは © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、ODbL 1.0 です。

## 原油タンカーの特別編とピンネス（2027年1月2日）

### 船体と航程

- 原油タンカーとピンネスは独自の立体モデルです。船体、塗装、艤装や動きには推定を含みます。船名・会社の標章・第三者の模型データや写真は含みません。プログラムのMITライセンスとは別に、下記のデータごとに原提供者の条件が適用されます。
- 西岸の地理は [NGA Pub.172](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub172bk.pdf&type=view#page=117)、ハニシュ・バブ・エル・マンデブの分離通航方式は [IMO MSC 76/23/Add.1 附属書10](https://www.dimar.mil.co/sites/default/files/informes/Informe%2076%20Periodo%20de%20Sesiones.PDF#page=209)、アデン湾の国際推奨航路は [IMO SN.1/Circ.281](https://wwwcdn.imo.org/localresources/en/OurWork/Security/Documents/SN.1-Circ.281.pdf#page=3) を参照。ゲームでは東航側と西航側の間にある緩衝帯を示しています。
- 東岸は [ラス・タヌラの精製施設](https://saudipedia.com/en/ras-tannurah-refinery)、[原油輸送路の概要](https://www.eia.gov/international/content/analysis/special_topics/world_oil_transit_chokepoints/wotc.pdf)、[ロンボク海峡の経路指定資料](https://ppid.dephub.go.id/fileupload/informasi-berkala/20250223013320.20200729115236.KM_129_TAHUN_2020_TENTANG_PENETAPAN_SISTEM_RUTE_DI_SELAT_LOMBOK.pdf#page=8) を参考にしました。マラッカ・シンガポール海峡は [Singapore Port Information](https://www.mpa.gov.sg/who-we-are/newsroom-resources/publications/singapore-port-information) を参照。両航海の通過点は海岸形状に合わせたゲーム用の推定です。海図、実船の航跡や運航計画の転載はありません。
- 出航時の初期配置、外部受信できない場合の補完は [遠洋航海](OCEAN.md) を参照。海岸・海陸判定は [GSHHG等の出典と加工条件](NORTH-LAND.md) を参照。
- 9.3 mピンネスの2本のマストと4枚の帆は [日本航海学会誌17巻、62頁](https://www.jstage.jst.go.jp/article/jina/17/0/17_KJ00004747353/_pdf#page=2) の1957年の記録を基礎にしました。現代の例は [東京海洋大学『拓海』43号、27頁](https://www.kaiyodai.ac.jp/overview/upload-file/ac7dddc85d4ea8006d7699db9570785859121079.pdf#page=27) を参照。帆の平面積は計44.90 m²。乗員16人の役割分担、船体の細部、帆の断面、漕走時の動きと性能はゲーム用の推定です。

ヤンブーの原油桟橋と沿岸は [港湾資料 §1.5](https://www.aramco.com/-/media/downloads/working-with-us/ports-and-terminals-july-2025/10--yanbu-industrial-port-compressed.pdf#page=4)、Saudipedia の[工業港の航空写真](https://saudipedia.com/en/what-is-the-handling-capacity-of-king-fahd-industrial-port-in-yanbu)、[製油所](https://saudipedia.com/en/yanbu-refinery)、[紅海沿岸平野](https://saudipedia.com/en/red-sea-plains)を参考に独自作図。配置と寸法はゲーム用の推定。写真の転載なし。

### 遠洋ホルムズ海峡とUAE東岸の景観

海岸線、建物外形と一部の階数、住宅地、護岸・桟橋の原データは [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[Overpass API](https://overpass-api.de/)で取得し、表示用に簡略化しました。加工データ `musandam.bin.gz` は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。標高は [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Mapzen Skadi を使用しています。SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data courtesy of the National Oceanic and Atmospheric Administration. [標高配布元の帰属表示](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

ホルムズ海峡の岩島6か所は、英国図書館所蔵の1932年版 [Persian Gulf Pilot p.92](https://www.qdl.qa/en/archive/81055/vdc_100023623198.0x000096) と [p.93](https://www.qdl.qa/en/archive/81055/vdc_100023623198.0x000097) の記載高と地貌を参照して補正。フジャイラのモスクは [The National の取材記事](https://www.thenationalnews.com/uae/fujairah-mosque-worthy-of-sheikh-zayed-s-great-name-1.641009) に記載された尖塔の本数と高さを参照しました。地層の見え方、建築の細部、低層街区の密度と未確認の建物高は海上視点向けの推定です。参照写真や地図画像は収録していません。本データは映像表示専用で、実際の海図・航行資料には使用できません。

### 紅海からアデン湾への航海における陸上地形

このモジュールはゲームの陸上景観専用です。操船・航法、衝突判定、警報、速度制限、海図、海面は既存のデータと計算を使います。実際の航海、測量、潮位・水深の判断には使えません。施設の配置は別の描画モジュールが担当します。

#### 画面に使用した資料

- produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

[Copernicus DEM の利用条件](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)および[AWS Open Data](https://registry.opendata.aws/copernicus-dem/)、[配布データ仕様](https://copernicus-dem-30m.s3.amazonaws.com/readme.html)を参照。Copernicus Digital Elevation Model (DEM) was accessed on 2027-01-02 from https://registry.opendata.aws/copernicus-dem. 約30mの地表面標高から稜線、谷底、勾配、陰影を抽出し、海岸の三角形メッシュに加工しました。建物や植生の高さを含み得る地表面モデルです。

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium

[Zanaga et al. (2022) ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221) を[ESAの指定表示と配布条件](https://esa-worldcover.org/en/data-access)に従い、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) で使用。土地被覆分類の永久水面との境界を抽出し、孤立画素の整理、輪郭の簡略化、分割、三角形化を行いました。植生・市街地・裸地の割合も着色の参考にしました。現地の岸線は潮位、時期、干潟・浅瀬の分類により異なります。

#### 色と地形を検討した際の参考資料

- [米国スミソニアン協会の Hanish 火山資料](https://volcano.si.edu/volcano.cfm?vn=221022)で、ハニシュの火山錐が連なる稜線、玄武岩類と溶岩の分布の特徴を参照。
- [NASA/JPL ASTER の海峡解説](https://asterweb.jpl.nasa.gov/gallery-detail.asp?name=strait)および[NASA のジブチと紅海南部](https://science.nasa.gov/earth/earth-observatory/djibouti-and-the-southern-red-sea-85400/)で海峡と島々の位置関係を照合。
- [ヤンブーの地質研究](https://jksus.org/microtremor-measurements-in-yanbu-city-of-western-saudi-arabia-a-tool-for-seismic-microzonation/)と[紅海沿岸の地形概説](https://faculty.ksu.edu.sa/sites/default/files/seismic_hazard_assessment_for_yanbu_metropolitan_area_western_saudi_arabia.pdf)を、海岸平野の砂や堆積物を表す配色の参考に使用。

配色、岩の割れ目、砂地、波打ち際の明暗、小さな岩の補間高さはゲーム用の推定です。研究資料の図版・画像や衛星画像、標高ラスタ本体は収録していません。既存のゲームに含まれる GSHHG の海岸は独立した比較検査のみに使い、本モジュールの地形へ転載していません。提供元はゲームの内容や経路設定を承認していません。
