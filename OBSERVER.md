# AIS観賞モード

> **対象**　交通・通信・気象・通報 ／ AIS観賞モード
>
> **状態**　実装済み　地球儀の観賞画面
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　時刻・対象範囲・挙動。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

3Dの近景では国内の一部で地理院の空中写真とPLATEAUの建物外形を優先します。港湾設備は主に産業区域と海岸線から推定し、建物の影も簡略化しています。[景観の出典・加工内容](CREDITS.md)を参照してください。

表紙の「AIS観賞モード」で浦賀水道を開きます。都市や港を選ぶか、緯度経度を指定して移動できます。ドラッグで移動、ホイールで拡大・縮小、右ドラッグで方位と傾きの調整ができます。船を直接選ぶか一覧から選択してください。追跡すると船を中心に表示します。「スタート画面に戻る」で観賞を終了します。

- 画面に必要な範囲の地図と船だけを読み込みます。表示対象の数にゲーム側の打ち切りはありません。広域表示では拡大してから船を取得します。地図範囲はメルカトル図法で表示できる南北約85度までです。港や地域によってはAISの受信がありません。
- 表示時刻はUTCです。取得後の位置は針路・対地速力からの予測で、実船の生中継ではありません。倍率は1、5、20、60倍です。選択した船の取得可能な過去の航跡と、その後の推定移動を区別しています。報告が欠けた区間はつなげません。取得失敗時には架空交通と明示します。
- 船種と長さは報告値を優先し、不明なときは[表示用モデル](src/vessel-kind.js)を使用します。貨物船とコンテナ船の区別は長さなどからの推定を含みます。簡略化した立体表示で、数値は実航海には使用できません。
- 地図は [OpenFreeMap](https://openfreemap.org/)・[OpenMapTiles](https://openmaptiles.org/)・© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) です。AISは [Open Waters AIS](https://openwaters.io/ais/) を直接照会し、[帰属を表示できる報告](src/observer-ais.js)をメモリ上で処理します。位置データと航跡は配布物に同梱しません。

## 俯瞰から船の近くへ

ホイールまたはピンチで拡大すると、上空から斜めの視点に移ります。船を選ぶとその船を追跡します。近くでは船種と寸法を反映したモデル、遠くでは視認用に拡大した船体を表示します。追跡中の船名は常に表示します。「船名」を押すと近くの船にも重ならない範囲で名前が出ます。広域表示とWebGL 2を使えない環境では平面地図を使います。3Dの空と地形は昼の照明です。

## 世界航行

表紙から「世界航行」を選び、地名や緯度経度で移動します。針路を設定して海面を押すか、画面中央に200 m級コンテナ船を置きます。機関と舵角で操船し、「自船へ」で視点を戻します。AISの照会は配置時に一度行います。初期配置後は推定移動です。再配置は新たな出航として扱います。航路演習とは別の自由航行で、水深・法規・港湾設備の再現は保証しません。座礁・速度制限・衝突の判定はありません。

世界地図の3D表示は必要な地域だけを読み込みます。陸地は [EOxCloudless by EOX IT Services GmbH](https://cloudless.eox.at/) (Contains modified Copernicus Sentinel data 2016, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) の合成画像を海岸線で切り抜いて陰影を加え、[Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) の標高を簡略化して描画します。建物はOpenFreeMapの外形を使用し、高さや外観に推定値を含みます。地域・撮影時期により実際の海岸や設備と異なります。

## Watch AIS

Open **Watch AIS** on the title screen. Pan, zoom or rotate the view, select a vessel and choose Follow. This viewer starts at Uraga and requests only the current map and traffic area. Availability depends on coverage. The UTC clock and speed controls advance estimated motion after an initial snapshot. Historical reports, extrapolation and simulated fallback traffic are identified separately. For entertainment only.

Zoom from above to an oblique view. Selecting a ship starts automatic tracking. At distance, vessels are enlarged. Close views use approximate hulls. The 3D scene uses daylight lighting, masked EOxCloudless imagery, Mapzen relief and simplified OpenFreeMap buildings. Without WebGL 2 the map remains available in 2D.

**World sailing** starts a separate free run. Pick water or use the centre of the view, set your heading and steer a 200 m container ship. Vessel positions are requested once on departure. Later movements are estimates. There are no grounding, speed limit or collision checks. Depths, navigation rules and port details are unverified. Not for navigation.
