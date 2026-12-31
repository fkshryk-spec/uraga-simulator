# 港名と港の基本情報・出典一覧

> **対象**　地形・建物・設備・資料 ／ 港名と港の基本情報・出典一覧
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

3D画面で港名を押すと港の基本情報が開きます。「＋数字」は周囲の港をまとめたものです。ミニマップの「港名」で表示を切り替え、「港一覧」から視界外の港を探せます。

**実航海には使用できません。** 港区・桟橋を含む196地点を収録。個別の岸壁や港の資料を照合した26地点を含みます。仕様の出典を紐付けられなかった39地点は「未確認」です。港名を検索して、各項目の原資料を確認できます。

- [東京湾西岸](harbour-west.md) ／ [東京湾東岸・横須賀・ハバナ](harbour-east.md) ／ [辰巳・名古屋・北海道・東北・新潟・舞鶴・大洗](harbour-japan.md) ／ [フロリダ・マリエル・豪州](harbour-overseas.md)
- [海域別の景観と利用条件](scenery-sources.md) ／ [地形の照合](harbour-terrain-check.md) ／ [建物の位置の照合](harbour-footprints.md)
- [海上保安庁等の法規資料と対応項目](../src/regulatory-audit.js) ／ [海外港の資料](../src/foreign-audit.js) ／ [座標の対応表](../data/harbour-index.json)

## 位置・仕様の読み方

「確認済み」は資料中の対象施設・条件に限ります。「一部確認」は対象、時点、条件に未確認部分があります。「未確認」は制限なしを意味しません。港全体の表示は、全項目の確認がそろった場合だけ「確認済み」です。この案内で船を制限したり、入港を許可したりしません。

座標は緯度、経度の順で地区の目印を示します。水先人の乗船点や着船点と区別してください。東京湾の[収録ふ頭](../src/bay-landmarks-data.js)とダーウィンのイーストアームふ頭では、見える位置を優先して同じ港名を表示します。パネルには対象岸壁と基準にした地点を明記しています。収録地図の出典・利用条件は[海域一覧](scenery-sources.md)と[クレジット](../CREDITS.md)を参照してください。名称・座標から特定できない建物の新設は行っていません。近景の屋根、窓、塗装、樹木、係船柱や防舷材などの間隔・外観は模擬用の推定です。

## 世界港湾索引と利用条件

