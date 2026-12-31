# 海図表示専用の水深格子

> **対象**　航法・水深・標識・橋 ／ 海図表示専用の水深格子
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

公開の地形モデルを港や島の付近で切り出した、シミュレーター用の概略図です。実航海には使用できません。船の通航判定、喫水判定、水先、航法、船底余裕には使いません。

| 対象 | 元データと利用条件 | 処理 |
| --- | --- | --- |
| ハバナ、マリエル、マイアミ、ポート・エバーグレーズの港口周辺 | NOAA National Centers for Environmental Information (2022), [ETOPO 2022 15 Arc-Second Global Relief Model](https://doi.org/10.25921/fd45-gt74), N30W090。2026年12月28日取得。[NOAAの配布条件](https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ngdc.mgg.dem%3Aetopo_2022/html)はCC0 1.0 | EGM2008基準の海底標高を読み、負の値を深さに変換して整数メートルに丸めました。 |
| その他の追加格子 | GEBCO Bathymetric Compilation Group 2026 (2026), [The GEBCO_2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa), NERC EDS British Oceanographic Data Centre NOC。[利用条件](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use)により無償、加工・再配布可。要出典。GEBCO、IHO、IOCの公認を受けたものではありません。 | 平均海面を想定した整数標高の負値を水深に変換しました。一部に異なる基準面を含みます。 |
| 補間の除外領域 | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の加工部分は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。島のコースでは既存の地形に [国土地理院](https://maps.gsi.go.jp/development/demtile.html) ・[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) の加工部分も含まれます。 | 既存の海岸線を使い、陸地上と海岸線をまたぐ補間セルを除外しています。 |

いずれも経緯度15秒間隔です。南北約460 m、東西は緯度により変わります。格子間隔は精度を保証しません。測量・補間・推定を含み、海図基準面の測深値とは異なります。港内の浚渫、浅所、小島、細い水路は判別できない場合があります。ハバナ湾奥を含む欠測域や格子間の空白を、航行判定用の補正水深で埋めることはしません。ホーチミン港、コルカタ港では使用可能な補間セルがなく、追加格子を作成していません。

各ファイルの `grids` は独立した領域です。`lon0,lat0` は南西の標本点の中心で、`values` は東へ進み、次の行は北へ進みます。深さは下向き正、陸地・水面・欠測は `null` です。4隅がすべて海底のセルのうち `mixed` に含まれる南西点の索引は補間から除きます。

再生成には Python 3.10 以降と Pillow、未取得分には curl を使用します。既存の各海域ファイルと同じ版を使い、プロジェクトのルートから `python scripts/chart-depth.py --cache CACHE_DIR --fetch` を実行します。元の格子は公開物と別のキャッシュに保存します。取得済みなら `--fetch` を外すとオフラインで再生成できます。
