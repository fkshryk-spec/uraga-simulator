# 英国沿岸の目標物と潮汐

> **対象**　海外の民間航路・港 ／ 英国沿岸の目標物と潮汐
>
> **状態**　試作　潮汐・景観の試作
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

景観と潮汐の試作。実航海には使えません。写真、海図、潮汐表、標章の複製はしていません。資料中の位置や寸法、特徴を参照して作図しました。各リンク先の文章・図版には提供者の利用条件が適用されます。地形は [NORTH-LAND.md](NORTH-LAND.md) を参照してください。

## 白亜の崖、城、橋、風力発電

Blender 4.5.9 の [生成スクリプト](scripts/britain_models.py) で11メッシュを [GLB](assets/harbor/britain.glb) へ出力します。英国選択後に Meshopt と gzip を展開し、Three.js で地形に重ねます。地点は北緯・東経の十進度。西経は負号です。橋軸、色や形状、橋桁の高さ、城郭範囲、崖の起伏・風車配置は推定です。橋の可動機構や橋下余裕を判定するモデルは含みません。

|地点|位置の目安|表現と参照|
|---|---|---|
|ドーバーからサウスフォアランド|51.1306, 1.3405 から 51.1414, 1.3742|[保全団体の地形紹介](https://www.nationaltrust.org.uk/visit/kent/the-white-cliffs-of-dover/things-to-see-and-do-at-the-white-cliffs-of-dover)と[岬の記載](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub191bk.pdf#page=220)。白亜層・崖錐・草地を3種の断面で補い、約275mおきに海岸線へ投影|
|ビーチーヘッド|50.7384, 0.2310 から 50.7364, 0.2450|[灯台と崖](https://www.trinityhouse.co.uk/lighthouses-and-lightvessels/beachy-head-lighthouse)。高い白壁を同じ手続きで表現|
|ドーバー城|51.1293, 1.3216|[現地案内](https://www.english-heritage.org.uk/visit/places/dover-castle/plan-your-visit/directions/)。矩形の主塔、角塔、城壁の略形|
|デュアート城|56.4561, −5.6548|[城の紹介](https://duartcastle.com/visit/the-castle/)、[位置](https://www.parksandgardens.org/places/duart-castle)。小型化した主塔・外壁で近似|
|タワーブリッジ|51.50555, −0.07528|[橋の構造](https://www.towerbridge.org.uk/stories/timeline-the-construction-of-tower-bridge)、[位置](https://www.latlong.net/place/tower-bridge-london-30975.html)。石の双塔・高架歩廊と吊鎖。閉鎖時の外観|
|ハンバー橋|53.7064, −0.4500|[主径間1,410m](https://www.humberbridge.co.uk/behind-the-scenes/statistics/)。吊橋、側径間は模式化|
|セヴァーン橋|51.6104, −2.6417|[橋の資料](https://chepstowtc.gov.uk/wp-content/uploads/2024/03/Severn-Bridge-1966-Leaflet-John-Burrows-5-Sept-2016.pdf#page=2)、[位置参考](https://uwww.bridgemeister.com/list.php?crossing=River+Severn&type=crossing)。吊橋モデルを径間約988mに縮尺調整|
|フォース鉄道橋|55.9984, −3.3876|[世界遺産の説明](https://www.theforthbridges.org/about-the-forth-bridges/forth-bridge/unesco-world-heritage-site/the-forth-bridge-world-heritage-site/)。紅色の張出しトラス3組|
|テムズ河口沖|51.6439, 1.5536 付近|[海域と設備](https://londonarray.com/project-history/key-facts/)。175基のうち景観用に25基で表現|
|ウォルニー沖|54.044, −3.522 付近|[事業紹介](https://orsted.co.uk/energy-solutions/offshore-wind/our-wind-farms/walney-extension)と[周辺海域の参考](https://ribblecruisingclub.org.uk/wp-content/uploads/25-Walney-1-4-1.pdf#page=2)。25基で表現|

風車は塔と羽根に分け、模擬時刻に合わせて回転します。風車群は航海上の境界や通航規制を表しません。

## 灯台

位置は下記の標識当局資料を十進度へ変換しました。秒数と発光数は本作の点灯表示です。発光幅と群内の間隔は推定し、灯弧・光達距離・霧信号は再現していません。複数色のセクターや未確認の灯質を全周白灯に置き換えず、塔体だけの地点があります。塔は白色または赤白の略形。高さと地盤標高には推定を含みます。

|地点と出典|北緯|東経|表示|
|---|---:|---:|---|
|[ビーチーヘッド](https://www.trinityhouse.co.uk/notice-to-mariners/14/2018-beachy-head-lighthouse)|50.73375|0.24147|白2閃20秒|
|[ダンジネス](https://www.trinityhouse.co.uk/notice-to-mariners/2/2024-dungeness-lighthouse)|50.91343|0.97600|白単閃10秒|
|[ニードルズ](https://www.trinityhouse.co.uk/notice-to-mariners/7/2022-needles-lighthouse)|50.66223|−1.59167|塔体のみ|
|[ナッシュポイント](https://www.trinityhouse.co.uk/notice-to-mariners/8/2023-nash-point-lighthouse)|51.40083|−3.55218|塔体のみ|
|[セントアンズヘッド](https://www.trinityhouse.co.uk/notice-to-mariners/39/2026-st-anns-head-lighthouse)|51.68127|−5.17370|塔体のみ|
|[サウススタック](https://www.trinityhouse.co.uk/lighthouses-and-lightvessels/south-stack-lighthouse)|53.30672|−4.69955|白単閃10秒|
|[ブラックヘッド](https://www.irishlights.ie/safety-navigation/our-lighthouses/black-head-%28antrim%29.aspx)|54.76693|−5.68897|白単閃3秒|
|[ベルロック](https://www.nlb.org.uk/lighthouses/bell-rock/)|56.43442|−2.38717|白単閃5秒|
|[ガードルネス](https://www.nlb.org.uk/lighthouses/girdle-ness/)|57.13898|−2.04860|白2閃20秒|
|[リズモア](https://www.nlb.org.uk/lighthouses/lismore/?hilite=pladda)|56.45555|−5.60748|白単閃10秒|
|[ニーストポイント](https://www.nlb.org.uk/lighthouses/neist-point/)|57.42333|−6.78817|白単閃5秒|
|[ホイ海峡上灯](https://www.nlb.org.uk/lighthouses/hoy-sound-high/)|58.93562|−3.27333|塔体のみ|
|[サンバラヘッド](https://www.nlb.org.uk/lighthouses/sumburgh-head/)|59.85385|−1.27525|白3閃30秒|

塔高・灯質の補足は [Trinity House](https://www.trinityhouse.co.uk/lighthouses-and-lightvessels)、[灯台当局の標識表](https://www.trinityhouse.co.uk/asset/4773/download?1642686324=#page=30)、[北部灯台委員会の地点別資料](https://www.nlb.org.uk/lighthouses/)を参照しました。

## 潮汐の表示範囲

標準的な大潮の満干差を近隣の参考地点名と表示します。大潮差は潮位そのものとは異なります。近い参照点のない場所は「潮汐 未確認」。時刻は航海中の模擬時刻から[主要半日周潮の周期](https://pure.hw.ac.uk/ws/portalfiles/portal/150090224/1-s2.0-S0960148117302082-main.pdf#page=5)約12時間25分を使って上げ下げを例示します。位相は仮置きで共通です。各港の満干時刻、複合潮、気圧偏差、潮流方向、水深への加算を予報しません。

|代表地点|大潮差|参照|
|---|---:|---|
|テムズ河口シアネス、ティルベリー、ロンドン|5.2、5.9、6.6 m|[港湾当局 5.3.1](https://pla.co.uk/sites/default/files/2024-03/Maintenance-Dredge-Protocol-and-Water-Framework-Directive-October-2014.pdf#page=27)|
|サウサンプトン湾|4 m|[海洋過程の調査](https://www.southamptonvts.co.uk/admin/content/files/Capital%20Projects/Appendix%20C%20-%20Marine%20Processes.pdf#page=86)|
|ハンバー河口|5.7 m|[調査報告 6.2.19](https://nsip-documents.planninginspectorate.gov.uk/published-documents/TR030007-000009-IERT%20-%20Scoping%20Report.pdf#page=49)|
|リバプール|8 m|[大学の資料](https://www.liverpool.ac.uk/~cmi/mersey/mersey.html)の9.3 mと1.3 mの差|
|エイボンマウス|12.2 m|[潮汐研究機関の解説](https://ntslf.org/tides/about-tides)、[港湾調査](https://assets.publishing.service.gov.uk/media/685bf3790433072fce0e1006/Bristol_Wind_Terminal_information_to_support_MMO_screening_and_scoping_report_-_Bristol_Port_Company.pdf#page=41)|

[描画と潮汐](src/british-landmarks.js) ／ [地点・資材・境界の試験](test/british-landmarks.test.mjs)