[米国NGA World Port Index（WPI）](https://msi.nga.mil/Publications/WPI)の[項目の定義](https://msi.nga.mil/api/publications/download?key=16920959%2FSFH00000%2FWPI_Explanation_of_Data_Fields.pdf&type=view)を参照。公式配布元に接続できなかったため、[2026年10月28日保存のCSV写し](https://data.spatialworkflow.io/nga-world-port-index-2026-10-28.zip)を使用しました。保存日は現地の調査日を表しません。[抽出コード](../scripts/harbour-index.py)にファイルの検証値、名称を照合した港番号と使用列を収録しています。距離だけで隣接港の数値を割り当てることはありません。

港全体の貨物岸壁の最深値と船の最大寸法は別の記載項目です。同じふ頭で同時に成立する保証はありません。水先・VTS・荷役設備は有りの記載だけを参考とし、空欄や欠測のゼロから数値や利用可否を補っていません。個別の施設データを港全体の数値で補完することもありません。

[WPIの公開条件と免責](https://www.arcgis.com/sharing/rest/content/items/b04b76b94059436e93757c301c10026c/info/metadata/metadata.xml?format=default&output=html)に従いパブリックドメインの事実データを抜粋・加工しました。米国政府・国防長官・国家情報長官・NGAおよび同局長による許可、承認、推奨を受けたものではありません。米国政府・NGAは複製の品質、正確性や利用に責任を負いません。港別の当局資料は公開された事実の要約とリンクのみで、原資料・図版等の利用には各リンク先の条件が適用されます。

## 東京湾

<a id="kurihama"></a>

### 久里浜港

35.2200°N  139.7153°E　一部確認 ／ [収録地点](../data/places.json)

- [横須賀港・久里浜｜乗船位置](https://www.tokyobay-pilot.jp/guide/yosei_yokosuka.html)　乗船位置
- [横須賀港・久里浜｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [横須賀港・久里浜｜VTS・通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=42)　VTS・通報

<a id="kanaya"></a>

### 浜金谷港

35.1694°N  139.8174°E　一部確認 ／ [個別資料・位置](harbour-east.md#kanaya)

- [千葉県｜専用施設一覧 浜金谷港](https://www.pref.chiba.lg.jp/cs-kisarazu-k/shisetsu/senyou.html)　対象岸壁・岸壁長・岸壁水深

<a id="tatsumi"></a>

### 東京港・辰巳ふ頭

35.6408°N  139.8119°E　一部確認 ／ [個別資料・位置](harbour-japan.md#tatsumi)

- [東京都港湾局｜東京港の主な港湾施設](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_1#page=17)　対象岸壁・岸壁長・岸壁水深・対象船型
- [貨物輸送のご案内｜辰巳貨物営業所](https://www.tokaikisen.co.jp/cargo/)　対象岸壁・主な貨物
- [辰巳営業所｜案内図](https://www.tokaikisen.co.jp/cargo/pdf/tatsumi_map.pdf)　対象岸壁
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限

<a id="yokohama"></a>

### 横浜港

35.3966°N  139.6865°E　一部確認 ／ [個別資料・位置](harbour-west.md#yokohama)

- [横浜市｜南本牧ふ頭](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html)　対象岸壁・岸壁長・岸壁水深・主な貨物
- [東京湾海上交通センター｜利用の手引き](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18)　VTS・通報・速力制限
- [e-Gov｜水先法施行令](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [海上保安庁海洋情報部｜強制水先区](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-06.pdf#page=7)　水先
- [東京湾水先区水先人会｜横浜・川崎区](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)　乗船位置
- [横浜市｜南本牧の寄港実績](https://www.city.yokohama.lg.jp/city-info/yokohamashi/yokohamako/kkihon/keikaku/yamashita/joi/kentouiinkai.files/gakushikikaigisiryoR051130.pdf#page=33)　対象船型
- [横浜市｜客船ターミナル](https://www.city.yokohama.lg.jp/kanko-bunka/minato/kyakusen/terminal.html)　客船・フェリー

<a id="kawasaki"></a>

### 川崎港

35.4913°N  139.7384°E　一部確認 ／ [個別資料・位置](harbour-west.md#kawasaki)

- [川崎市｜川崎港コンテナターミナル](https://www.city.kawasaki.jp/580/page/0000022057.html)　対象岸壁・岸壁長・岸壁水深・対象船型・水先・主な貨物
- [東京湾海上交通センター｜利用の手引き](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18)　VTS・通報・速力制限
- [e-Gov｜水先法施行令](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [海上保安庁海洋情報部｜強制水先区](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-06.pdf#page=7)　水先
- [東京湾水先区水先人会｜横浜・川崎区](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)　乗船位置
- [川崎市｜川崎港クルーズツアー](https://www.city.kawasaki.jp/kawasaki/cmsfiles/contents/0000175/175422/kawasakiport.pdf)　客船・フェリー

<a id="tokyo"></a>

### 東京港

35.6022°N  139.7683°E　一部確認 ／ [個別資料・位置](harbour-west.md#tokyo)

- [東京港埠頭｜大井コンテナ埠頭](https://www.tptc.co.jp/guide/oi/about)　対象岸壁・岸壁長・岸壁水深・対象船型・主な貨物
- [東京湾海上交通センター｜利用の手引き](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18)　VTS・通報・速力制限
- [e-Gov｜水先法施行令](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [海上保安庁海洋情報部｜強制水先区](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-06.pdf#page=7)　水先
- [東京湾水先区水先人会｜東京区](https://tokyobay-pilot.jp/guide/yosei_tokyo.html)　乗船位置
- [東京湾水先区水先人会｜バース別引受基準](https://www.tokyobay-pilot.jp/guide/tkberthhikiuke.html)　岸壁水深・最大喫水
- [東京港埠頭｜竹芝客船ターミナル](https://www.tptc.co.jp/terminal/guide/takeshiba)　客船・フェリー
- [東京港埠頭｜東京港フェリーターミナル](https://www.tptc.co.jp/terminal/guide/ferry)　客船・フェリー

<a id="kimitsu"></a>

### 木更津港・君津地区

35.3523°N  139.8310°E　一部確認 ／ [個別資料・位置](harbour-east.md#kimitsu)

- [千葉県｜地区ごとの概要（木更津港）](https://www.pref.chiba.lg.jp/cs-kisarazu-k/shoukai/gaiyou/chiku.html)　対象岸壁・主な貨物
- [千葉県｜木更津港・君津地区](https://www.pref.chiba.lg.jp/kouwan/news/documents/26kisarazuall.pdf#page=6)　対象岸壁
- [千葉県｜木更津港の主要施設（10ページ）](https://www.pref.chiba.lg.jp/kouwan/shingikai/chiba-cnp/documents/260331cnpkeikaku.pdf#page=10)　対象岸壁

<a id="futtsu"></a>

### 木更津港・富津地区

35.3253°N  139.8188°E　一部確認 ／ [個別資料・位置](harbour-east.md#futtsu)

- [千葉県｜木更津港 富津地区 公共ふ頭](https://www.pref.chiba.lg.jp/kouwan/futou/kisarazu/futtsu.html)　対象岸壁・岸壁長・岸壁水深・対象船型

<a id="tateyama"></a>

### 館山港

34.9867°N  139.8517°E　一部確認 ／ [個別資料・位置](harbour-east.md#tateyama)

- [千葉県｜公共ふ頭 館山港](https://www.pref.chiba.lg.jp/kouwan/futou/tateyama.html)　対象岸壁・岸壁長・岸壁水深・対象船型・主な貨物

<a id="chiba"></a>

### 千葉港

35.5942°N  140.0953°E　一部確認 ／ [個別資料・位置](harbour-east.md#chiba)

- [千葉県｜千葉中央ふ頭・千葉出洲ふ頭](https://www.pref.chiba.lg.jp/kouwan/futou/chiba/dezu.html)　対象岸壁・岸壁長・岸壁水深・対象船型・主な貨物
- [千葉市｜旅客船運航情報](https://www.city.chiba.jp/toshi/toshi/machizukuri/umibe_minato/unkoujoho.html)　客船・フェリー
- [e-Gov｜水先法 第35条](https://laws.e-gov.go.jp/law/324AC0000000121)　水先
- [e-Gov｜水先法施行令 第5条・別表第二](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [東京湾水先区水先人会｜千葉・木更津](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)　乗船位置
- [海上保安庁｜東京湾海上交通センター・入域通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=22)　VTS・通報
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [海上保安庁｜千葉港の管制信号](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=11)　VTS・通報
- [海上保安庁｜千葉港の事前通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=17)　VTS・通報

<a id="yokosuka"></a>

### 横須賀港

35.2828°N  139.6783°E　一部確認 ／ [個別資料・位置](harbour-east.md#yokosuka)

- [横須賀市｜新港ふ頭](https://www.city.yokosuka.kanagawa.jp/5820/minato/guide_wharves/shin.html)　対象岸壁・岸壁長・岸壁水深・対象船型・水先・主な貨物・客船・フェリー
- [e-Gov｜水先法 第35条](https://laws.e-gov.go.jp/law/324AC0000000121)　水先
- [e-Gov｜水先法施行令 第5条・別表第二](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [東京湾水先区水先人会｜横須賀港](https://www.tokyobay-pilot.jp/guide/yosei_yokosuka.html)　乗船位置
- [海上保安庁｜東京湾海上交通センター・入域通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=22)　VTS・通報
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限

<a id="kisarazu"></a>

### 木更津港

35.3681°N  139.8896°E　一部確認 ／ [個別資料・位置](harbour-east.md#kisarazu)

- [千葉県｜木更津南部地区](https://www.pref.chiba.lg.jp/kouwan/futou/kisarazu/nanbu.html)　対象岸壁・岸壁長・岸壁水深・対象船型・主な貨物
- [千葉県｜木更津港のクルーズ船寄港実績](https://www.pref.chiba.lg.jp/kouwan/press/2024/documents/21-yakuwari.pdf#page=23)　客船・フェリー
- [e-Gov｜水先法 第35条](https://laws.e-gov.go.jp/law/324AC0000000121)　水先
- [e-Gov｜水先法施行令 第5条・別表第二](https://laws.e-gov.go.jp/law/339CO0000000354)　水先
- [東京湾水先区水先人会｜千葉・木更津](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)　乗船位置
- [海上保安庁｜東京湾海上交通センター・入域通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=22)　VTS・通報
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限

## 日本の各港・島・海峡

<a id="miyako"></a>

### 宮古島・平良港

24.8090°N  125.2680°E　一部確認 ／ [収録地点](../data/miyako.json) ／ [WPI 62510 · Hirara Ko](https://msi.nga.mil/Publications/WPI)

<a id="aomori"></a>

### 青森港・沖館

40.8462°N  140.7161°E　一部確認 ／ [個別資料・位置](harbour-japan.md#aomori) ／ [WPI 61270 · Aomori Ko](https://msi.nga.mil/Publications/WPI)

- [青森県｜令和6年 青森港港湾統計年報](https://www.pref.aomori.lg.jp/soshiki/kendo/ao-kokan/files/R6-port_statistics-pr.pdf#page=79)　対象岸壁・岸壁長・岸壁水深・対象船型
- [青森港湾事務所｜フェリーふ頭](https://www.pa.thr.mlit.go.jp/aomori/090/030/060/20200101025000.html)　主な貨物・客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [青森港・沖館｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="hakodate"></a>

### 函館港・港町

41.8076°N  140.7105°E　一部確認 ／ [個別資料・位置](harbour-japan.md#hakodate) ／ [WPI 61190 · Hakodate Ko](https://msi.nga.mil/Publications/WPI)

- [函館市｜港湾脱炭素化推進計画資料・施設別貨物](https://www.city.hakodate.hokkaido.jp/docs/2020102800153/file_contents/hakodatekoudatutanntokeikaku.pdf#page=17)　対象岸壁・岸壁長・岸壁水深・主な貨物
- [函館開発建設部｜港町ふ頭](https://www.hkd.mlit.go.jp/hk/tikkou/m8lgt80000000e7d.html)　対象船型・客船・フェリー
- [函館市｜フェリー航路](https://www.city.hakodate.hokkaido.jp/docs/2014021200286/)　客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [函館港・港町｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/304/304-2025-01.pdf#page=5)　乗船位置
- [函館港・港町｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="niigata"></a>

### 新潟港・西港

37.9500°N  139.0670°E　一部確認 ／ [個別資料・位置](harbour-japan.md#niigata) ／ [WPI 61870 · Niigata Ko](https://msi.nga.mil/Publications/WPI)

- [新潟県｜新潟西港の施設一覧](https://www.pref.niigata.lg.jp/sec/niigata_kouwan/1356847017999.html)　対象岸壁・岸壁長・岸壁水深・対象船型
- [新潟市｜新潟港の概要](https://www.city.niigata.lg.jp/kurashi/doro/port/port.html)　主な貨物・客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [新潟港・西港｜乗船位置](https://www.pilot.or.jp/districts/guide/guide15.html)　乗船位置
- [新潟港・西港｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="maizuru"></a>

### 舞鶴港・西港

35.4610°N  135.3200°E　一部確認 ／ [個別資料・位置](harbour-japan.md#maizuru) ／ [WPI 61800 · Maizuru Ko](https://msi.nga.mil/Publications/WPI)

- [京都舞鶴港｜港湾施設](https://www.port.maizuru.kyoto.jp/port/facilities)　対象岸壁・岸壁長・岸壁水深・主な貨物
- [京都府｜ふ頭・岸壁等一覧表](https://www.pref.kyoto.jp/kowan/documents/02siryou-itiran.pdf#page=1)　対象岸壁・岸壁長・岸壁水深・対象船型
- [京都舞鶴港｜クルーズ客船の乗り場](https://www.port.maizuru.kyoto.jp/cruise/caraccess)　客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [舞鶴港・西港｜乗船位置](https://www.pilot.or.jp/districts/guide/guide22.html)　乗船位置
- [舞鶴港・西港｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="sendai"></a>

### 仙台塩釜港・仙台区

38.2742°N  141.0178°E　一部確認 ／ [個別資料・位置](harbour-japan.md#sendai) ／ [WPI 61350 · Sendai-Shiogama](https://msi.nga.mil/Publications/WPI)

- [東北地方整備局｜高砂コンテナターミナル](https://www.pa.thr.mlit.go.jp/shiogama/120/R8/20261120/tohoku_CNP_kouhushiki.pdf#page=2)　対象岸壁・岸壁長・岸壁水深・主な貨物
- [塩釜港湾・空港整備事務所｜仙台港区](https://www.pa.thr.mlit.go.jp/shiogama/020/030/index.html)　主な貨物・客船・フェリー
- [宮城県｜フェリー埠頭の現況](https://www.pref.miyagi.jp/documents/16133/227277.pdf#page=68)　客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [仙台塩釜港・仙台区｜乗船位置](https://www.pilot.or.jp/districts/guide/guide9.html)　乗船位置
- [仙台塩釜港・仙台区｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="oarai"></a>

### 大洗港

36.3087°N  140.5751°E　一部確認 ／ [個別資料・位置](harbour-japan.md#oarai)

- [茨城県｜大洗港区の公共港湾施設](https://www.pref.ibaraki.jp/doboku/kowan/documents/17-18_portsofibaraki2026.pdf#page=1)　対象岸壁・岸壁長・岸壁水深・対象船型
- [茨城県｜大洗港フェリー案内](https://www.pref.ibaraki.jp/doboku/ibako/okoku/009ferryinfo.html)　主な貨物・客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [大洗港｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="maizurueast"></a>

### 舞鶴東港

35.4860°N  135.3840°E　一部確認 ／ [個別資料・位置](harbour-japan.md#maizurueast) ／ [WPI 61800 · Maizuru Ko](https://msi.nga.mil/Publications/WPI)

- [京都舞鶴港｜港湾施設](https://www.port.maizuru.kyoto.jp/port/facilities)　対象岸壁・岸壁長・岸壁水深
- [京都府｜ふ頭・岸壁等一覧表](https://www.pref.kyoto.jp/kowan/documents/02siryou-itiran.pdf#page=1)　対象岸壁・岸壁長・岸壁水深
- [京都府｜前島ふ頭](https://www.pref.kyoto.jp/kowanji/documents/maezima.pdf#page=2)　対象船型・客船・フェリー
- [京都府｜前島ふ頭の増深](https://www.pref.kyoto.jp/trade/documents/150226siryou.pdf#page=8)　岸壁水深
- [舞鶴市｜定期航路](https://www.city.maizuru.kyoto.jp/shigoto/0000009157.html)　主な貨物・客船・フェリー
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限
- [舞鶴港・東港｜乗船位置](https://www.pilot.or.jp/districts/guide/guide22.html)　乗船位置
- [舞鶴港・東港｜水先](https://laws.e-gov.go.jp/law/339CO0000000354)　水先

<a id="toba"></a>

### 鳥羽港

34.4903°N  136.8449°E　一部確認 ／ [収録地点](../data/irago.json) ／ [WPI 61500 · Toba](https://msi.nga.mil/Publications/WPI)

<a id="iragoport"></a>

### 伊良湖港

34.5856°N  137.0215°E　未確認 ／ [収録地点](../data/irago.json)

<a id="morozaki"></a>

### 師崎港

34.6977°N  136.9725°E　未確認 ／ [収録地点](../data/irago.json)

<a id="kamishima"></a>

### 神島港

34.5503°N  136.9805°E　未確認 ／ [収録地点](../data/irago.json)

<a id="oma"></a>

### 大間港

41.5262°N  140.8989°E　未確認 ／ [収録地点](../data/tsugaru.json)

<a id="wakinosawa"></a>

### 脇野沢港

41.1448°N  140.8267°E　未確認 ／ [収録地点](../data/tsugaru.json)

<a id="kanita"></a>

### 蟹田港

41.0492°N  140.6466°E　未確認 ／ [収録地点](../data/tsugaru.json)

<a id="izuhara"></a>

### 厳原港

34.1980°N  129.2930°E　一部確認 ／ [収録地点](../data/tsushimaRun.json) ／ [WPI 62440 · Izuhara](https://msi.nga.mil/Publications/WPI)

<a id="hitakatsu"></a>

### 比田勝港

34.6570°N  129.4660°E　未確認 ／ [収録地点](../data/tsushimaRun.json)

<a id="hakata"></a>

### 博多港

33.6080°N  130.3960°E　一部確認 ／ [収録地点](../data/tsushimaRun.json) ／ [WPI 62430 · Hakata](https://msi.nga.mil/Publications/WPI)

<a id="ryotsu"></a>

### 両津港

38.0800°N  138.4420°E　一部確認 ／ [収録地点](../data/sadoRun.json) ／ [WPI 61890 · Ryotu Ko](https://msi.nga.mil/Publications/WPI)

<a id="ogi"></a>

### 小木港

37.8140°N  138.2800°E　未確認 ／ [収録地点](../data/sadoRun.json)

<a id="motomachi"></a>

### 元町港

34.7500°N  139.3500°E　未確認 ／ [収録地点](../data/izuRun.json)

<a id="okada"></a>

### 岡田港

34.7900°N  139.3900°E　未確認 ／ [収録地点](../data/izuRun.json)

<a id="miike"></a>

### 三池港

34.0800°N  139.5600°E　未確認 ／ [収録地点](../data/izuRun.json)

<a id="mikura"></a>

### 御蔵島港

33.8900°N  139.5900°E　未確認 ／ [収録地点](../data/izuRun.json)

<a id="futami"></a>

### 二見港

27.0950°N  142.1960°E　未確認 ／ [収録地点](../data/ogasawara.json)

<a id="jetty0"></a>

### 切串港・西沖

34.2847°N  132.4763°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty1"></a>

### 切串港・吹越

34.2880°N  132.4828°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty2"></a>

### 小用港

34.2482°N  132.4928°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty3"></a>

### 高田港

34.2369°N  132.4352°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty4"></a>

### 中町港

34.2239°N  132.4443°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty5"></a>

### 天応港

34.2925°N  132.5083°E　未確認 ／ [収録地点](../src/etajima-ports.js)

<a id="jetty6"></a>

### 広島港・宇品

34.3520°N  132.4556°E　一部確認 ／ [収録地点](../src/etajima-ports.js) ／ [WPI 61650 · Hiroshima](https://msi.nga.mil/Publications/WPI)

<a id="jetty7"></a>

### 呉港・中央桟橋

34.2404°N  132.5558°E　一部確認 ／ [収録地点](../src/etajima-ports.js) ／ [WPI 61640 · Kure](https://msi.nga.mil/Publications/WPI)

<a id="mizushima"></a>

### 水島港

34.4860°N  133.7480°E　一部確認 ／ [収録地点](../src/bisan-ports.js) ／ [WPI 61595 · Mizushima Ko](https://msi.nga.mil/Publications/WPI)

<a id="tamashima"></a>

### 水島港・玉島地区

34.4820°N  133.6740°E　一部確認 ／ [収録地点](../src/bisan-ports.js) ／ [WPI 61595 · Mizushima Ko](https://msi.nga.mil/Publications/WPI)

<a id="uno"></a>

### 宇野港

34.4885°N  133.9510°E　一部確認 ／ [収録地点](../src/bisan-ports.js) ／ [WPI 61580 · Uno Ko](https://msi.nga.mil/Publications/WPI)

<a id="takamatsu"></a>

### 高松港

34.3550°N  134.0520°E　一部確認 ／ [収録地点](../src/bisan-ports.js) ／ [WPI 61940 · Takamatsu](https://msi.nga.mil/Publications/WPI)

<a id="okayama"></a>

### 岡山港

34.5980°N  133.9750°E　未確認 ／ [収録地点](../src/bisan-ports.js)

<a id="shimonoseki"></a>

### 下関港

33.9333°N  130.9333°E　一部確認 ／ WPIの代表点 ／ [WPI 61700 · Shimonoseki](https://msi.nga.mil/Publications/WPI)

- [関門海峡・早鞆瀬戸｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-08.pdf#page=5)　乗船位置
- [関門海峡・早鞆瀬戸｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [関門海峡・早鞆瀬戸｜VTS・通報](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3)　VTS・通報・速力制限
- [関門海峡・早鞆瀬戸｜対象船型](http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5)　対象船型

<a id="moji"></a>

### 門司港

33.9500°N  130.9667°E　一部確認 ／ WPIの代表点 ／ [WPI 62140 · Moji Ko](https://msi.nga.mil/Publications/WPI)

- [関門海峡・早鞆瀬戸｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-08.pdf#page=5)　乗船位置
- [関門海峡・早鞆瀬戸｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [関門海峡・早鞆瀬戸｜VTS・通報](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3)　VTS・通報・速力制限
- [関門海峡・早鞆瀬戸｜対象船型](http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5)　対象船型

<a id="kokura"></a>

### 小倉港区

33.8833°N  130.8833°E　一部確認 ／ WPIの代表点 ／ [WPI 62130 · Kokura Ko](https://msi.nga.mil/Publications/WPI)

- [関門海峡・早鞆瀬戸｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-08.pdf#page=5)　乗船位置
- [関門海峡・早鞆瀬戸｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [関門海峡・早鞆瀬戸｜VTS・通報](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3)　VTS・通報・速力制限
- [関門海峡・早鞆瀬戸｜対象船型](http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5)　対象船型

<a id="tobata"></a>

### 戸畑港区

33.9167°N  130.8167°E　一部確認 ／ WPIの代表点 ／ [WPI 62115 · Tobata](https://msi.nga.mil/Publications/WPI)

- [関門海峡・早鞆瀬戸｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-08.pdf#page=5)　乗船位置
- [関門海峡・早鞆瀬戸｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [関門海峡・早鞆瀬戸｜VTS・通報](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3)　VTS・通報・速力制限
- [関門海峡・早鞆瀬戸｜対象船型](http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5)　対象船型

<a id="wakamatsu"></a>

### 若松港区

33.9000°N  130.8167°E　一部確認 ／ WPIの代表点 ／ [WPI 62120 · Wakamatsu Ko](https://msi.nga.mil/Publications/WPI)

- [関門海峡・早鞆瀬戸｜乗船位置](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-08.pdf#page=5)　乗船位置
- [関門海峡・早鞆瀬戸｜水先](https://www.pilot.or.jp/districts/outline.html)　水先
- [関門海峡・早鞆瀬戸｜VTS・通報](https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3)　VTS・通報・速力制限
- [関門海峡・早鞆瀬戸｜対象船型](http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5)　対象船型

<a id="osaka"></a>

### 大阪港

34.6500°N  135.4333°E　一部確認 ／ WPIの代表点 ／ [WPI 61550 · Osaka](https://msi.nga.mil/Publications/WPI)

<a id="kobe"></a>

### 神戸港

34.6500°N  135.1833°E　一部確認 ／ WPIの代表点 ／ [WPI 61560 · Kobe](https://msi.nga.mil/Publications/WPI)

<a id="himeji"></a>

### 姫路港

34.7500°N  134.6333°E　一部確認 ／ WPIの代表点 ／ [WPI 61567 · Himeji](https://msi.nga.mil/Publications/WPI)

<a id="nagoya"></a>

### 名古屋港

35.0667°N  136.8667°E　一部確認 ／ [個別資料・位置](harbour-japan.md#nagoya) ／ [WPI 61480 · Nagoya Ko](https://msi.nga.mil/Publications/WPI)

- [名古屋港管理組合｜金城ふ頭の岸壁](https://www.port-of-nagoya.jp/english/aboutport/facilities/1001388.html)　対象岸壁・岸壁長・岸壁水深・対象船型・主な貨物
- [名古屋港管理組合｜客船案内](https://www.port-of-nagoya.jp/kanko/senpaku/cruiseguide/1004445.html)　客船・フェリー
- [海上保安庁｜名古屋港海上交通センター](https://www6.kaiho.mlit.go.jp/nagoyako/info/tebiki/tebiki202507jpn.pdf)　VTS・通報
- [第四管区海上保安本部｜伊勢湾の水先](https://www.kaiho.mlit.go.jp/04kanku/safety/item/pdf/2syo_000.pdf#page=6)　水先
- [e-Gov｜港則法 第16条](https://laws.e-gov.go.jp/law/323AC0000000174)　速力制限

<a id="yokkaichi"></a>

### 四日市港

34.9667°N  136.6333°E　一部確認 ／ WPIの代表点 ／ [WPI 61490 · Yokkaichi](https://msi.nga.mil/Publications/WPI)

<a id="kinuura"></a>

### 衣浦港

34.8500°N  136.9500°E　一部確認 ／ WPIの代表点 ／ [WPI 61470 · Kinuura Ko](https://msi.nga.mil/Publications/WPI)

<a id="sakai"></a>

### 堺泉北港

34.5500°N  135.4333°E　一部確認 ／ WPIの代表点 ／ [WPI 61547 · Sakai-Senboku](https://msi.nga.mil/Publications/WPI)

<a id="wakayama"></a>

### 和歌山下津港

34.2000°N  135.1333°E　一部確認 ／ WPIの代表点 ／ [WPI 61545 · Wakayama-Shimotsu Ko](https://msi.nga.mil/Publications/WPI)

<a id="imabari"></a>

### 今治港

34.0667°N  133.0167°E　一部確認 ／ WPIの代表点 ／ [WPI 62070 · Imabari Ko](https://msi.nga.mil/Publications/WPI)

<a id="matsuyama"></a>

### 松山港

33.8500°N  132.7000°E　一部確認 ／ WPIの代表点 ／ [WPI 62030 · Matsuyama](https://msi.nga.mil/Publications/WPI)

<a id="sakaide"></a>

### 坂出港

34.3333°N  133.8500°E　一部確認 ／ WPIの代表点 ／ [WPI 62110 · Sakaide Ko](https://msi.nga.mil/Publications/WPI)

<a id="fukuyama"></a>

### 福山港

34.4333°N  133.4333°E　一部確認 ／ WPIの代表点 ／ [WPI 61605 · Fukuyama](https://msi.nga.mil/Publications/WPI)

<a id="niihama"></a>

### 新居浜港

33.9833°N  133.2833°E　一部確認 ／ WPIの代表点 ／ [WPI 62080 · Niihama](https://msi.nga.mil/Publications/WPI)

<a id="onomichi"></a>

### 尾道糸崎港

34.3833°N  133.1667°E　一部確認 ／ WPIの代表点 ／ [WPI 61630 · Onomichi-Itozaki](https://msi.nga.mil/Publications/WPI)

<a id="amagasaki"></a>

### 尼崎西宮芦屋港・尼崎

34.7000°N  135.3833°E　一部確認 ／ WPIの代表点 ／ [WPI 61555 · Amagasaki](https://msi.nga.mil/Publications/WPI)

<a id="uragaport"></a>

### 浦賀港

35.2420°N  139.7200°E　一部確認 ／ [個別資料・位置](harbour-japan.md#uragaport)

- [横須賀市｜浦賀レンガドック](https://www.city.yokosuka.kanagawa.jp/0810/uraga-dock.html)　対象岸壁・対象船型
- [浦賀の渡し｜運航案内](https://ponponsen.jp/)　客船・フェリー

## キューバ・米国

<a id="newyork"></a>

### ニューヨーク港

40.6901°N  74.0316°W　一部確認 ／ [収録地点](../data/newyork.json) ／ [WPI 7640 · New York City](https://msi.nga.mil/Publications/WPI)

- [ニューヨーク港｜水先](https://www.nysenate.gov/legislation/laws/NAV/88)　水先
- [ニューヨーク港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="losangeles"></a>

### ロサンゼルス港

33.7330°N  118.2670°W　一部確認 ／ [収録地点](../data/losangeles.json) ／ [WPI 16080 · Los Angeles](https://msi.nga.mil/Publications/WPI)

- [ロサンゼルス港｜水先](https://portoflosangeles.org/kmedia/getmedia/e8422394-263f-4972-8944-666ede90ed0b/SEC03#page=7)　水先
- [ロサンゼルス港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="longbeach"></a>

### ロングビーチ港

33.7370°N  118.2110°W　一部確認 ／ [収録地点](../data/longbeach.json) ／ [WPI 16070 · Long Beach](https://msi.nga.mil/Publications/WPI)

- [ロングビーチ港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="houston"></a>

### ヒューストン港

29.6140°N  94.9950°W　一部確認 ／ [収録地点](../data/houston.json)

- [ヒューストン港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="neworleans"></a>

### ニューオーリンズ港

29.9340°N  90.0710°W　一部確認 ／ [収録地点](../data/neworleans.json) ／ [WPI 8860 · New Orleans](https://msi.nga.mil/Publications/WPI)

- [ニューオーリンズ港｜水先](https://legis.la.gov/Legis/Law.aspx?d=92564)　水先
- [ニューオーリンズ港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="seattle"></a>

### シアトル港

47.5860°N  122.3580°W　一部確認 ／ [収録地点](../data/seattle.json) ／ [WPI 17730 · Seattle](https://msi.nga.mil/Publications/WPI)

- [シアトル港｜水先](https://app.leg.wa.gov/rcw/default.aspx?cite=88.16&full=true)　水先
- [シアトル港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="sanfrancisco"></a>

### サンフランシスコ港

37.7680°N  122.3840°W　一部確認 ／ [収録地点](../data/sanfrancisco.json) ／ [WPI 16300 · San Francisco](https://msi.nga.mil/Publications/WPI)

- [サンフランシスコ港｜水先](https://bopc.ca.gov/wp-content/uploads/sites/41/2016/08/NTSB-June-2015-in-FINAL-4-08-16.pdf#page=5)　水先
- [サンフランシスコ港｜VTS・通報](https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161)　VTS・通報

<a id="miami"></a>

### マイアミ港

25.7680°N  80.1640°W　一部確認 ／ [個別資料・位置](harbour-overseas.md#miami) ／ [WPI 8640 · Miami](https://msi.nga.mil/Publications/WPI)

- [マイアミ・デイド郡｜PortMiami 貨物岸壁](https://www.miamidade.gov/resources-port/documents/tariff/port-tariff.pdf#page=70)　対象岸壁・岸壁長・岸壁水深
- [マイアミ・デイド郡｜客船ターミナル](https://www.miamidade.gov/resources-port/documents/tariff/port-tariff.pdf#page=71)　客船・フェリー
- [マイアミ・デイド郡｜コンテナ船寄港実績](https://www.miamidade.gov/global/release.page?Mduid_release=rel1668783773555476)　対象船型・主な貨物
- [米国NOAA｜Coast Pilot 4 第10章・マイアミ](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_C10_WEB.pdf#page=29)　乗船位置・VTS・通報
- [フロリダ州｜州法310.141](https://www.flsenate.gov/Laws/Statutes/2026/310.141)　水先

<a id="everglades"></a>

### ポート・エバーグレーズ

26.0937°N  80.1180°W　一部確認 ／ [個別資料・位置](harbour-overseas.md#everglades) ／ [WPI 8630 · Port Everglades](https://msi.nga.mil/Publications/WPI)

- [港湾局｜客船ターミナル2](https://www.porteverglades.net/cruise/terminals/terminal-2/)　対象岸壁・岸壁長・岸壁水深
- [港湾局｜貨物](https://www.porteverglades.net/cargo/)　主な貨物
- [港湾局｜クルーズと高速フェリー](https://www.porteverglades.net/cruise/)　客船・フェリー
- [米国NOAA｜Coast Pilot 4 第10章・エバーグレーズ](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_WEB.pdf#page=342)　乗船位置・VTS・通報
- [フロリダ州｜州法310.141](https://www.flsenate.gov/Laws/Statutes/2026/310.141)　水先
- [港湾局｜大型貨物船の寄港実績](https://www.porteverglades.net/articles/post/water-depth-challenges-impact-largest-cargo-ship-to-call-port-everglades/)　対象船型

<a id="mariel"></a>

### マリエル港

23.0045°N  82.7613°W　一部確認 ／ [個別資料・位置](harbour-overseas.md#mariel) ／ [WPI 10090 · Mariel](https://msi.nga.mil/Publications/WPI)

- [JICA｜マリエル港の施設表](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=4)　対象岸壁・岸壁長・最大喫水・主な貨物
- [米国NGA｜Pub.147 マリエルの係留施設](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=57)　対象岸壁・岸壁長・岸壁水深・最大船長・対象船型
- [米国NGA｜Pub.147 マリエルの乗船位置](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=56)　乗船位置

<a id="cienfuegos"></a>

### シエンフエゴス港

22.1250°N  80.4730°W　一部確認 ／ [収録地点](../data/cubaLoop.json) ／ [WPI 10540 · Cienfuegos](https://msi.nga.mil/Publications/WPI)

<a id="santiago"></a>

### サンティアゴ・デ・クーバ港

20.0070°N  75.8620°W　一部確認 ／ [収録地点](../data/cubaLoop.json) ／ [WPI 10370 · Santiago De Cuba](https://msi.nga.mil/Publications/WPI)

<a id="gerona"></a>

### ヌエバ・ヘローナ港

21.9158°N  82.8018°W　一部確認 ／ [収録地点](../data/cubaLoop.json) ／ [WPI 10550 · Nueva Gerona](https://msi.nga.mil/Publications/WPI)

<a id="havana"></a>

### ハバナ港

23.1378°N  82.3468°W　一部確認 ／ [個別資料・位置](harbour-east.md#havana)

- [米国NGA｜Pub.147 ハバナの係留施設](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=58)　対象岸壁・岸壁長・岸壁水深・最大船長・最大喫水・対象船型
- [米国NGA｜Pub.147 入港・水先・速力](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=59)　水先・VTS・通報・速力制限
- [キューバ運輸省｜決議03/08（FAOLEX）](https://faolex.fao.org/docs/pdf/cub79900.pdf#page=2)　水先・乗船位置
- [JICA｜ハバナ港の施設と船型](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=6)　対象岸壁・最大船長・最大喫水・主な貨物
- [JICA｜客船ターミナルと渡船](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=7)　対象岸壁・客船・フェリー

## 黒海・アゾフ海と周辺

<a id="odesa"></a>

### オデーサ港

46.5000°N  30.7500°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43650 · Odesa](https://msi.nga.mil/Publications/WPI)

<a id="chornomorsk"></a>

### チョルノモルスク港

46.3100°N  30.6500°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43645 · Illichivsk](https://msi.nga.mil/Publications/WPI)

<a id="pivdennyi"></a>

### ピウデンニー港

46.6100°N  31.0200°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43655 · Yuzhnyy](https://msi.nga.mil/Publications/WPI)

<a id="mykolaiv"></a>

### ムィコラーイウ港

46.9500°N  31.9900°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43670 · Mykolayiv](https://msi.nga.mil/Publications/WPI)

<a id="kherson"></a>

### ヘルソン港

46.6240°N  32.6100°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43680 · Kherson](https://msi.nga.mil/Publications/WPI)

<a id="izmail"></a>

### イズマイール港

45.3350°N  28.8400°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43625 · Izmayil](https://msi.nga.mil/Publications/WPI)

<a id="sevastopol"></a>

### セヴァストポリ港

44.6100°N  33.5200°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43760 · Sevastopol](https://msi.nga.mil/Publications/WPI)

<a id="yalta"></a>

### ヤルタ港

44.4900°N  34.1700°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43790 · Yalta](https://msi.nga.mil/Publications/WPI)

<a id="feodosiya"></a>

### フェオドシヤ港

45.0260°N  35.3900°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43850 · Feodosiya](https://msi.nga.mil/Publications/WPI)

<a id="kerch"></a>

### ケルチ港

45.3500°N  36.4800°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43900 · Kerch](https://msi.nga.mil/Publications/WPI)

<a id="berdyansk"></a>

### ベルジャーンシク港

46.7450°N  36.7800°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44000 · Berdyansk](https://msi.nga.mil/Publications/WPI)

<a id="mariupol"></a>

### マリウポリ港

47.0550°N  37.5500°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44010 · Mariupol](https://msi.nga.mil/Publications/WPI)

<a id="constanta"></a>

### コンスタンツァ港

44.1450°N  28.6500°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43560 · Constanta](https://msi.nga.mil/Publications/WPI)

<a id="varna"></a>

### ヴァルナ港

43.1900°N  27.9160°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43510 · Varna](https://msi.nga.mil/Publications/WPI)

<a id="burgas"></a>

### ブルガス港

42.4800°N  27.4800°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43500 · Burgas](https://msi.nga.mil/Publications/WPI)

<a id="istanbul"></a>

### イスタンブール港

41.0100°N  28.9800°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 43420 · Istanbul](https://msi.nga.mil/Publications/WPI)

<a id="samsun"></a>

### サムスン港

41.3000°N  36.3400°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44450 · Samsun](https://msi.nga.mil/Publications/WPI)

<a id="trabzon"></a>

### トラブゾン港

41.0060°N  39.7400°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44390 · Trabzon](https://msi.nga.mil/Publications/WPI)

<a id="batumi"></a>

### バトゥミ港

41.6550°N  41.6520°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44350 · Batumi](https://msi.nga.mil/Publications/WPI)

<a id="poti"></a>

### ポティ港

42.1500°N  41.6500°E　未確認 ／ [収録地点](../data/blackFree.json)

<a id="novorossiysk"></a>

### ノヴォロシースク港

44.7200°N  37.7900°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44200 · Novorossiysk](https://msi.nga.mil/Publications/WPI)

<a id="sochi"></a>

### ソチ港

43.5800°N  39.7190°E　一部確認 ／ [収録地点](../data/blackFree.json) ／ [WPI 44240 · Sochi](https://msi.nga.mil/Publications/WPI)

<a id="agigea"></a>

### アジジャ南港

44.0962°N  28.6674°E　未確認 ／ [収録地点](../data/blacksea.json)

<a id="tomis"></a>

### トミス港

44.1769°N  28.6635°E　未確認 ／ [収録地点](../data/blacksea.json)

<a id="galata"></a>

### ガラタポート

41.0232°N  28.9793°E　未確認 ／ [収録地点](../data/bosporus.json)

<a id="besiktas"></a>

### ベシクタシュ港

41.0400°N  29.0057°E　未確認 ／ [収録地点](../data/bosporus.json)

<a id="uskudar"></a>

### ユスキュダル港

41.0280°N  29.0158°E　未確認 ／ [収録地点](../data/bosporus.json)

<a id="kadikoy"></a>

### カドゥキョイ港

40.9914°N  29.0204°E　未確認 ／ [収録地点](../data/bosporus.json)

<a id="canakkale"></a>

### チャナッカレ港

40.1511°N  26.4023°E　一部確認 ／ [収録地点](../data/dardanelles.json) ／ [WPI 44690 · Canakkale](https://msi.nga.mil/Publications/WPI)

<a id="eceabat"></a>

### エジェアバト港

40.1841°N  26.3602°E　未確認 ／ [収録地点](../data/dardanelles.json) ／ [WPI 43370 · Eceabat](https://msi.nga.mil/Publications/WPI)

<a id="lapseki"></a>

### ラプセキ港

40.3481°N  26.6840°E　未確認 ／ [収録地点](../data/dardanelles.json)

<a id="gelibolu"></a>

### ゲリボル港

40.4071°N  26.6574°E　一部確認 ／ [収録地点](../data/dardanelles.json) ／ [WPI 43380 · Gelibolu](https://msi.nga.mil/Publications/WPI)

## オーストラリア・南太平洋

<a id="sydney"></a>

### シドニー港・ボタニー

33.9790°S  151.2110°E　一部確認 ／ [収録地点](../data/sydney.json) ／ [WPI 53655 · Botany Bay](https://msi.nga.mil/Publications/WPI)

- [シドニー港・ボタニー｜乗船位置](https://www.portauthoritynsw.com.au/sites/default/files/2025-10/Local%20Marine%20Notice%20023-2025%20Sydney%20%26%20Port%20Botany%20-%20Relocation%20of%20Pilot%20Boarding%20Ground%20for%20Port%20Jackson%20%28Sydney%29%20and%20Port%20Botany.pdf#page=1)　乗船位置
- [シドニー港・ボタニー｜水先](https://www.portauthoritynsw.com.au/sites/default/files/2025-07/Harbour%20Masters%20Directions%20in%20force%20July%202025.pdf#page=13)　水先
- [シドニー港・ボタニー｜VTS・通報](https://www.portauthoritynsw.com.au/sites/default/files/2025-07/Harbour%20Masters%20Directions%20in%20force%20July%202025.pdf#page=10)　VTS・通報
- [シドニー港・ボタニー｜対象船型](https://www.portauthoritynsw.com.au/sites/default/files/2025-07/Harbour%20Masters%20Directions%20in%20force%20July%202025.pdf#page=25)　対象船型

<a id="melbourne"></a>

### メルボルン港

37.8360°S  144.9130°E　一部確認 ／ [収録地点](../data/melbourne.json) ／ [WPI 54030 · Melbourne](https://msi.nga.mil/Publications/WPI)

- [メルボルン港｜乗船位置](https://www.ppsp.com.au/ports)　乗船位置
- [メルボルン港｜水先](https://ports.vic.gov.au/wp-content/uploads/mel-port-info-guide-6.pdf#page=60)　水先
- [メルボルン港｜VTS・通報](https://ports.vic.gov.au/wp-content/uploads/mel-harbour-masters-directions-13.1.pdf#page=74)　VTS・通報
- [メルボルン港｜速力制限](https://ports.vic.gov.au/wp-content/uploads/mel-harbour-masters-directions-13.1.pdf#page=82)　速力制限
- [メルボルン港｜対象船型](https://ports.vic.gov.au/wp-content/uploads/mel-harbour-masters-directions-13.1.pdf#page=38)　対象船型

<a id="brisbane"></a>

### ブリスベン港

27.3890°S  153.1640°E　一部確認 ／ [収録地点](../data/brisbane.json) ／ [WPI 53490 · Brisbane](https://msi.nga.mil/Publications/WPI)

- [ブリスベン港｜水先](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/c37ef504-92a5-4def-825b-345037e9a7d8/pages-from-brisbane_ppm_december_2026_sec-7.pdf?ETag=8f5f18846f81cff6c95cbaba6c25616e#page=1)　水先
- [ブリスベン港｜VTS・通報](https://www.amsa.gov.au/safety-navigation/navigating-coastal-waters/vts-areas-australia)　VTS・通報

<a id="fremantle"></a>

### フリーマントル港

32.0450°S  115.7460°E　一部確認 ／ [収録地点](../data/fremantle.json) ／ [WPI 54520 · Fremantle](https://msi.nga.mil/Publications/WPI)

- [フリーマントル港｜乗船位置](https://www.fremantleports.com.au/docs/default-source/shipping-docs/fpa-port-information-guide-2025.pdf#page=63)　乗船位置・水先
- [フリーマントル港｜VTS・通報](https://www.amsa.gov.au/safety-navigation/navigating-coastal-waters/vts-areas-australia)　VTS・通報
- [フリーマントル港｜対象船型](https://www.fremantleports.com.au/docs/default-source/shipping-docs/fpa-port-information-guide-2025.pdf#page=19)　対象船型

<a id="porthedland"></a>

### ポートヘッドランド港

20.3110°S  118.5670°E　一部確認 ／ [収録地点](../data/porthedland.json) ／ [WPI 54620 · Port Hedland](https://msi.nga.mil/Publications/WPI)

- [ポートヘッドランド港｜水先](https://www.pilbaraports.com.au/about-pilbara-ports/publications/forms-and-publications/forms-and-publications/handbook/2026/february/port-of-port-hedland-port-handbook#page=49)　水先
- [ポートヘッドランド港｜VTS・通報](https://www.amsa.gov.au/safety-navigation/navigating-coastal-waters/vts-areas-australia)　VTS・通報

<a id="darwin"></a>

### ダーウィン港

12.4618°S  130.8355°E　一部確認 ／ [個別資料・位置](harbour-overseas.md#darwin) ／ [WPI 54670 · Darwin](https://msi.nga.mil/Publications/WPI)

- [Darwin Port｜フォートヒルふ頭](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=11)　対象岸壁・岸壁長・岸壁水深・客船・フェリー
- [Darwin Port｜寄港できる船型](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=13)　最大船長・乗船位置・水先
- [Darwin Port｜イーストアームふ頭](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=7)　主な貨物
- [ダーウィン港｜VTS・通報](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=12)　VTS・通報
- [ダーウィン港｜速力制限](https://darwinport.com.au/sites/default/files/uploads/2026/PN013%20-%20Vessel%20Speed%20Limits%20in%20Port%20of%20Darwin.pdf)　速力制限
- [ダーウィン港｜対象船型](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=14)　対象船型

<a id="cairns"></a>

### ケアンズ港

16.9260°S  145.7754°E　一部確認 ／ [個別資料・位置](harbour-overseas.md#cairns) ／ [WPI 53340 · Cairns](https://msi.nga.mil/Publications/WPI)

- [クイーンズランド州MSQ｜表6 施設諸元](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=38)　対象岸壁・岸壁長・岸壁水深
- [クイーンズランド州MSQ｜4.4 船型の上限](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=35)　最大船長・対象船型
- [クイーンズランド州MSQ｜客船の審査](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=28)　最大船長
- [クイーンズランド州MSQ｜主な輸出入品・客船](https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns)　主な貨物
- [Ports North｜客船施設](https://www.portsnorth.com.au/marine-tourism/cruise-shipping/)　客船・フェリー
- [ケアンズ港｜乗船位置](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/3739025c-dfcd-453c-8d4e-0fda92d0a03b/download/pages-from-cairns_ppm_master_november_2026_sec-8.pdf#page=2)　乗船位置
- [ケアンズ港｜水先](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/3739025c-dfcd-453c-8d4e-0fda92d0a03b/download/pages-from-cairns_ppm_master_november_2026_sec-8.pdf)　水先
- [ケアンズ港｜VTS・通報](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/27242687-977a-4f1e-b302-4ae4bfeb0132/download/pages-from-cairns_ppm_master_december_2026_sec-3.pdf)　VTS・通報
- [ケアンズ港｜速力制限](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/8f058165-9ae7-44ca-9183-6044f92c4623/download/pages-from-cairns_ppm_master_december_2026_sec-7.pdf)　速力制限

<a id="portmoresby"></a>

### ポートモレスビー港・パプアニューギニア

9.4760°S  147.1495°E　一部確認 ／ [収録地点](../data/portmoresby.json) ／ [WPI 53160 · Port Moresby](https://msi.nga.mil/Publications/WPI)

- [ポートモレスビー港・パプアニューギニア｜対象船型](https://www.pngports.com.pg/index.php/port-information/ports-of-png/motukea-port)　対象船型

<a id="honiara"></a>

### ホニアラ港・ガダルカナル島

9.4282°S  159.9578°E　一部確認 ／ [収録地点](../data/honiara.json) ／ [WPI 57120 · Honiara](https://msi.nga.mil/Publications/WPI)

- [ホニアラ港・ガダルカナル島（ソロモン諸島）｜乗船位置](https://www.sipa.com.sb/media/1144/honiara-fact-sheet.pdf#page=1)　乗船位置・対象船型
- [ホニアラ港・ガダルカナル島（ソロモン諸島）｜水先](https://www.sipa.com.sb/sipa-customers/pilotage-navigation/)　水先

<a id="suva"></a>

### スバ港・フィジー

18.1360°S  178.4250°E　一部確認 ／ [収録地点](../data/suva.json) ／ [WPI 55540 · Suva Harbor](https://msi.nga.mil/Publications/WPI)

- [スバ港・フィジー｜乗船位置](https://fijiports.com.fj/wp-content/uploads/2024/04/FIJI-PORTS-MARINE-FACT-SHEET_24-01-13.pdf#page=1)　乗船位置・対象船型

<a id="auckland"></a>

### オークランド港・ニュージーランド

36.8440°S  174.7810°E　一部確認 ／ [収録地点](../data/auckland.json)

- [オークランド港・ニュージーランド｜乗船位置](https://www.poal.co.nz/sites/default/files/2026-10/Port%20Info%20Handbook%20Oct%2026.pdf#page=10)　乗船位置・水先
- [オークランド港・ニュージーランド｜VTS・通報](https://www.poal.co.nz/sites/default/files/2026-10/Port%20Info%20Handbook%20Oct%2026.pdf#page=6)　VTS・通報
- [オークランド港・ニュージーランド｜対象船型](https://www.poal.co.nz/sites/default/files/2026-10/Port%20Info%20Handbook%20Oct%2026.pdf#page=7)　対象船型

<a id="wellington"></a>

### ウェリントン港・ニュージーランド

41.2800°S  174.7860°E　一部確認 ／ [収録地点](../data/wellington.json)

- [ウェリントン港・ニュージーランド｜乗船位置](https://www.centreport.co.nz/what-we-do/marine-services/pilotage-information)　乗船位置
- [ウェリントン港・ニュージーランド｜対象船型](https://www.gw.govt.nz/assets/Documents/2022/10/Wellington-Harbour-Risk-Assessment-March-2018.pdf#page=51)　対象船型

<a id="lyttelton"></a>

### リトルトン港・ニュージーランド

43.6070°S  172.7190°E　一部確認 ／ [収録地点](../data/lyttelton.json)

- [リトルトン港・ニュージーランド｜乗船位置](https://www.lpc.co.nz/our-services/marine/)　乗船位置・水先・対象船型

<a id="tauranga"></a>

### タウランガ港・ニュージーランド

37.6500°S  176.1833°E　一部確認 ／ [収録地点](../data/tauranga.json)

- [タウランガ港・ニュージーランド｜乗船位置](https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=18)　乗船位置
- [タウランガ港・ニュージーランド｜水先](https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=17)　水先
- [タウランガ港・ニュージーランド｜対象船型](https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=20)　対象船型

## 各地の港と海峡

<a id="rotterdam"></a>

### ロッテルダム港

51.9000°N  4.4460°E　一部確認 ／ [収録地点](../data/rotterdam.json) ／ [WPI 31140 · Rotterdam](https://msi.nga.mil/Publications/WPI)

- [ロッテルダム港｜VTS・通報](https://www.portofrotterdam.com/sites/default/files/2023-07/procedure-VHF-communication-VTS-HCC-2023-English.pdf#page=4)　VTS・通報
- [ロッテルダム港｜対象船型](https://www.portofrotterdam.com/en/news-and-press-releases/record-draught-rotterdam-container-shipping)　対象船型

<a id="hamburg"></a>

### ハンブルク港

53.5420°N  9.9630°E　一部確認 ／ [収録地点](../data/hamburg.json) ／ [WPI 30780 · Hamburg](https://msi.nga.mil/Publications/WPI)

- [ハンブルク港｜水先](https://www.hamburg-port-authority.de/fileadmin/user_upload/HPA_PIG_2023.pdf#page=50)　水先
- [ハンブルク港｜VTS・通報](https://www.hamburg-port-authority.de/fileadmin/user_upload/HPA_PIG_2023.pdf#page=42)　VTS・通報

<a id="antwerp"></a>

### アントワープ港

51.2830°N  4.3190°E　一部確認 ／ [収録地点](../data/antwerp.json) ／ [WPI 31250 · Antwerpen](https://msi.nga.mil/Publications/WPI)

- [アントワープ港｜VTS・通報](https://www.portofantwerpbruges.com/en/news/air-traffic-controllers-water)　VTS・通報
- [アントワープ港｜対象船型](https://www.portofantwerpbruges.com/nl/scheepvaart/maritieme-dienstverlening/nautische-diepgang-en-getijden)　対象船型

<a id="lehavre"></a>

### ル・アーヴル港

49.4560°N  0.1510°E　一部確認 ／ [収録地点](../data/lehavre.json) ／ [WPI 35840 · Port Of Le Havre](https://msi.nga.mil/Publications/WPI)

- [ル・アーヴル港｜水先](https://www.haropaport.com/fr/pilotage)　水先
- [ル・アーヴル港｜VTS・通報](https://www.haropaport.com/sites/default/files/media/downloads/guide_du_port_du_havre.pdf#page=11)　VTS・通報

<a id="felixstowe"></a>

### フェリクストウ港

51.9580°N  1.2970°E　一部確認 ／ [収録地点](../data/felixstowe.json) ／ [WPI 31560 · Felixstowe](https://msi.nga.mil/Publications/WPI)

- [フェリクストウ港｜水先](https://hha.co.uk/wp-content/uploads/2023/01/Haven-Ports-Pilotage-Directions-2025.pdf#page=4)　水先
- [フェリクストウ港｜VTS・通報](https://hha.co.uk/operations/vts/)　VTS・通報

<a id="genoa"></a>

### ジェノヴァ港

44.4050°N  8.9175°E　一部確認 ／ [収録地点](../data/genoa.json) ／ [WPI 39470 · Genova](https://msi.nga.mil/Publications/WPI)

- [ジェノヴァ港｜VTS・通報](https://www.marina.difesa.it/noi-siamo-la-marina/pilastro-logistico/scientifici/idrografico/Documents/idrografico/2026/riepilogativi/Riepilogativo%20RDS%20I%2022-2026.pdf#page=118)　VTS・通報

<a id="barcelona"></a>

### バルセロナ港

41.3500°N  2.1620°E　一部確認 ／ [収録地点](../data/barcelona.json) ／ [WPI 38550 · Barcelona](https://msi.nga.mil/Publications/WPI)

- [バルセロナ港｜VTS・通報](https://contentv5.portdebarcelona.cat/cntmng/guestDownload/direct/workspace/SpacesStore/e7563fb0-832c-4035-90fe-894229550210/ORDOrdCoordTMP_20180926_EN.pdf#page=23)　VTS・通報

<a id="piraeus"></a>

### ピレウス港

37.9410°N  23.6290°E　一部確認 ／ [収録地点](../data/piraeus.json) ／ [WPI 42230 · Piraievs](https://msi.nga.mil/Publications/WPI)

<a id="djibouti"></a>

### ジブチ港

11.5984°N  43.1062°E　一部確認 ／ [収録地点](../data/djibouti.json) ／ [WPI 47855 · Doraleh](https://msi.nga.mil/Publications/WPI)

- [ジブチ港｜水先](https://www.journalofficiel.dj/texte-juridique/loi-n212-an-82-portant-code-des-affaires-maritimes/)　水先

<a id="kaohsiung"></a>

### 高雄港

22.5430°N  120.3340°E　一部確認 ／ [収録地点](../data/kaohsiung.json) ／ [WPI 57920 · Kao-Hsiung](https://msi.nga.mil/Publications/WPI)

- [高雄港｜水先](https://www.twport.com.tw/fapi/AttFile?id=14218&l=1&type=AttFile#page=89)　水先
- [高雄港｜VTS・通報](https://kh.twport.com.tw/fapi/AttFile?id=3884&l=1&type=AttFile#page=1)　VTS・通報
- [高雄港｜対象船型](https://www.twport.com.tw/zh-tw/business/PortInfo?a=512)　対象船型

<a id="keelung"></a>

### 基隆港

25.1420°N  121.7440°E　一部確認 ／ [収録地点](../data/keelung.json) ／ [WPI 57890 · Chi-Lung](https://msi.nga.mil/Publications/WPI)

- [基隆港｜水先](https://kl.twport.com.tw/zh-TW/port/Articles?a=651)　水先
- [基隆港｜VTS・通報](https://kl.twport.com.tw/Upload/C/RelFile/CustomPage/306/f563929f-d3af-4a98-bb43-2fcfe995ff6b.pdf#page=5)　VTS・通報
- [基隆港｜対象船型](https://www.twport.com.tw/zh-tw/business/PortInfo?a=311)　対象船型

<a id="taichung"></a>

### 台中港

24.2740°N  120.5190°E　一部確認 ／ [収録地点](../data/taichung.json) ／ [WPI 57955 · Tai-Chung Kang](https://msi.nga.mil/Publications/WPI)

- [台中港｜水先](https://www.twport.com.tw/fapi/AttFile?id=14218&l=1&type=AttFile#page=69)　水先
- [台中港｜VTS・通報](https://tc.twport.com.tw/fapi/AttFile?id=3867&l=2&type=AttFile#page=9)　VTS・通報

<a id="busan"></a>

### 釜山港

35.1050°N  129.0510°E　一部確認 ／ [収録地点](../data/busan.json) ／ [WPI 60390 · Busan](https://msi.nga.mil/Publications/WPI)

<a id="incheon"></a>

### 仁川港

37.4320°N  126.5940°E　一部確認 ／ [収録地点](../data/incheon.json) ／ [WPI 60320 · Inchon](https://msi.nga.mil/Publications/WPI)

- [仁川港｜乗船位置](https://www.kcg.go.kr/kcg/si/sub/info.do?mi=2836&num=14&page=2836)　乗船位置・VTS・通報
- [仁川港｜水先](https://www.law.go.kr/LSW/flDownload.do?bylClsCd=110201&flSeq=44482253&gubun=#page=1)　水先

<a id="ulsan"></a>

### 蔚山港

35.5130°N  129.3900°E　一部確認 ／ [収録地点](../data/ulsan.json) ／ [WPI 60400 · Ulsan](https://msi.nga.mil/Publications/WPI)

- [蔚山港｜乗船位置](https://kcg.go.kr/kcg/si/sub/info.do?mi=2836&num=13&page=2836)　乗船位置・VTS・通報
- [蔚山港｜水先](https://www.law.go.kr/LSW/flDownload.do?bylClsCd=110201&flSeq=44482253&gubun=#page=1)　水先

<a id="shanghai"></a>

### 上海港・洋山

30.6160°N  122.0540°E　一部確認 ／ [収録地点](../data/shanghai.json)

- [上海港・洋山｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [上海港・洋山｜VTS・通報](https://en.msa.gov.cn/public/enmsa/aaf/202408/91b8e7ebbc6646a18f0c505c0eaef1d6_Yangshan%20VTS%20Center.pdf#page=9)　VTS・通報

<a id="ningbo"></a>

### 寧波港・北侖

29.9460°N  121.8580°E　一部確認 ／ [収録地点](../data/ningbo.json)

- [寧波港・北侖｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [寧波港・北侖｜VTS・通報](https://en.msa.gov.cn/public/enmsa/aaf/202408/c2f21b4e71614666bfb4a377aa568dee_Ningbo%20VTS%20Center.pdf#page=1)　VTS・通報

<a id="shenzhen"></a>

### 深圳港・塩田

22.5700°N  114.2780°E　一部確認 ／ [収録地点](../data/shenzhen.json) ／ [WPI 57857 · Yantian](https://msi.nga.mil/Publications/WPI)

- [深圳港・塩田｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [深圳港・塩田｜VTS・通報](https://en.msa.gov.cn/public/enmsa/aaf/202408/5cd54c6146e945c3b6436534158457a3_Shenzhen%20VTS%20Center.pdf#page=1)　VTS・通報

<a id="guangzhou"></a>

### 広州港・南沙

22.6630°N  113.6900°E　一部確認 ／ [収録地点](../data/guangzhou.json)

- [広州港・南沙｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [広州港・南沙｜VTS・通報](https://en.msa.gov.cn/public/enmsa/aaf/202408/b17a5c9e0310424a9050351bbab84bda_Pearl%20River%20Estuary.pdf#page=3)　VTS・通報

<a id="qingdao"></a>

### 青島港・前湾

36.0460°N  120.2280°E　一部確認 ／ [収録地点](../data/qingdao.json) ／ [WPI 60140 · Qingdao Gang](https://msi.nga.mil/Publications/WPI)

- [青島港・前湾｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [青島港・前湾｜VTS・通報](https://www.sd.msa.gov.cn/attach/0/d4394e7e77894322a4e385b892489d9a.pdf#page=6)　VTS・通報

<a id="tianjin"></a>

### 天津港

38.9870°N  117.7520°E　一部確認 ／ [収録地点](../data/tianjin.json) ／ [WPI 60190 · Tianjin Xin Gang](https://msi.nga.mil/Publications/WPI)

- [天津港｜水先](https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5)　水先
- [天津港｜VTS・通報](https://www.msa.gov.cn/public/documents/document/mdg0/njm4/~edisp/20250217084638550.pdf#page=11)　VTS・通報

<a id="manila"></a>

### マニラ港

14.5970°N  120.9510°E　一部確認 ／ [収録地点](../data/manila.json) ／ [WPI 58370 · Manila](https://msi.nga.mil/Publications/WPI)

<a id="cebu"></a>

### セブ港

10.3020°N  123.9240°E　一部確認 ／ [収録地点](../data/cebu.json) ／ [WPI 58960 · Cebu](https://msi.nga.mil/Publications/WPI)

<a id="haiphong"></a>

### ハイフォン港・ラックフェン

20.8140°N  106.9040°E　一部確認 ／ [収録地点](../data/haiphong.json)

- [ハイフォン港・ラックフェン｜VTS・通報](https://cangvuhaiphong.gov.vn/noi-quy-cang-bien-hai-phong/)　VTS・通報

<a id="hcmc"></a>

### ホーチミン港・カットライ

10.7570°N  106.7900°E　一部確認 ／ [収録地点](../data/hcmc.json) ／ [WPI 57575 · Cat Lai](https://msi.nga.mil/Publications/WPI)

- [ホーチミン港・カットライ｜VTS・通報](https://cangvuhanghaivungtau.gov.vn/DownLoad/Law/Quy%20che%20hoat%20dong%20cua%20VTS%20%28ban%20hanh%20chinh%20thuc%29.pdf#page=2)　VTS・通報

<a id="klang"></a>

### クラン港

2.9340°N  101.2930°E　一部確認 ／ [収録地点](../data/klang.json) ／ [WPI 49930 · Port Klang](https://msi.nga.mil/Publications/WPI)

- [クラン港｜乗船位置](https://www.pka.gov.my/phocadownload/Publication/MARINE%20HANDBOOK%20LPK.pdf#page=9)　乗船位置・水先
- [クラン港｜VTS・通報](https://www.pka.gov.my/phocadownload/Publication/MARINE%20HANDBOOK%20LPK.pdf#page=19)　VTS・通報

<a id="singapore"></a>

### シンガポール港

1.2680°N  103.7820°E　一部確認 ／ [収録地点](../data/singapore.json)

- [シンガポール港｜VTS・通報](https://www.mpa.gov.sg/port-marine-ops/operations/vessel-traffic-information-system)　VTS・通報

<a id="jakarta"></a>

### ジャカルタ港

6.0980°S  106.8770°E　一部確認 ／ [収録地点](../data/jakarta.json) ／ [WPI 50970 · Jakarta](https://msi.nga.mil/Publications/WPI)

- [ジャカルタ港｜VTS・通報](https://hubla.dephub.go.id/storage/ppid-informasi/7524/Gk2QW7kWudv18Fkptvg0mBy5EtoSxvThEYTefF7N.pdf#page=1)　VTS・通報

<a id="surabaya"></a>

### スラバヤ港

7.1970°S  112.7270°E　一部確認 ／ [収録地点](../data/surabaya.json) ／ [WPI 51130 · Surabaya](https://msi.nga.mil/Publications/WPI)

- [スラバヤ港｜VTS・通報](https://hubla.dephub.go.id/storage/ppid-informasi/7524/Gk2QW7kWudv18Fkptvg0mBy5EtoSxvThEYTefF7N.pdf#page=1)　VTS・通報

<a id="makassar"></a>

### マカッサル港

5.1220°S  119.4060°E　一部確認 ／ [収録地点](../data/makassar.json) ／ [WPI 52320 · Ujung Pandang](https://msi.nga.mil/Publications/WPI)

- [マカッサル港｜VTS・通報](https://hubla.dephub.go.id/storage/ppid-informasi/7524/Gk2QW7kWudv18Fkptvg0mBy5EtoSxvThEYTefF7N.pdf#page=1)　VTS・通報

<a id="mumbai"></a>

### ムンバイ港

18.9430°N  72.8550°E　一部確認 ／ [収録地点](../data/mumbai.json) ／ [WPI 48840 · Mumbai (Bombay)](https://msi.nga.mil/Publications/WPI)

- [ムンバイ港｜水先](https://mumbaiport.gov.in/WriteReadData/RTF1984/1693896108.pdf#page=1)　水先
- [ムンバイ港｜VTS・通報](https://www.mumbaiport.gov.in/WriteReadData/RTF1984/1693803281.pdf#page=6)　VTS・通報

<a id="chennai"></a>

### チェンナイ港

13.0960°N  80.2970°E　一部確認 ／ [収録地点](../data/chennai.json) ／ [WPI 49450 · Chennai (Madras)](https://msi.nga.mil/Publications/WPI)

- [チェンナイ港｜水先](https://chennaiport.gov.in/api/static/default/inner_content/Indexed%20SOR%20270625.pdf#page=12)　水先

<a id="kolkata"></a>

### コルカタ港

22.5460°N  88.3100°E　一部確認 ／ [収録地点](../data/kolkata.json) ／ [WPI 49560 · Calcutta](https://msi.nga.mil/Publications/WPI)

- [コルカタ港｜VTS・通報](https://smportkolkata.shipping.gov.in/smpk/wp-content/uploads/2026/04/KOLKATA-June-2026-2.pdf#page=1)　VTS・通報

<a id="mundra"></a>

### ムンドラ港

22.7330°N  69.6990°E　一部確認 ／ [収録地点](../data/mundra.json) ／ [WPI 48617 · Mundra](https://msi.nga.mil/Publications/WPI)

- [ムンドラ港｜水先](https://www.adaniports.com/-/media/Project/Ports/PortsAndTerminals/Mundra-Documents/Marine-Documents/port-information-booklet.pdf#page=32)　水先
- [ムンドラ港｜VTS・通報](https://www.dgll.nic.in/about-DGLL/Service-reminders/vts)　VTS・通報

<a id="portsaid"></a>

### ポートサイド

31.2442°N  32.3011°E　一部確認 ／ [収録地点](../data/suez.json) ／ [WPI 45140 · Bur Sa'id](https://msi.nga.mil/Publications/WPI)

<a id="ismailia"></a>

### イスマイリア港

30.6044°N  32.2771°E　一部確認 ／ [収録地点](../data/suez.json) ／ [WPI 48050 · El Ismailiya](https://msi.nga.mil/Publications/WPI)

<a id="suezport"></a>

### スエズ港

29.9745°N  32.5371°E　一部確認 ／ [収録地点](../data/suez.json) ／ [WPI 48040 · As Suways](https://msi.nga.mil/Publications/WPI)

<a id="adenport"></a>

### アデン港

12.7900°N  44.9900°E　一部確認 ／ [収録地点](../data/aden.json) ／ [WPI 48190 · Aden](https://msi.nga.mil/Publications/WPI)

<a id="doraleh"></a>

### ドゥラレ多目的港

11.6009°N  43.0686°E　未確認 ／ [収録地点](../data/aden.json)

<a id="djiboutiold"></a>

### ジブチ旧港

11.6113°N  43.1349°E　一部確認 ／ [収録地点](../data/aden.json) ／ [WPI 47850 · Djibouti](https://msi.nga.mil/Publications/WPI)

<a id="melaka"></a>

### マラッカ港

2.1943°N  102.2487°E　一部確認 ／ [収録地点](../data/malacca.json) ／ [WPI 49970 · Melaka](https://msi.nga.mil/Publications/WPI)

<a id="pelepas"></a>

### タンジュンペレパス港

1.3550°N  103.5542°E　一部確認 ／ [収録地点](../data/malacca.json) ／ [WPI 51587 · Tanjung Pelepas](https://msi.nga.mil/Publications/WPI)

<a id="tuas"></a>

### トゥアス港

1.2400°N  103.6366°E　未確認 ／ [収録地点](../data/malacca.json)

<a id="pasir"></a>

### パシルパンジャン港

1.2804°N  103.7684°E　未確認 ／ [収録地点](../data/malacca.json)

<a id="merak"></a>

### メラク港

5.9308°S  105.9955°E　未確認 ／ [収録地点](../data/sunda.json)

<a id="bakauheni"></a>

### バカウニ港

5.8692°S  105.7549°E　未確認 ／ [収録地点](../data/sunda.json)

<a id="anyer"></a>

### アニェール港

6.0474°S  105.9221°E　一部確認 ／ [収録地点](../data/sunda.json) ／ [WPI 50930 · Anyer Lor](https://msi.nga.mil/Publications/WPI)

<a id="bojonegara"></a>

### ボジョネガラ港

5.9589°S  106.1134°E　未確認 ／ [収録地点](../data/sunda.json)

<a id="khasab"></a>

### ハサブ港

26.2059°N  56.2497°E　一部確認 ／ [収録地点](../data/hormuz.json) ／ [WPI 48259 · Khawr Khasab](https://msi.nga.mil/Publications/WPI)

<a id="khorfakkan"></a>

### ホール・ファッカーン港

25.3535°N  56.3689°E　一部確認 ／ [収録地点](../data/hormuz.json) ／ [WPI 48263 · Khawr Fakkan](https://msi.nga.mil/Publications/WPI)

<a id="fujairah"></a>

### フジャイラ港

25.1861°N  56.3672°E　一部確認 ／ [収録地点](../data/hormuz.json) ／ [WPI 48262 · Al Fujayrah](https://msi.nga.mil/Publications/WPI)

<a id="dibba"></a>

### ディバ港

25.6527°N  56.2714°E　未確認 ／ [収録地点](../data/hormuz.json)

<a id="saqr"></a>

### サクル港

25.9795°N  56.0616°E　一部確認 ／ [収録地点](../data/hormuz.json) ／ [WPI 48264 · Mina Saqr](https://msi.nga.mil/Publications/WPI)

<a id="doverport"></a>

### ドーバー港

51.1263°N  1.3352°E　一部確認 ／ [収録地点](../data/dover.json) ／ [WPI 35710 · Dover Harbor](https://msi.nga.mil/Publications/WPI)

<a id="calais"></a>

### カレー港

50.9728°N  1.8653°E　一部確認 ／ [収録地点](../data/dover.json) ／ [WPI 35750 · Calais](https://msi.nga.mil/Publications/WPI)

<a id="prasamut"></a>

### プラサムットチェディ桟橋

13.5972°N  100.5866°E　未確認 ／ [収録地点](../data/chaophraya.json)

<a id="bangkok"></a>

### バンコク港

13.7047°N  100.5778°E　一部確認 ／ [収録地点](../data/chaophraya.json) ／ [WPI 57450 · Bangkok](https://msi.nga.mil/Publications/WPI)

<a id="colon"></a>

### コロン港

9.3755°N  79.8851°W　一部確認 ／ [収録地点](../data/panama.json) ／ [WPI 9865 · Puerto Colon](https://msi.nga.mil/Publications/WPI)

<a id="balboa"></a>

### バルボア港

8.9595°N  79.5637°W　一部確認 ／ [収録地点](../data/panama.json) ／ [WPI 15410 · Balboa](https://msi.nga.mil/Publications/WPI)

<a id="algeciras"></a>

### アルヘシラス港

36.1410°N  5.4383°W　一部確認 ／ [収録地点](../data/gibraltar.json) ／ [WPI 38310 · Algeciras](https://msi.nga.mil/Publications/WPI)

<a id="tangermed"></a>

### タンジェ・メッド港

35.8945°N  5.4891°W　一部確認 ／ [収録地点](../data/gibraltar.json) ／ [WPI 45753 · Tangier-Mediterranean](https://msi.nga.mil/Publications/WPI)

<a id="arenas"></a>

### プンタ・アレナス／トレス・プエンテス港

53.1216°S  70.8678°W　一部確認 ／ [収録地点](../data/magellan.json) ／ [WPI 14100 · Rada Punta Arenas](https://msi.nga.mil/Publications/WPI)

<a id="delgada"></a>

### プンタ・デルガダ港

52.4567°S  69.5457°W　一部確認 ／ [収録地点](../data/magellan.json) ／ [WPI 14080 · Punta Delgada](https://msi.nga.mil/Publications/WPI)

<a id="azul"></a>

### バイア・アスール港

52.4946°S  69.5200°W　未確認 ／ [収録地点](../data/magellan.json)

<a id="chilota"></a>

### バイア・チロタ港

53.3047°S  70.4348°W　未確認 ／ [収録地点](../data/magellan.json)
