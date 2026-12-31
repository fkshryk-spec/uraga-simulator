# 世界地図の配色と地形データ

> **対象**　地形・建物・設備・資料 ／ 世界地図の配色と地形データ
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

地球儀で海底の起伏と陸の位置関係を見渡すための模式図です。水深には推定が含まれ、色や海岸線から水深、潮位、航行の可否を判断できません。実航海には使用できません。

## 出典と利用条件

| 使った資料 | 使用した情報と加工 |
| --- | --- |
| GEBCO Compilation Group (2025) [GEBCO 2025 Grid](https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29) | [GMT が平滑化した2分角データ](https://www.generic-mapping-tools.org/remote-datasets/earth-gebco.html)の全18タイルを結合。元の15秒角格子を縮小したもので、統合後は10,800×5,400点。標高と海底の傾斜から陰影を計算しました。[GEBCO の利用条件](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2025-grid)によるパブリックドメインの資料です。出典を明示し、公式性や推奨を示唆しない条件で使用しています。 |
| [Natural Earth 1:10m Physical Vectors](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) | 縮尺1,000万分の1の Land と Lakes を用い、湖を除いた陸域の割合を算出。小島や入り江が省略されることがあります。[利用条件](https://www.naturalearthdata.com/about/terms-of-use/)はパブリックドメインです。 |
| [NASA Goddard Space Flight Center, Blue Marble](https://science.nasa.gov/resource/blue-marble/)（Reto Stöckli、Robert Simmon） | [GMT の3分角格子](https://www.generic-mapping-tools.org/remote-datasets/earth-daynight.html)の色の比と明るさから森林、草地、乾燥地、雪の見え方を推定。標高、緯度も使い、各地の色を独自に作りました。植生の分類や季節の積雪は概略です。 |
| [NASA Earth Observatory, Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)（[Miguel Román、Joshua Stevens、Suomi NPP / VIIRS](https://science.nasa.gov/svs/black-marble-2016/)） | 3 km版の年合成データから暖色の明るい部分を抽出し、弱いにじみを加えました。都市以外の光が含まれることもあります。現在の点灯状況、航路標識や船舶灯火は表しません。 |

NASAの資料は[画像・メディア利用ガイドライン](https://www.nasa.gov/nasa-brand-center/images-and-media/)に従い、情報提供用のシミュレーションに使用しています。商標や第三者の権利はそれぞれの権利者に帰属します。外部資料の条件はプログラムのライセンスとは別に適用されます。

## テクスチャの仕様

正距円筒図法で西経180度・北緯90度を左上、東経180度・南緯90度を右下としています。国境線や行政区名は焼き込んでいません。指定の小島はこの広域表示から除いています。

| ファイル | ピクセル | バイト | 用途 |
| --- | ---: | ---: | --- |
| `low.webp` | 1,024×512 | 138,558 | 昼間の広域表示 |
| `high.webp` | 4,096×2,048 | 2,546,826 | 昼間の高解像度表示 |
| `lights.webp` | 4,096×2,048 | 309,830 | 黒地に暖色の夜間光 |
| `land.png` | 4,096×2,048 | 59,428 | 白が陸、黒が水面の1ビットマスク |

合計3,054,642バイト。これは元ファイルの合計で、ブラウザーでの転送量や展開後のメモリー量とは異なります。高解像度版の赤道上の1ピクセルは約9.8 kmです。水際は陸の被覆率を平滑化し、陸棚の浅い色に重ねました。海嶺や海溝の陰影は見やすさのため強調しています。ウェブ上の地図を依頼時点の実測値として参照する処理はありません。

## 鑑賞から操船へ

スタート画面の「世界マップ鑑賞」から開きます。ドラッグで回転、ホイールかピンチで拡大縮小、ダブルクリックで地点へ移動します。「地球儀」で広域に戻り、「海峡ツアー」で順に移動します。ツアー中は一時停止でき、地図を動かすと終了します。雲は描画していません。

青緑の印には、既存の出航設定へのリンクがあります。船や港を選んで十分に拡大すると、登録された海域の近くで操船のボタンが現れます。押すと対応する航路と区間を出航画面に設定します。船の位置を出航点として使うことはありません。海外の船種制限と各港の喫水制限は操船側の設定に従います。鑑賞用の港や航路の代表点には近似を含みます。海域との対応は[地点の一覧](../src/globe-areas.js)と[鑑賞用の目印](../src/globe-labels.js)にあります。

### 船位と時刻の読み方

- 広域の初期表示は35隻の架空交通です。AISの全球分布や交通量を示す資料には使えません。実船を取得したあと広域へ戻ると、直前に照会した海域の船を残すことがあります。
- 拡大時には[Open Waters AIS](https://openwaters.io/ais/)を表示範囲単位で照会します。[提供元と利用条件](https://openwaters.io/ais/faq/license/)は画面の「出典」に表示します。通信失敗・該当なし・照会上限時は架空交通と表示します。位置不明は地図に置かず件数のみ表示し、針路不明は枠で区別します。軍用と識別した船は表示対象外です。船名の代わりに画面内の識別番号を使います。
- 取得対象は直近30分の報告です。古い位置ほど暗くし、取得時に15分以上前の船位には注記します。選択船の青緑の実線は取得できた過去1時間の報告です。記録の途切れや不自然に長い区間は結びません。破線は取得後の針路・速力による推定、または架空交通の動きです。再生は30分で停止します。船の現在位置や将来の進路は保証しません。生の船位や航跡は同梱していません。
- UTCとJSTは同一の再生時刻です。太陽の位置は日時から近似します。夜間光は固定の合成画像です。港では日照に応じた明るさで表示し、現地の照明、天候、雲の実測は反映しません。拡大表示はメルカトル図法の制約により南北緯約85度までです。

### 描画と追加データ

Three.js のシェーダーで球面と視線の交点を求め、表示とクリックで同じ投影を使います。ACES、sRGB、アンチエイリアスを有効にし、遠景から地域の地図を経て港の立体地形へ移ります。画像は既存のローカル起動方式に合わせて WebP を別々のスクリプトに格納します。上表の元画像と配布サイズは異なります。検査用 land.png は実行時に読みません。

地名には本体の港湾索引と航路名を使います。[地域ごとの出典・利用条件](scenery-sources.md)と[航路標識の出典](aid-sources.md)も参照してください。

### 外部タイルと通信できないときの表示

配布物には下記の配信タイルを同梱しません。ブラウザーから表示地域を直接照会するため、提供元には要求したタイルの位置と接続情報が伝わります。サービスの継続や応答時間は保証されません。画面下部と「出典」に帰属を表示します。

| 提供元と利用条件 | 用途 | 取得できない場合 |
| --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org/quick_start/) · [© OpenMapTiles](https://openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL）。[配信規約](https://openfreemap.org/tos/)に従い対話表示に利用 | 水域と海岸線、建物外形を抽出して描画 | 広域は地球儀を維持。近景は収録済みの海岸線と建物があれば代用。未収録の場所では地形の詳細が欠ける場合があります。 |
| EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016)。[2016年版の利用条件](https://cloudless.eox.at/documentation/faq)は [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2016年合成画像を陸域で切り抜き、色と陰影を調整。画像や動画の公開時も出典表示を残してください。 | 地形に応じた配色、東京湾では収録済みの土地利用を使います。 |
| [国土地理院・全国最新写真（シームレス）](https://maps.gsi.go.jp/development/ichiran.html)（seamlessphoto）。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)及び地理院タイル一覧のリアルタイム読込条件に基づき出典を表示 | 国内の一部の近景でズーム14を読み込み、水域を除き着色 | EOxCloudless 2016を試し、両方取得できない場合は写真を省略します。 |
| [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)。[原典別の帰属表示・利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)を適用 | Terrarium 標高から陸上の高さを補間。USGS、NOAA、欧州のCopernicusなど地域ごとに異なるデータを含みます。 | 収録済みの標高で補い、未収録の場所は平坦に表示します。 |

外部データを取得できない場所でも海が描かれることがあります。海岸線の欠落を航行可能な水面と判断できません。実航海には使用できません。

船は遠景で拡大した針路表示、近景では船型別の立体表示です。画面上で船長が115pxを超えると対応する既存の Blender 製 GLB と船用共通テクスチャを遅延読込します。船型・色・寸法・建物高さには推定を含みます。岸壁や灯台の見通し、標識の位置、地図からの測距に使用できません。

## 再生成

リポジトリのルートから実行します。Python 3.12、NumPy、SciPy、Rasterio（JP2OpenJPEG対応）、PyShp、curl、FFmpeg（libwebp対応）を使います。元データを置くフォルダは公開物に含めません。

```sh
python scripts/globe.py ../globe-cache --fetch
python scripts/globe.py ../globe-cache
```

[生成スクリプト](../scripts/globe.py)に取得先と配色式を記録しました。上流の配信版や圧縮ライブラリが変わると、同じ手順でもファイルサイズなどに差が出ます。
