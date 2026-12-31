# 東京湾の目印と港内灯火

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京湾の目印と港内灯火
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

対象は浦賀水道から東京湾奥まで。ゲーム内の景観用の抜粋で、現行の海図・灯台表や水路通報を代替しない。船の通航可否、橋下の通過判定、操船性能、AISの処理には使わない。

## 位置と寸法

緯度経度は機体や船と同じ投影でメートルに変換する。[国土地理院の最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap) の道路中心線・注記と地理院タイルの空中写真を位置の照合に使用。[地理院タイルの利用条件](https://maps.gsi.go.jp/help/use.html)に従い、既存の海岸線と照合して岸壁の向きを抽出した。建物・煙突などの一部の位置、高さは [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の地物から取得。OSM由来データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) に従う。収録座標は [景観データ](src/bay-landmarks-data.js) に記載。

|目印|参照した資料|再現範囲|
|---|---|---|
|横浜ベイブリッジ|[首都高速](https://www.shutoko.jp/ss/shutokodeikou/special/driving_tokyo/discover/yokohama/)・[横浜市 建設史](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/kousokudoro/kennsetushi.files/0007_20250924.pdf#page=63)|橋長860 m、中央径間460 m、主塔175 m、二層の桁と斜材|
|鶴見つばさ橋|[首都高速 橋梁データベース](https://www.shutoko.co.jp/activities/database/bridge/tsubasa/)|橋長1,020 m、中央径間510 m、主塔183 m、中央のケーブル|
|レインボーブリッジ|[首都高速](https://www.shutoko.jp/ss/shutokodeikou/special/driving_tokyo/discover/tokyo/)|吊橋部798 m、中央径間570 m、主塔126 m、二層の桁、吊材|
|東京ゲートブリッジ|[東京港湾事務所](https://www.pa.ktr.mlit.go.jp/tokyo/blog/pdf/kisha20111115.pdf#page=3)・[関東地方整備局](https://www.pa.ktr.mlit.go.jp/kyoku/history/pdf/3.gijyutsu.pdf#page=10)・[港湾道路](https://www.pa.ktr.mlit.go.jp/tokyo/information/20231215rinkaidouroniki.pdf#page=3)|橋長2,618 mのうち中央径間440 m、トラス部760 m、最高部87.8 m、アプローチ部を簡略化|
|東京湾アクアライン|[東日本高速道路](https://www.e-nexco.co.jp/assets/pdf/pressroom/data_room/regular_mtg/h29/0802/02.pdf#page=2)・[橋梁資料](https://www.mm-bridge.com/achievement/1048/)・[海ほたる](https://www.umihotaru.com/umihotaru/)・[風の塔](https://www.e-nexco.co.jp/assets/pdf/news/kantonews/2017_4.pdf#page=3)|海ほたるから木更津側へ約4.4 km。川崎側は海底トンネルのため地上に橋を架けない。風の塔は高さの異なる二つの曲面|
|みなとみらい・新港・山下|[ランドマークタワー](https://yokohama-landmark.jp/about/)・[観覧車](https://cosmoworld.jp/cosmoclock21/)・[横浜マリンタワー](https://marinetower.yokohama/events/202510162967/)|296 m、112.5 m、106 m。周辺の高層ビル、帆形ホテル、赤レンガ倉庫、ハンマーヘッドを含む|
|千葉・東京|[千葉ポートタワー](https://www.chiba-porttower.com/guide.php)・[東京タワー](https://www.tokyotower.co.jp/plan/towerpedia/)・[東京スカイツリー](https://www.tokyo-skytree.jp/about/spec/)|125.15 m、333 m、634 m。夜間は輪郭灯・窓灯|
|発電所・製鉄所|[横須賀](https://www.jera.co.jp/static/files/business/thermal-power/environment/assessment/yokosuka/pdf/junbi_aramashi.pdf#page=6)・[富津](https://www.jera.co.jp/static/files/corporate/business/thermal-power/list/futtsu/pdf/futtsu_2205.pdf#page=2)・[千葉県の環境影響評価資料](https://www.pref.chiba.lg.jp/kansei/eikyouhyouka/iinkai/documents/290817_siryou4.pdf#page=21)・OSM|久里浜、富津、千葉、袖ケ浦、磯子、晴海の煙突。川崎、君津、千葉臨海の製鉄所等の煙突高は推定|

## 港の近景

港湾局の配置図、岸線、地理院写真とOSMを参照し、30区間を選んだ。岸壁の中点と向きに基づき、岸側に設備を組み立てる。岸から突き出すクレーンの腕などを除き、クレーンの脚部、コンテナ列、倉庫、タンクは中心・四隅の陸判定を通した場所にだけ置く。

|地区|参照先|主な表現|
|---|---|---|
|本牧・大黒・南本牧・山下・大さん橋|[横浜市 港の施設](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/port_of_yokohama_top.html)・[南本牧](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html)|橋型クレーン、コンテナ列、自動車ヤード、倉庫、起伏のある木色の旅客桟橋|
|川崎|[川崎市 港湾局](https://www.city.kawasaki.jp/580/page/0000022057.html)|東扇島・扇島沿岸の荷役設備と倉庫|
|東京|[東京港埠頭 青海](https://www.tptc.co.jp/guide/aomi/about)・[コンテナふ頭](https://www.tptc.co.jp/guide/container/institution)|大井・青海のコンテナ設備、晴海岸壁の照明、豊洲の大型建屋|
|千葉・船橋・木更津・君津・富津|[千葉県 港湾資料](https://www.pref.chiba.lg.jp/kouwan/news/documents/25chiba01-05.pdf#page=4)・地理院・OSM|コンテナ、倉庫、サイロ、アンローダー、タンク群|
|横須賀・久里浜|地理院・OSM|新港、平成地区、フェリーふ頭の上屋・照明|

個々のクレーン、車両、コンテナ、サイロ、タンク等の数や高さ、敷地内の並び、建物の細部、塗色・照明、橋脚の太さと桁の縦断勾配、夜間の演出灯は推定。現況を保証しない。写真や企業のロゴ・文字は模型に使用していない。

## 航路標識

[追加の灯火データ](data/bay-aids.json) は120件。同一の緯度・経度を3Dと海図で使用。名称は地理上の略称を含み、灯台表の正式名称とは異なる場合がある。従来の浦賀・中ノ瀬の標識や横須賀港の灯台との重複を除く。[横須賀の廃止灯台、消灯通報、導灯位置の補正、灯標3基](YOKOSUKA-LIGHTS.md)を反映。

* [米国 NGA List of Lights, Pub. 112](https://msi.nga.mil/Publications/NGALOL) 由来の2026-11-02付データ84件。個々の国際番号を記録。浦賀、木更津、本牧、扇島の前灯と後灯の四組、南本牧の指向灯の赤・白・緑の分弧、浦安沖の南方位標識を含む。灯台表の灯高と地上の塔高を区別。南本牧は赤光7 NM、白・緑光8 NM。
* [東京都港湾局 東京港港勢 pp.461–462、航行補助施設](https://www.kouwan.metro.tokyo.lg.jp/yakuwari/29kousei_9_2.pdf#page=1) から東京西航路、東京東、青海、台場、中防北、大井の21件。灯高・光達距離を資料で確認できなかった標識は、表示用に近似し、海図上の光達距離は未確認とした。
* 東京ゲートブリッジの橋梁灯6件。位置は[第三管区水路通報 23年10号](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2011/pdffile/201110.pdf#page=9)、灯質・光達距離・明弧・同期は[灯台表 第1巻 2024年追加表16号 2193.01～06](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-16txt.pdf#page=1)を優先した。橋脚灯は未収録。
* 東京湾中ノ瀬 A、B、C は[灯台表 第1巻 追加表40号](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-40txt.pdf#page=1)・[41号](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-41txt.pdf#page=1) とOSMの位置を併用。東京東の特殊標識3件はOSMの位置・灯質。各識別番号はデータ内の出典欄に記載。
* 表示用の閃光幅やモールス符号内の点滅間隔、位置の丸め、標体の細部は近似。各灯火は距離と天候による視界の制限を受ける。全ての港内灯火・工事用灯浮標、臨時変更、昼間の指向灯は網羅していない。

