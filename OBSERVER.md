# AIS観賞モード

表紙の「AIS観賞モード」で浦賀水道を開きます。都市や港を選ぶか、緯度経度を指定して移動できます。ドラッグで移動、ホイールで拡大・縮小、右ドラッグで方位と傾きの調整ができます。船を直接選ぶか一覧から選択してください。追跡すると船を中心に表示します。「スタート画面に戻る」で観賞を終了します。

- 画面に必要な範囲の地図と船だけを読み込みます。表示対象の数にゲーム側の打ち切りはありません。広域表示では拡大してから船を取得します。地図範囲はメルカトル図法で表示できる南北約85度までです。港や地域によってはAISの受信がありません。
- 表示時刻はUTCです。取得後の位置は針路・対地速力からの予測で、実船の生中継ではありません。倍率は1、5、20、60倍です。選択した船の取得可能な過去の航跡と、その後の推定移動を区別しています。報告が欠けた区間はつなげません。取得失敗時には架空交通と明示します。
- 船種と長さは報告値を優先し、不明なときは[表示用モデル](src/vessel-kind.js)を使用します。貨物船とコンテナ船の区別は長さなどからの推定を含みます。簡略化した立体表示で、数値は実航海には使用できません。
- 地図は [OpenFreeMap](https://openfreemap.org/)・[OpenMapTiles](https://openmaptiles.org/)・© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) です。AISは [Open Waters AIS](https://openwaters.io/ais/) を直接照会し、[帰属を表示できる報告](src/observer-ais.js)をメモリ上で処理します。位置データと航跡は配布物に同梱しません。

## Watch AIS

Open **Watch AIS** on the title screen. Pan, zoom or rotate the view, select a vessel and choose Follow. This viewer starts at Uraga and requests only the current map and traffic area. Availability depends on coverage. The UTC clock and speed controls advance estimated motion after an initial snapshot. Historical reports, extrapolation and simulated fallback traffic are identified separately. For entertainment only.
