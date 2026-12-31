# 横須賀西側の海辺

> **対象**　浦賀水道・横須賀・東京湾 ／ 横須賀西側の海辺
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

追浜・夏島、船越・長浦、吾妻島、田浦、吉倉周辺の沿岸景観を、近付いた時に読む三つのBlenderモデルに分けた。建物本体は既存の[沿岸建物](PLATEAU-COAST.md)と[LOD2の屋根](data/kanagawa-lod2.md)を利用する。街並みや施設はゲーム上の表現で、実際の施設の用途・装備・所属・配備を示さない。実航海には使用できない。

| 読み込み区画 | 道路面 | 岸側舗装面 | 護岸区間 | 樹木 | 荷役・車両等の区画 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 追浜・夏島 oppama | 1,347 | 498 | 82 | 140 | 69 |
| 船越・長浦・吾妻島北側 funako | 2,848 | 291 | 63 | 291 | 15 |
| 田浦・吉倉・吾妻島南側 yoshikura | 1,696 | 227 | 43 | 243 | 小型桟橋 |

面数は地形三角形ごとに切り分けた後の入力面数。同じ道路が複数の面になる。舗装は陸上の三角形に合わせ、レールや路面標示は中心線から生成した。縮尺に対し過小な面は省略し、急斜面・トンネル・水面上の線を間引いた。各範囲内に近づくと対応区画を読み、離れると描画を止める。岸線、水深、衝突判定はこの景観のために変更していない。

## 参照資料・利用条件

- 道路の輪郭は[3D都市モデル横須賀市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-14201-yokosuka-shi-2020)交通モデルのLOD1を加工。[PLATEAUカタログ](https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets)の `14201_yokosuka-shi_city_2020_citygml_7_op_tran_mvt_lod1` をズーム15で取得し、平面へ展開した。出典は国土交通省・横須賀市、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。
- 線路、駅部分、道路中心線は[国土地理院のベクトルタイル](https://maps.gsi.go.jp/development/ichiran.html)の `optimal_bvmap-v1`、RailCL・RdCLをズーム15で取得・加工。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。線路の本数、線路幅、駅のホーム・上屋、路面標示、車線数と高さは表現用の推定。
- 既存の岸線・建物の処理は[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL）および前掲の沿岸建物の出典に従う。公園の境界は[ヴェルニー公園](VERNY.md)参照。
- [観光航路のパンフレット](https://yokosuka-gunko.jp/assets/file/pamphlet.pdf#page=2)と[公開された港内の見学記録](https://dybrristol.exblog.jp/20754024/)は沿岸の景観把握に用いた。地図や写真を複製していない。

## 確認できていない点

ゲーム中の「港務隊桟橋」は、既存の岸線に含まれる小桟橋に合わせた推定表示。長さ約25 m、幅約7.5 mはゲームの岸線に由来する。実際の名称の対応、係留用途と寸法は未確認。渡り板、係船柱、防舷材、はしご、照明、甲板上の小物は推定した。護岸の高さ・材質、荷役機、資材、車両、樹種や位置も推定で、現況の調査結果を示さない。地形の標高差やデータ取得年の違いにより、駅や道路の端、角のつながりにずれが残り得る。

## 再生成

[scripts/funa_survey.py](scripts/funa_survey.py) に出力用フォルダーを指定し `--fetch --compile` で整形する。Pythonのmapbox-vector-tile、Shapely 2.1、NumPyを使用。[scripts/funa_blender.py](scripts/funa_blender.py) をBlender 4.5.9のバックグラウンドで実行し、`--` の後ろに同フォルダーを渡す。三つのGLBをMeshopt・gzip圧縮して[景観描画](src/verny.js)から遅延読み込みする。独自の立体とコードは本リポジトリのライセンスによる。