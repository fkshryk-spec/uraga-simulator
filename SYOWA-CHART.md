# 昭和基地周辺の海図

> **対象**　航法・水深・標識・橋 ／ 昭和基地周辺の海図
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

「航海図」を開き、下端の地点選択から「昭和基地周辺」「リュツォ・ホルム湾東部」「しるべ島」「弁天島」に移動できます。島名は標準表示・全表示で確認できます。

## 海底地形

水深と等深線は海図表示専用の推定です。実測点、実船の船底余裕、海氷の厚さを示すものではありません。実航海には使用できません。

- [GEBCO Bathymetric Compilation Group 2026, The GEBCO_2026 Grid, NERC EDS British Oceanographic Data Centre NOC](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) の格子を、[豪州南極局の公開ミラー](https://source.coop/ausantarctic/gebco) から範囲取得しました。地表・氷表面版を使い、氷床下の基盤標高は水深に置き換えていません。[GEBCOの利用条件](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use) ではグリッドはパブリックドメインです。以下の切り出しと表示は独自加工です。
- [GEBCOの仕様](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid) に従い、15秒角の格子中心で標高を扱います。南緯69度では東西約167 m、南北約465 mです。原資料は測深と補間等を含む地形モデルで、基準は原則平均海面です。個々の格子についてデータ種別を示す TID は未収録です。すべての値を推定扱いとします。
- 東経39.15〜39.72度、南緯68.77〜69.105度を囲む139列×82行を切り出しました。非負の標高と無効値は欠測です。陸地上と海岸線を横切る補間区画を除き、有効な四隅の間だけを双線形補間します。補間対象は10,611区画です。収録範囲外や沿岸の欠測は灰色となります。航行判定への流用はしていません。
- [生成スクリプト](scripts/chart-depth.py) の `syowa` を使い、[海図用のデータ](data/chart-depth/syowa.json) を出力します。海図を開いたときに読み込む別ファイルです。

## 島名と位置の扱い

島名の読みと英語表記を[国土地理院の南極地名資料](https://www.gsi.go.jp/common/000054629.pdf) で、座標を [SCAR Composite Gazetteer of Antarctica、豪州南極データセンター（AADC）収録の日本登録名一覧](https://data.aad.gov.au/aadc/gaz/place_names_near_place.cfm?country_id=392&lat=-69&lon=39.6666667&offset=1.0&place_name=Fuji+Kaitei-koku) で照合しました。日本の登録点は地図上の島の輪郭から数百メートルずれるため、**島名の表示位置は概略**です。ゲーム内で使う輪郭の内側に寄せています。

|地名|日本登録の緯度・経度|海図上の文字の基点|
|---|---|---|
|しるべ島、Sirube Island|南緯68°58.3′、東経39°34.8′|南緯68.970°、東経39.571°|
|弁天島、Benten Island|南緯69°02.4′、東経39°15.2′|南緯69.040°、東経39.2436°|

弁天島は [米国登録](https://data.aad.gov.au/aadc/gaz/display_name.cfm?gaz_id=122426) の南緯69°01′、東経39°13′と位置が異なります。収録した海岸線に近い日本登録を参照しました。名称は「地名」レイヤーだけに表示し、航路標識や針路変更点として登録していません。昭和基地の位置は[国立極地研究所](https://www.nipr.ac.jp/antarctic/jarestations/) を参照しています。

地名データは SCAR / AADC、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。表示用に表記と位置を調整しました。既存の海岸線と補間除外範囲には [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) のデータ（[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)）と [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) のデータ（パブリックドメイン）を使用しています。
