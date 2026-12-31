# 北海道発着フェリーの模擬航路

> **対象**　北海道・伊勢湾・名古屋 ／ 北海道発着フェリーの模擬航路
>
> **状態**　実装済み　北海道の出航選択
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　港・航路・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

2026年12月31日（日本時間）に下記資料を確認。出航地図の「国内」から港名を検索すると、同じ港を発着する港内練習と港間の便を選べます。実航海には使えません。航路線はゲーム用の推定で、実船の航跡・時刻表・許可された可航水域を示すものではありません。

| 北海道側の発着地 | 相手港 | 寄港の扱い | 航路 ID |
|---|---|---|---|
| 室蘭・入江 | 青森 | 白鳥大橋を通り津軽海峡へ | `jp-muroran-aomori` |
| 苫小牧西 | 八戸 | 直行 | `jp-west-hachinohe` |
| 苫小牧西 | 仙台 | 直行 | `jp-west-sendai` |
| 苫小牧西 | 大洗 | 直行 | `jp-west-oarai` |
| 苫小牧西 | 名古屋 | 仙台を経て空見ふ頭沖へ | `jp-west-nagoya` |
| 苫小牧東・周文 | 秋田 | 津軽海峡経由 | `jp-east-akita` |
| 苫小牧東・周文 | 新潟西 | 秋田経由 | `jp-east-niigata` |
| 苫小牧東・周文 | 敦賀 | 直行 | `jp-east-tsuruga` |
| 苫小牧東・周文 | 敦賀 | 秋田・新潟経由、復路は新潟・秋田の順 | `jp-east-tsuruga-via` |

各航路に復路（末尾 `-back`）を設定。室蘭・苫小牧西・苫小牧東の港内用 `jp-muroran`、`jp-tomakomai`、`jp-tomakomai-east` にも逆向きを設定しました。標準の旅客フェリーは共通船型の145 m級。経由港の進入路を折り返す自動航行で、乗下船・途中港での自動係留や運航日ごとの抜港は再現していません。室蘭と宮古・八戸・大洗・直江津・大畑・大間を結ぶ便はここに登録していません。

## 寄港関係と公表距離

- [室蘭市の航路案内](https://www.city.muroran.lg.jp/business/?content=901)と[青森・室蘭航路](https://www.tsugarukaikyo.co.jp/guide/searoute/muroran-aomori/)で発着港を確認。公表205 kmに対してゲーム内の経路は約222 kmです。
- [苫小牧港管理組合](https://www.jptmk.com/040citizens/03terminal.html)と[西港の発着案内](https://www.tomakai.com/ferry/operation/)で西港の4港を確認。[八戸方面](https://www.silverferry.jp/route_guide/index.html)と[仙台・名古屋方面](https://www.taiheiyo-ferry.co.jp/koro/)を区別し、仙台経由便の公表1,330 kmに対して模擬経路は約1,409 kmです。港内進入区間と沖合の離隔が実船とは異なります。
- [東港の発着案内](https://www.snf.jp/guide/embark/tomakomai/)と[日本海側の各港の案内](https://www.snf.jp/guide/embark/)で敦賀直行と秋田・新潟寄港を区別。秋田・新潟で区切った区間プレイを選択できます。

## 入港・信号に関する制約

- [室蘭海上保安部の安全対策](https://www.kaiho.mlit.go.jp/01kanku/muroran/anzen/index.html)では室蘭港の錨泊制限や苫小牧港の信号予定等を公示しています。[苫小牧港の信号資料](https://www.kaiho.mlit.go.jp/01kanku/muroran/anzen/sinngouunnyou%20nihonngo.pdf)は苫小牧・勇払水路の図を500 GT以上と未満で分けています。西港区の信号による入出航制限・シフトの可否はゲーム内では未再現です。東港区の周文ふ頭へ同じ制限を適用していません。
- [北海道沿岸水路誌の追補](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/104/104-2024-01.pdf#page=4)の水先区の記載を確認。船ごとの水先の要否・免除、個別の許可・通報、最新の工事制限、分離通航、通航時の速力、橋下の有効高さ、各水路の可航水深・船底余裕はこのモードで検証していません。信号・VTSのライブ情報は取得していません。
- 港ピンと接岸開始を選ぶ際、専用岸壁では船の全長が係留面の長さを超える場合、または喫水が資料上の岸壁水深に達する場合に選択を制限します。総トン数は資料表示です。通常の航行モードでは航路に接続する全岸壁への適合を保証しません。本州側の岸壁配置と規模は模擬です。

## 地形データと再現手順

抜けていた東北・北陸の陸域を日本用パックに追加し、港内の既存データも照合しました。

1. [GSHHG 2.3.7](https://www.soest.hawaii.edu/pwessel/gshhg/) の full Level 1 を東経136〜143度、北緯37〜41度でクリップ。標高はGMTのGEBCO 2分格子 N30E120 を使用。出典・利用条件は [NORTH-LAND.md](NORTH-LAND.md) および [LGPL v3](assets/north/COPYING.LESSERv3) を参照。海上の点の水深にこの標高を流用しません。
2. 国土交通省 [国土数値情報・行政区域データ2025年](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html) を加工。青森・八戸・仙台・秋田・新潟・大洗・敦賀・名古屋の8か所を抽出し市区町村境を結合。[利用規約](https://nlftp.mlit.go.jp/ksj/other/agreement.html)に従い出典を表示しています。行政区域が川を含む秋田と新潟西の河口は、[地理院タイルの標準地図](https://maps.gsi.go.jp/development/ichiran.html)を参照して水面を近似しました。防波堤口と埠頭への接近位置も地理院地図に基づく推定です。国土地理院の画像をゲーム内に貼り付けていません。
3. [加工スクリプト](scripts/hokkaido-ferry-land.py)は Python、NumPy、Shapely 2、Rasterio を使用。N03の県別ZIPを 02.zip、04.zip、05.zip、08.zip、15.zip、18.zip、23.zip として同一フォルダに置きます。北海道港内整備を済ませた東北追加前の陸域パックを入力にし、出力先は別ファイルにします。

```sh
python scripts/hokkaido-ferry-land.py gshhg-shp-2.3.7.zip N30E120.earth_gebco_02m_p.jp2 jp-before.gz jp-with-tohoku.gz --n03 prefectures
node --test test/hokkaido-ferry-passages.test.mjs test/north-land.test.mjs
```

[試験](test/hokkaido-ferry-passages.test.mjs)はゲーム内の海岸線を使い、全区間の中心線から片側20 mの範囲、開始と終点、経由港の順序、自動航行の到着を検査します。甲板の四隅を含む掃引域の検証、手動操船、実機試験とは区別しています。

## 新潟西港の経由点の修正

苫小牧東港から新潟に向かうコースと、新潟で折り返す敦賀経由便の共通点をゲーム上で約50 m北へ移動した。以前は経路中心が海上でも折り返し時に船体外接枠が陸地にかかった。145 m × 24 m のフェリーの外接枠を動かして確認したところ、今回変更した4方向で収録陸域との交差はなかった。風・操船の影響、水深、実船航跡は未照合。実航海不可。
