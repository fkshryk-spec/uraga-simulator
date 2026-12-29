# 鹿児島・沖縄航路の港別資料

**操船ゲームの試作資料。実航海、入出港手続き、着岸可否の判断には使えません。** 岸壁の公称水深、資料の概位、模型の見た目には精度の差があります。潮位、航路全域の最浅水深、現地の余裕水深、当日の使用岸壁や規制を保証しません。

## 航路と船型

[鹿児島県の定期航路表](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/index_13.html)の順に鹿児島新港・名瀬・亀徳・和泊・与論・本部・那覇の7港を扱います。海況による寄港変更もあるため、試作で結ぶ線は運航会社の実航跡を示しません。

[沖縄県の本部港検討資料・対象船舶表（PDF 6ページ）](https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/039/228/03_01siryou3.pdf#page=6)で全長145 m、型幅24 m、喫水6.3 mを確認しました。表の係船索角度30度の場合に必要な延長は186.6 mで、計画上の岸壁延長は190 m、水深は7.5 mです。これは本部の検討条件です。他港の制限として一律に適用しません。試作の船は特定の船の外観や運航会社を再現しない汎用船です。

## 法令の適用

- [港則法](https://laws.e-gov.go.jp/law/323AC0000000174)第2〜4条と[同施行令](https://laws.e-gov.go.jp/law/340CO0000000219)別表第一・第二を確認しました。特定港は鹿児島、名瀬、那覇です。本部地区を含む渡久地は特定港以外の適用港です。特定港では原則として港長への入出港の届出が必要で、第39条による交通制限・禁止は航路・区域と期間が公示されます。試作はこれらの公示をリアルタイムに取り込みません。
- 亀徳・和泊・与論は施行令別表第一に掲載がありません。[奄美海上保安部の手引き（PDF 3、4、25ページ）](https://www.kaiho.mlit.go.jp/10kanku/amami/pdf/koujisinseitoutebiki.pdf#page=25)も3港を適用外の海域に挙げています。[鹿児島県の亀徳港紹介](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/index_8.html)の指定欄には丸印がありますが、法律上の分類には施行令と海保の記載を採用しました。適用外の港でも、別の法令や港湾管理者の利用条件があり得ます。
- [港則法施行規則](https://laws.e-gov.go.jp/law/323M40000800029/)第8条・別表第二にある第11条の法定航路と、第20条の2・別表第四にある港長の信号管制を区別しました。この7港で前者があるのは鹿児島、後者があるのは那覇です。港内を走る定期便の経路や港湾施設の「航路」が全て法定航路に当たるわけではありません。
- [海上交通安全法](https://laws.e-gov.go.jp/law/347AC0000000115)第1条第2項の対象海域は東京湾・伊勢湾・瀬戸内海の所定の海域です。この航路は対象外です。

## 7港の岸壁と注意点

| 寄港地 | 岸壁と資料 | 港長・航行上の注意 |
|---|---|---|
| 鹿児島新港 | [鹿児島県・新港区](https://www.pref.kagoshima.jp/ak16/infra/port/minato/kagoshima/shinkou/sinkouku-page1.html)の6号岸壁は延長190 m、水深9 m。岸壁番号と表の通し番号は別です。 | [鹿児島港長・鹿児島海上保安部](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-05.pdf#page=16)。新港区では本船は原則として新港航路を通航。港則法第11〜13条に基づき、航路への出入りでは航路内の他船を避け、行き会いは右側、並走・追越しは禁止。港長の信号管制は施行規則別表第四に記載なし。 |
| 名瀬 | 試作は[本港地区2号岸壁](https://www.pa.qsr.mlit.go.jp/nishinoomote/newtopics/240322kisyahappyou.pdf#page=1)を使用。延長220 m、水深7.5 mで2024年4月8日に定期旅客船向けに供用開始。[本港1号岸壁](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-09.pdf#page=20)は185 m、水深約9〜10 m。[長浜地区の観光船岸壁](https://www.mlit.go.jp/kankocho/cruise/jp/pfs/pfs/area/area-pdf/09/09_75_naze.pdf#page=3)は280 m、水深10 m。 | [名瀬港長・奄美海上保安部長](https://www.kaiho.mlit.go.jp/10kanku/amami/pdf/koujisinseitoutebiki.pdf#page=4)。法定航路と信号管制の指定なし。[花火大会による航泊禁止の過去例](https://www1.kaiho.mlit.go.jp/KAN10/koukai/CGI/html/290437.html)は常設規制に含めません。 |
| 亀徳 | [県・港湾施設の現況（PDF 8ページ）](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151810-1.pdf#page=8)に220 m・水深9 m、160 m・水深7.5 mなどの岸壁。 | [徳之島の東岸。補完港は西岸の平土野港](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/index_8.html)。当該便の使用岸壁の号数は未確認。 |
| 和泊 | [県・港湾施設の現況（PDF 8ページ）](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151810-1.pdf#page=8)に190 m・水深9 m、150 m・水深7.5 mなどの岸壁。 | [沖永良部島の北東岸。補完港は伊延港](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/index_9.html)。当該便の使用岸壁の号数は未確認。 |
| 与論 | [県・港湾施設の現況（PDF 8ページ）](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151810-1.pdf#page=8)で供利・茶花の各地区に190 m、水深9 mの岸壁を確認。 | [県・与論港](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/index_13.html)によれば、海況に応じて接岸地区を使い分けます。 |
| 本部 | [沖縄県・港湾BCP 表1-1](https://www.pref.okinawa.lg.jp/_res/projects/default_project/_page_/001/013/205/untenmotobu_kouwanbcp_r7.pdf#page=8)の本部地区⑤はフェリー・RORO用の復旧対象施設で240 m、水深7.5 m。[海保の追補（PDF 21ページ）](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-09.pdf#page=21)の同水深岸壁は330 m、実際の水深の記載は約7〜8.5 mです。資料の集計範囲の差は未確認。 | [法令上の港名は渡久地](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-12.pdf#page=14)。瀬底大橋より南が本部地区です。北側にサンゴ礁が広がり、本部地区のフェリー岸壁はうねりの影響を受けます。 |
| 那覇 | [那覇港管理組合・那覇ふ頭地区](https://nahaport.jp/userfiles/files/R6NahaWharfArea.pdf#page=1)と[同・フェリー埠頭計画（PDF 29ページ）](https://nahaport.jp/userfiles/files/r53_siryou1-2.pdf#page=29)で既設フェリー岸壁の延長165 m、水深9 mを確認。便ごとの割り当ては未確認。 | [那覇港長・那覇海上保安部](https://www.kaiho.mlit.go.jp/11kanku/naha/nahashingousho.html)の信号管制があるのは那覇水路です。施行規則別表第二に那覇の法定航路の記載はありません。 |

### 名瀬の370 m表記

[鹿児島県の2005年4月時点の表（PDF 6ページ）](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/33302_20130725091716-1.pdf#page=6)では名瀬港の水深9 mの岸壁延長は370 mです。[2025年4月時点の表（PDF 7ページ）](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151810-1.pdf#page=7)では185 mです。[国土交通省の供用資料](https://www.pa.qsr.mlit.go.jp/nishinoomote/newtopics/240322kisyahappyou.pdf#page=1)は2024年供用の2号岸壁を延長220 m、水深7.5 mとしています。資料の時点と対象が異なるため、現行の「新港地区で連続370 m・水深9 m・定期フェリー専用・2隻同時接岸」は未確認とします。

### 那覇水路の信号

[那覇海上保安部の信号表](https://www.kaiho.mlit.go.jp/11kanku/naha/nahashingousho.html)と港則法第38条・施行規則第49〜50条・別表第四を参照しました。那覇信号所と那覇第二信号所の信号を使います。以下は500総トン以上の本船を想定した要約です。

| 信号 | 閃光 | 本船の扱い |
|---|---|---|
| 1信 | 白1回、周期2秒 | 入航可。出航船は停止して待機。 |
| 2信 | 赤1回、周期2秒 | 出航可。入航船は水路外で待機。 |
| 3信 | 赤・白各1回、周期3秒 | 入航船は水路外待機、出航船は停止。 |
| 4信 | 赤3回・白3回、周期6秒 | 港長の指示船以外は入出航禁止。船の大きさだけでは許可と判断できません。 |

1信・2信の待機条件の境は300総トン、3信の境は500総トンです。那覇水路を使う500総トン以上の船舶は入航予定日または運航開始予定日の前日正午までに港長へ所定事項を通報し、変更時は直ちに通報します。水路内には投錨等の制限があります。実際の信号・通報・港長の個別指示とは連動していません。

## 資料の扱い

出典は各港のリンク先です。法令はe-Gov、施設諸元は港湾管理者・海上保安庁の公表値を照合して要約しました。写真、海図、図面、シンボルの画像はこの資料には転載していません。各原資料の再利用条件は各提供元の表示に従います。
