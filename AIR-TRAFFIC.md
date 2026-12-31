# 航空機の取得と推定経路

> **対象**　交通・通信・気象・通報 ／ 航空機の取得と推定経路
>
> **状態**　調査中　時刻・対象範囲・挙動の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　時刻・対象範囲・挙動。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

東京湾の空に表示する機体と、観賞画面の地球儀では、使っているデータが異なります。いずれも実際の運航状況、管制指示や航行の安全を示すものではありません。

## 東京湾

- 元データは [ADS-B © adsb.lol contributors](https://www.adsb.lol/docs/open-data/api) です。東京湾周辺の民間機を抽出・加工した配布データにも [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) を適用します。
- [取得処理](scripts/collect-air.mjs) は東京湾中心部の北緯35.47度、東経139.89度から半径45海里を1回照会します。航空会社の識別符号と旅客機・貨物機の型式を照合し、運航者不明、地上、位置が古いもの、軍用等の識別フラグがある機体を除きます。判定は配信情報の範囲内です。[readsb の項目説明](https://github.com/wiedehopf/readsb/blob/dev/README-json.md)。
- 緯度と経度を小数点以下3桁、速力、高度、方位、位置の経過秒数を整数に丸めます。便名、機体登録記号、機体アドレスと元の応答は保存しません。
- [GitHub Actions](.github/workflows/tokyo-air.yml) は毎時04・14・24・34・44・54分に実行を予定します。APIキーを使わず、予定は1日144回です。提供元の上限はIPごとに1日500回です。共有IPの割り当て等で上限に達した場合は、応答で指定された再試行時刻まで照会を休みます。
- 配信先は専用の `tokyo-air-feed` ブランチの [latest.json](https://raw.githubusercontent.com/uraga-sim-dev/uraga-simulator/tokyo-air-feed/latest.json) です。配布開始には既定ブランチへの反映と、Actionsからその専用ブランチへの書き込み権限が必要です。専用ブランチでは親のない最新のコミットだけを参照し、通常の更新履歴・Pagesのビルド・アプリ本体に航空データを含めません。
- [Actionsの定期実行](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) は遅延・停止することがあります。画面の「〇分前」は提供元データの時刻からの実経過時間です。表示位置は各機の経過秒数も加え、対地針路、対地速力、昇降率で推算します。シミュレーターの時刻や時間倍率で受信時刻を進めることはありません。
- 取得不能、空データ、20分以上の経過、推算後に表示対象が残らない場合は「架空航空機」に切り替えます。東京湾外の出航では従来の単発取得を使用します。

## 羽田空港

滑走路の向きと両端の位置は [OurAirports](https://ourairports.com/data/) の公開データ、長さは[国土交通省の資料](https://www.mlit.go.jp/common/001270241.pdf#page=2)を使用しています。

[東京航空局の飛行経路](https://www.cab.mlit.go.jp/tcab/airport/list/haneda/flight-paths.html) と[離着陸経路図](https://www.cab.mlit.go.jp/tcab/files/kankyo150505.pdf)の南風時1〜4ページ、北風時5〜6ページ、[国土交通省の羽田空港の取り組み](https://www.mlit.go.jp/koku/haneda/action/)を参考に、ゲーム内の風向・視程・日本時間で滑走路と進入・出発経路の組み合わせを変えます。架空機は簡略化した経路を飛びます。実データでは位置、進行方向、高度、昇降方向の近い機体だけが経路に合流します。

中間点、旋回開始位置、高度・速力の変化、発着間隔、姿勢、脚やフラップの作動時期は表現用の推定です。実際の標準出発・到着方式を精密に再現したものではありません。

## 観賞モードの世界空路

地球儀には42空港の43往復を収録しています。出発・到着空港の位置は [OurAirports](https://ourairports.com/data/) の airports.csv、陸地は [Natural Earth 1:10m Land](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/) の簡略形です。両データはパブリックドメインです。

羽田からロンドンへ北太平洋・アラスカ・北極圏、復路はトルコ・中央アジア・中国を経由する世界一周を例示します。[Aviation Wire](https://www.aviationwire.jp/archives/246092) と [トラベル Watch](https://travel.watch.impress.co.jp/docs/news/1393102.html) の日欧間の迂回例を参考に、ロシアおよびウクライナ上空を避ける経路を組みました。経路は方向別に作成した推定線で、実際の運航便、航空路誌や最新の通過制限を照合した経路ではありません。

[NOAAのジェット気流解説](https://www.noaa.gov/jetstream/global/jet-stream)を参考に、冬に偏西風が強くなり風の帯が赤道側に移る傾向を簡略化しています。経由位置・巡航速度・季節風の強さは推定値です。再生時間は実際の所要時間とは異なります。
