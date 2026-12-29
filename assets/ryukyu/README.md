# 奄美・沖縄航路の7港

[各港の資料、岸壁の位置と水深の扱い](../../docs/ryukyu-ports.md)と[フェリー145m級の資料](../fleet/README.md)を参照してください。このページの座標や建物は模擬用です。実航海、着岸位置の決定、荷役の計画には使えません。

## 配置と形

[乗り場と岸壁の入力値](ports.json)に東経・北緯の順で、ターミナルの代表点、岸壁の両端、海側の一点を記録しました。航路と同じ[投影](../../src/offshore.js)を使い、港ごとにターミナルの代表点を原点としています。建物の配列は、東向きの位置、北向きの位置、長辺、短辺、東を0度とした反時計回りの角度、高さ、種別の順です。長さの単位はメートルです。

| 港 | モデルの位置と表現 |
| --- | --- |
| 鹿児島新港 | 6号岸壁。地図上で上屋を含む長い建物のうち、旅客ターミナルを代表点の周囲に絞って表現 |
| 名瀬港 | 2号岸壁とその西側のターミナル。[国土交通省の資料](https://www.pa.qsr.mlit.go.jp/nishinoomote/newtopics/240322kisyahappyou.pdf)から約93mのスカイデッキと24.5mの接続部を表現。可動部分の長さは34mで固定 |
| 亀徳港 | 岸壁の西側の建物外形を参照した低層の旅客施設と上屋 |
| 和泊港 | 乗り場付近に適した建物外形を取得できず、案内の代表点に推定44m×19mの建物を配置 |
| 与論港 | 岸壁の北に離れた待合所。向き、平屋の高さ、張り出しは推定 |
| 本部港 | 西向き岸壁の陸側にターミナルと上屋を配置 |
| 那覇港 | 那覇ふ頭の旅客施設と周辺の上屋、タンクを配置 |

建物の高さ、外装、用途の区別、屋上施設、庇、窓、荷役車両のクレーン、積み荷、照明、ボラード、防舷材の位置や数は推定です。機材の配置は静止した演出です。画面上の明るさは時刻に応じて変化します。

## 出典と利用条件

- **国土地理院最適化ベクトルタイル**を加工して作成しました。[提供元の仕様・利用条件](https://github.com/gsi-cyberjapan/optimal_bvmap)と[出典の明示](https://www.gsi.go.jp/LAW/2930-meizi.html)に従ってください。実験提供の `optimal_bvmap-v1`、ズーム16の建物レイヤー `BldA` を各港5×5枚、計175枚参照しました。建物の重複を統合し、長辺の向きと面積を反映した外接矩形を縮小して配置しました。ターミナルは代表点と重なる候補を基に外観を作り分けました。上屋の近景はおおむね510m以内です。[周辺の建物4,616件](../../data/ryukyu-roofs.json)は各港1,275m以内で、近くて大きい建物を優先し1港780件以内に絞りました。
- **© OpenStreetMap contributors**。[OpenStreetMapの著作権とODbL](https://www.openstreetmap.org/copyright)を参照してください。陸地との照合、名瀬6基と那覇18基のタンクに使いました。タンクは `man_made=storage_tank` のうち対象範囲に収まるほぼ円形の外形を選びました。OSMに由来する位置・外形データにはODbLを適用します。
- 写真や衛星画像をテクスチャに使っていません。[描画コード](../../src/ryukyu-harbor.js)は既存の港湾用テクスチャを再利用します。モデル生成プログラムは本作の[MITライセンス](../../LICENSE)、外部データの利用には各提供元の条件が適用されます。

## 再生成と検証

同梱の `ports.json` を使い、リポジトリのルートからBlender 4.5 LTSとNode.js 24で実行します。

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/ryukyu.py
node --test test/ryukyu-harbor.test.mjs
node build.mjs
```

[生成プログラム](../../scripts/ryukyu.py)は7港を別のGLBに書き出します。ビルドで各ファイルをMeshopt圧縮し、航路内でカメラが港の8.2km以内に入った時点で該当の1港を読み込みます。他の港へ移ると古いモデルを解放します。

将来、元の位置データから加工し直す場合に限り、[取得と加工のスクリプト](../../scripts/ryukyu-gsi.py)を使えます。Pythonに `mapbox-vector-tile` とShapely 2が必要です。入力には7港の代表点・岸壁の配列、経緯度の陸域ポリゴンのWKB、各港周辺のタンクの頂点を含むOverpass JSONが必要です。元タイルとOverpass応答は同梱していません。データの更新で抽出件数や座標は変わります。

```sh
python scripts/ryukyu-gsi.py cache --fetch
python scripts/ryukyu-gsi.py cache --extract assets/ryukyu/ports.json land.wkb port-houses.json
```
