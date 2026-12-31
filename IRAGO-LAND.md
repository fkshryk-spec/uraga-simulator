# 伊良湖水道・伊勢湾・名古屋港の沿岸景観

> **対象**　北海道・伊勢湾・名古屋 ／ 伊良湖水道・伊勢湾・名古屋港の沿岸景観
>
> **状態**　調査中　港・航路・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　港・航路・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**実航海不可。** この景観は操船画面の目印です。[航路、管制、水深の資料](docs/irago-nagoya.md)と組み合わせても、実船の通航可否、橋下余裕、船底余裕、バースの使用状況は判断できません。

## 位置を合わせた目印

- 伊良湖・神島の防波堤と名古屋港の鍋田堤・中央堤・知多堤は、地図にある堤の一部に天端と海面下まで続く側面を付けました。[名古屋港管理組合の防災施設資料](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/001/049/2024p23-24.pdf)が示す高潮防波堤の全延長約7.6 kmのうち、立体化したのは一部です。天端高・継ぎ目・防波堤断面は推定です。
- 中部国際空港では[管制塔の高さ約86.75 m](https://www.centrair.jp/corporate/sustainability/community/field-trip/area.html)と [OSMの塔の外形](https://www.openstreetmap.org/way/659490992)、[滑走路](https://www.openstreetmap.org/way/108603019)、[第1ターミナル](https://www.openstreetmap.org/way/108605111)・[第2ターミナル](https://www.openstreetmap.org/way/729350763)を参照しました。建物は外形を簡略化しています。
- [名古屋港管理組合のふ頭別資料](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/001/943/00all2025.pdf#page=39)で完成自動車を扱う新宝・金城の役割を確認できます。[新宝側の駐車区域](https://www.openstreetmap.org/way/551626979)と[金城側の埠頭](https://www.openstreetmap.org/way/313366805)の陸上に、荷さばき場の例を10区画に分けて配置しました。金城の[埋め立て整備資料](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/004/075/20241227.pdf#page=8)の計画範囲全体の供用は仮定していません。車の台数、色、区画、照明柱、通路、防舷材、係船柱は模擬配置です。車両は離れると簡略化し、遠景では省略します。
- 飛島のコンテナ荷役は[管理組合の解説](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/003/490/202603131.pdf#page=12)とOSM上のクレーン6点、[岸壁沿いのクレーン走行線](https://www.openstreetmap.org/way/217128089)を参照しています。走行線上の5基の間隔、ブーム角度と高さは推定です。タンク165基は地図の外周面積から円に近似しました。煙突13本は地図の高さ情報がない場合は推定です。

## 名港トリトン

[名古屋港管理組合の諸元](https://www.port-of-nagoya.jp/kanko/kankospot/1002220/1002221.html)と[日本橋梁建設協会の解説](https://www.jasbc.or.jp/routepress21st/rp21st-13-03.php)を参照しました。

| 橋と地図上の位置 | 色 | 橋長 | 主塔高 |
| --- | --- | ---: | ---: |
| 名港西大橋 [北](https://www.openstreetmap.org/way/926936193)・[南](https://www.openstreetmap.org/way/926936194) | 赤 | 758 m | 127 m |
| [名港中央大橋](https://www.openstreetmap.org/way/926936188) | 白 | 1,170 m | 195 m |
| [名港東大橋](https://www.openstreetmap.org/way/926936187) | 青 | 700 m | 130 m |

[中央大橋の桁下55 m](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/001/943/all_r6.pdf#page=14)は景観モデルの目安です。橋脚・斜材・取付高架の細部、他橋の桁下高と通過判定は実測未確認です。[海上保安庁の灯台表追加表](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-13txt.pdf#page=2)の名港中央大橋橋梁灯 L3・C3・R3 を緑・白・赤の順に、灯高58・59・58 m、光達距離6・5・4海里を目安に、夜間に明3秒・暗3秒で同期表示します。公表緯度経度は0.1分単位で、画面では橋桁の海側に合わせています。見える大きさと点灯位相は模擬です。

## 加工・利用条件

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) （[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)）。[地物の座標抜粋](assets/nagoya/works.json)と[モデル配置用の座標列](src/irago-waterfront.js)のOSM由来データには同ライセンスが適用されます。Overpass から取得した面の中心、端点、向きを抽出し、[収録海岸線](data/irago.json)に合わせています。位置照合に[地理院タイルの全国最新写真](https://maps.gsi.go.jp/development/ichiran.html#seamlessphoto)を参照しました。[国土地理院の利用条件](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に従い、参照画像はモデルに取り込んでいません。各機関からは上記の公表数値と施設の種類を参照しました。

[Blender 用スクリプト](scripts/nagoya.py)で独自形状を生成し、Three.js で GLB を読み込み、既存のマテリアルを共用しています。屋根やタンクの上面が地盤として隆起するのを抑えるため、空港島とふ頭の一部は表示上の高さを推定2.65 mにそろえています。海岸線の衝突判定、航路・水深データはこの景観では変更しません。
