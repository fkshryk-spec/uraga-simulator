# 国内港の代表岸壁と出典

> **対象**　瀬戸内海・西日本・離島 ／ 国内港の代表岸壁と出典
>
> **状態**　調査中　寄港地・航程・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　寄港地・航程・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[国内港の表示データ](../src/harbour-japan.js)では、[地図索引](../data/harbour-index.json)の地点に港名を表示します。表示される緯度経度は各港・地区の代表点です。岸壁ごとの長さ・公称水深は港湾施設の紹介に限ります。個船の最大船長や許容喫水は未確認で、岸壁長・水深や過去の寄港実績から算出していません。実際の入出港や航海の判断には使えません。

<a id="uragaport"></a>

## 浦賀港（横須賀港浦賀地区）

渡船場沖の代表点を地図に表示します。[横須賀市の資料](https://www.city.yokosuka.kanagawa.jp/0810/uraga-dock.html)のドック寸法は、港の利用水深とは別の値です。[浦賀の渡しの運航案内](https://ponponsen.jp/)と[景観・推定の範囲](../URAGA-PORT.md)も参照してください。

<a id="tatsumi"></a>

## 東京港・辰巳ふ頭

[東京都港湾局「東京港の主な港湾施設」](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_1#page=17)（2026年8月1日現在）と[公共係留施設の一覧](https://www.kouwan.metro.tokyo.lg.jp/jigyo/shingikai/dai_88kai_1-2_3.pdf#page=31)によると、NA～NMの13船席は総延長1,040 m、前面水深5.0 m、対象船型は1,000載貨重量トン級です。港湾局の表には内貿雑貨用の上屋1棟、床面積3,600 m²の記載があります。

[貨物輸送の案内](https://www.tokaikisen.co.jp/cargo/)には、大島・利島・新島・式根島・神津島に送る車両、建材、家電、家具などを辰巳で受け付けるとあります。[営業所の案内図](https://www.tokaikisen.co.jp/cargo/pdf/tatsumi_map.pdf)で所在地を確認し、[所在地の地図リンク](https://www.mapion.co.jp/phonebook/M26020/13108/21330963348/)の目印に最も近い[ゲーム内の海岸線](../data/coast.json)上に港名の代表点を置きました。上屋前の接岸位置は模擬です。実際に使われる船席は未確認です。

<a id="nagoya"></a>

## 名古屋港・金城ふ頭

[名古屋港管理組合の施設一覧](https://www.port-of-nagoya.jp/english/aboutport/facilities/1001388.html)の80・81号岸壁は2バース計400 m、水深10〜10.5 mです。[伊良湖水道からの航路と資料](irago-nagoya.md)に港内航路の寸法と岸壁形状の出典を分けて記載しています。

<a id="aomori"></a>

## 青森港・沖館

- [青森県｜令和6年 青森港港湾統計年報](https://www.pref.aomori.lg.jp/soshiki/kendo/ao-kokan/files/R6-port_statistics-pr.pdf#page=79)の沖館地区で、フェリー埠頭第4バースは延長185 m、水深7.5 m、対象船舶7,000総トン級・1隻と記載されています。第1号桟橋や第2・3号桟橋は別の施設です。
- [国土交通省東北地方整備局 青森港湾事務所｜フェリーふ頭](https://www.pa.thr.mlit.go.jp/aomori/090/030/060/20200101025000.html)で、函館航路と宅配貨物、農水産品を確認しました。
- [代表点](../data/aomori.json)は沖館フェリーふ頭です。[青森県の著作権・リンク等](https://www.pref.aomori.lg.jp/contents/copyright.html)は、著作物の無断複製・転用を制限しています。

<a id="hakodate"></a>

## 函館港・港町

- [函館市｜港湾脱炭素化推進計画資料](https://www.city.hakodate.hokkaido.jp/docs/2020102800153/file_contents/hakodatekoudatutanntokeikaku.pdf#page=17)の2024年施設別貨物を参照しました。港町ふ頭A岸壁は延長280 m・水深14 mで金属くずや鋼材、B岸壁は240 m・12 mで内貿コンテナなどを扱います。
- [北海道開発局 函館開発建設部｜港町ふ頭](https://www.hkd.mlit.go.jp/hk/tikkou/m8lgt80000000e7d.html)の全長290 mの客船は2014年の接岸例です。
- [代表点](../data/hakodate.json)は港町地区のフェリーふ頭です。上記A・B岸壁の諸元は青森航路のフェリー桟橋には適用しません。
- [函館市｜フェリー航路](https://www.city.hakodate.hokkaido.jp/docs/2014021200286/)のオープンデータを当シミュレーターが要約・加工し、青森航路を掲載しました。[市の著作権・免責事項・リンク](https://www.city.hakodate.hokkaido.jp/docs/2014021000114/)に従い、別資料への同一の利用許諾は想定していません。

<a id="niigata"></a>

## 新潟港・西港

- [新潟県｜新潟西港の施設一覧](https://www.pref.niigata.lg.jp/sec/niigata_kouwan/1356847017999.html)の万代島信濃川右岸第1・第2バースは各193 m、水深7.5 m、係船能力は各6,000 DWT・1隻です。DWTは載貨重量トンです。
- [新潟市｜新潟港の概要](https://www.city.niigata.lg.jp/kurashi/doro/port/port.html)で西港から佐渡・北海道へのカーフェリーを確認しました。航路は西港全体の紹介です。
- [代表点](../data/niigata.json)は新潟西港です。[新潟県の著作権・リンク等](https://www.pref.niigata.lg.jp/site/userguide/chosakuken.html)は著作物の無断転載や改変を制限しています。

<a id="maizuru"></a>

## 舞鶴港・西港

- [京都舞鶴港｜港湾施設](https://www.port.maizuru.kyoto.jp/port/facilities)と[京都府｜ふ頭・岸壁等一覧表](https://www.pref.kyoto.jp/kowan/documents/02siryou-itiran.pdf#page=1)を参照しました。舞鶴国際ふ頭1号岸壁は350 m・水深14 m、係船能力55,000重量トン・1隻です。同ふ頭の上屋ではコンテナ貨物や珪砂を扱います。
- [京都舞鶴港｜クルーズ客船の乗り場](https://www.port.maizuru.kyoto.jp/cruise/caraccess)で西港の客船利用を確認しました。国際ふ頭1号岸壁を客船専用とする意味はありません。
- [代表点](../data/maizuru.json)は舞鶴西港です。京都府の利用条件は東港と共通です。

<a id="maizurueast"></a>

## 舞鶴東港

- [京都舞鶴港｜港湾施設](https://www.port.maizuru.kyoto.jp/port/facilities)では前島ふ頭2号岸壁が250 m・水深9 mです。[京都府の施設一覧](https://www.pref.kyoto.jp/kowan/documents/02siryou-itiran.pdf#page=1)には8 m、[府の施設整備資料](https://www.pref.kyoto.jp/trade/documents/150226siryou.pdf#page=8)には8 mから9 mへの増深の記載があります。水深を一部確認として両資料の差を示しました。
- [京都府｜前島ふ頭](https://www.pref.kyoto.jp/kowanji/documents/maezima.pdf#page=2)には全長224.8 mのフェリーの紹介があります。[舞鶴市｜定期航路](https://www.city.maizuru.kyoto.jp/shigoto/0000009157.html)で小樽航路を確認しました。品目別内訳は未確認です。
- [代表点](../data/maizuru.json)は舞鶴東港です。[京都府の著作権・リンク等](https://www.pref.kyoto.jp/copyright.html)は著作物の無断複製・転用を制限しています。

<a id="sendai"></a>

## 仙台塩釜港・仙台港区

- [国土交通省東北地方整備局｜高砂コンテナターミナル](https://www.pa.thr.mlit.go.jp/shiogama/120/R8/20261120/tohoku_CNP_kouhushiki.pdf#page=2)の概要によると、岸壁総延長830 mのうち、水深12 mと14 mの区間があります。
- [国土交通省東北地方整備局 塩釜港湾・空港整備事務所｜仙台港区](https://www.pa.thr.mlit.go.jp/shiogama/020/030/index.html)で、中野地区の完成自動車・RORO貨物などを確認しました。[宮城県｜フェリー埠頭の現況](https://www.pref.miyagi.jp/documents/16133/227277.pdf#page=68)の苫小牧・名古屋航路は中野地区のフェリー埠頭の情報です。
- [代表点](../data/sendai.json)は仙台港区です。[宮城県の利用条件](https://www.pref.miyagi.jp/soshiki/kohou/site-riyou.html)は著作物の無断複製・転用を制限しています。

<a id="oarai"></a>

## 茨城港・大洗港区

- [茨城県｜Ports of Ibaraki 2026 大洗港区](https://www.pref.ibaraki.jp/doboku/kowan/documents/17-18_portsofibaraki2026.pdf#page=1)の公共施設表を使用しました。第3埠頭の中央G（東）は300 m、中央H（西）は270 mで、いずれも水深8 m・係船能力5,000 DWT・1隻です。
- [茨城県｜大洗港フェリー案内](https://www.pref.ibaraki.jp/doboku/ibako/okoku/009ferryinfo.html)で、苫小牧航路、乗用車やトラックの利用を確認しました。
- [代表点](../data/oarai.json)は大洗港区です。[茨城県のサイトポリシー](https://www.pref.ibaraki.jp/bugai/koho/kenmin/misc/shitepolicy.html)は著作物の無断転用を制限しています。

## 共通の出典と利用範囲

[港則法第16条](https://laws.e-gov.go.jp/law/323AC0000000174)の港内・港界付近での速力に関する原則を表示しています。各港の数値上限はこの資料からは確定できません。水先の対象と乗船場所は[水先法施行令](https://laws.e-gov.go.jp/law/339CO0000000354)と[既存の乗船場所データに記載した資料](../src/pilot-boarding.js)を参照してください。乗船位置は港名の表示点と異なります。

発行者名とリンクを付け、各資料から数値や事実を選んで独自に記述しました。[国土交通省東北地方整備局の利用条件](https://www.thr.mlit.go.jp/tohokunet/toriatukai.htm)は無断転載を制限しています。個別の再配布許諾が確認できない資料を含め、原文・表・写真・図面・PDFは配布していません。
