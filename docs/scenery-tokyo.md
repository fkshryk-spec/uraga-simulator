# 東京湾・浦賀水道・中ノ瀬航路の景観資料

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京湾・浦賀水道・中ノ瀬航路の景観資料
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

海岸線、橋や灯台の位置、地区ごとの施設の種類をもとに、船上から見た景観を組み立てています。個々の係船柱や荷役機械の台数、配置、外観は模擬用の推定です。実際の航海・接岸には使用できません。

## 座標の根拠

| 対象 | 座標・形状の出所 | 表示上の扱い |
| --- | --- | --- |
| 東京湾各港の岸線 | [収録海岸線](../data/coast.json) と [岸壁の中心・向き・長さ](../src/bay-landmarks-data.js) | 30区間を対象に、岸壁の向きに沿って18 m以下の間隔で両側の陸水判定を行います。中心線から両側6 m以内に岸線がない場所、切り込み、急な屈曲部、高い護岸は細部を省きます。 |
| 浦賀水道両岸 | [沿岸建物](../data/uraga-osm.json)・[岸壁候補とクレーン](../data/uraga-front.json) | 君津・富津・横須賀のうち既存の岸壁設備と重なる区間を追加描画から外します。[浦賀水道の加工手順](../URAGA-SCENERY.md) に既存建物の抽出範囲と高さの推定方法を記載しています。 |
| 橋、煙突、赤レンガ倉庫 | [東京湾の目印と港内灯火](../TOKYO-BAY-LANDMARKS.md) の施設別資料・[位置と寸法](../src/bay-landmarks-data.js) | 道路中心線、橋の中心と軸、塔・煙突・建屋の地点を基準にします。鋼材、灯具、窓、庇、点検足場は外観の推定です。 |
| 浦賀・中ノ瀬の灯台、灯浮標、灯標 | 第三管区海上保安本部の水路通報。[地点別の号・項・ページ](../MARKS.md) と [緯度経度の一覧](../data/marks.json) | 観音埼・海獺島・第二海堡・剱埼の各灯台、浦賀の灯浮標13基、中ノ瀬の灯標8基、東京沖灯浮標の外観を調整。窓、灯室屋根、標体の補強材などは推定です。灯火の位置と点滅は既存データに従います。バーチャルAISは海上に立体を置きません。 |

収録海岸線の平面座標は東経139.75度、北緯35.25度が原点です。経度差に91,000、南向きの緯度差に111,000を掛け、メートル単位の近似平面に変換しています。緯度経度の記載桁数や岸線探索の刻みは、現地での測量精度を表しません。

## 港別に参照した資料と推定の範囲

| 地区 | 資料 | 近くで見える設備 |
| --- | --- | --- |
| 横浜港 | [横浜市・南本牧ふ頭](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html)、[港の施設](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/port_of_yokohama_top.html) | 南本牧・本牧・大黒の荷役設備、山下の上屋、大さん橋の岸壁、新港の赤レンガ倉庫。南本牧の大型クレーンの存在を確認し、ブーム位置や色、吊具の高さは推定しました。 |
| 川崎港・鶴見航路 | [川崎市港湾局](https://www.city.kawasaki.jp/580/page/0000022057.html)、[首都高速・鶴見つばさ橋](https://www.shutoko.co.jp/activities/database/bridge/tsubasa/) | 東扇島、扇島の荷役設備と臨海部の煙突。鶴見つばさ橋は逆Y字形の主塔と道路中央のケーブルを基に、橋脚周辺と桁端を表現しました。 |
| 東京港 | [東京港埠頭・コンテナ埠頭の施設紹介](https://www.tptc.co.jp/guide/container/institution)、[青海](https://www.tptc.co.jp/guide/aomi/about) | 大井・青海の岸壁に沿うクレーンのレール、トロリー、スプレッダー。晴海・豊洲の岸壁と上屋。 |
| 千葉・船橋、木更津・君津・富津 | [千葉県の港湾資料](https://www.pref.chiba.lg.jp/kouwan/news/documents/25chiba01-05.pdf#page=4)、[東京湾の発電所・製鉄所の参照資料](../TOKYO-BAY-LANDMARKS.md) | サイロ・タンクの補強帯、通路、煙突の鉄骨や作業床。工場の機器や配管は簡略化しています。 |
| 横須賀・久里浜 | [既存の岸線と地物](../URAGA-SCENERY.md)、[横須賀海上保安部・久里浜沖の資料](https://www6.kaiho.mlit.go.jp/03kanku/yokosuka/info/mics_shallows.pdf) | 新港・平成・久里浜の上屋と岸壁、海獺島灯台。付属設備の細部は推定です。 |

近景の設備はカメラが近づいたときに組み立て、離れると解放します。軽量表示では近景の追加設備を省略します。計算方法は [景観の切り替え](../src/bay-landmarks.js) と [設備の組み立て](../src/bay-detail.js) に記載しています。

## 出典と利用条件

- 海岸線と一部の建物・煙突の地物は [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) に基づきます。OSM由来の地理データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) に従います。
- 背景の既存建物は国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/) とその[加工データ](https://github.com/shiwaku/plateau-lod1-bldg-pmtiles)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）、国土地理院の[最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)を含みます。地形・背景には[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)の加工データを含みます。[地理院タイルの利用条件](https://maps.gsi.go.jp/help/use.html)をご確認ください。
- 今回の追加設備は収録済みの地点・岸線から生成しています。上記の港湾管理者、施設管理者、海上保安庁の写真や図をテクスチャとして使用していません。参照先の図や写真の利用条件は各提供元に従います。
