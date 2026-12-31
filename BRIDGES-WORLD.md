# 海外コースの橋と高さの出典

> **対象**　航法・水深・標識・橋 ／ 海外コースの橋と高さの出典
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

海外コースを描く8ファイルで、同じ橋を座標でまとめると31地点あります。運河の通航部が開いている9地点を除く22地点のうち、13地点で中央部などの桁下高または設計上の高さを確認しました。残る9地点の桁下高は未確認です。

[判定用の一覧](src/world-clearances.js)では、桁下高を `height`、別途確認した船の水面上の高さ制限を `airLimit` に分けました。「—」は船高制限の収録なしを表します。空欄から通航の可否は判断できません。各地域の JSON にもともと入っている模型用の高さには簡略値が含まれます。未確認の桁下高は模型の寸法から補いません。

数値は資料に示された位置・条件に限られます。現時点の水位に対する余裕、橋脚付近の高さ、工事による変化は未確認です。**実航海には使用できません。**

## トルコ海峡

| 橋 | 桁下高 | 船高制限の資料値 | 基準・確認範囲 | 出典 |
|---|---:|---:|---|---|
| 7月15日殉教者の橋 | 64 m | — | 中央径間の水面上の高さ | [トルコ道路総局（KGM）中央径間諸元](https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Bolgeler/1Bolge/BogaziciKoprusuProjeBilgileri.pdf#page=4) |
| ファーティフ・スルタン・メフメト橋 | 64 m | — | 船舶用の鉛直限界 | [KGM 橋梁史](https://www.kgm.gov.tr/sitecollectiondocuments/kgmdocuments/bolgeler/1bolge/fatihsultanmehmettarihce.pdf#page=2) |
| ヤウズ・スルタン・セリム橋 | 64 m | — | 公表クリアランス | [KGM 掲載の橋梁概要](https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Projeler/ABProjeleri/5-ICA%20SHMS%20Presentation%20Rev%2006.pdf#page=4) |
| 1915チャナッカレ橋 | 70 m | — | 航路幅1,600 mに対する設計高 | [事業者の環境・社会影響評価](https://www.1915canakkale.com/cmsfiles/Galleries/6796/environmental-and-social-impact-assessment-esia.pdf?v=1#page=44) |

ヤウズ・スルタン・セリム橋はボスポラス海峡と黒海の両コースに登場します。設計・構造資料の基準と実際の運航規則は別に確認が必要です。[トルコ当局の通航に関する説明](https://www.iletisim.gov.tr/turkce/haberler/detay/sondaj-gemimiz-abdulhamid-hanla-ilgili-iddialara-dair-aciklama)にも水面上の高さに関する規定があります。

## ニューヨーク港

| 橋 | 桁下高 | 船高制限の資料値 | 基準・確認範囲 | 出典 |
|---|---:|---:|---|---|
| ヴェラザーノ・ナローズ橋 | 65.532 m | — | 平均高潮面、中央2,000 ft幅 | [NOAA Coast Pilot 2 第11章 (241)](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_WEB.pdf#page=366) |
| ベイヨン橋 | 65.532 m | — | 平均高潮面、航路中心線 | [NOAA Coast Pilot 2 第11章 (398)](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_WEB.pdf#page=375) |

いずれも米国海洋大気庁（NOAA）水路誌の215 ftを、1 ft＝0.3048 mで換算しています。ヴェラザーノ・ナローズ橋には保守作業台の稼働時に15 ft減る旨の注記があります。ベイヨン橋について同誌は航路上の最小値154 ftも併記しており、中央の数値は航路幅全体に当てはまりません。ゲームでは作業台の動作や横位置による高さの変化を扱いません。

## パナマ運河

| 橋 | 桁下高 | 船高制限の資料値 | 基準・確認範囲 | 出典 |
|---|---:|---:|---|---|
| アトランティック橋 | 75 m | — | 航路上の最小クリアランス | [パナマ運河庁 2018年報](https://pancanal.com/wp-content/uploads/2019/07/informe-anual-2018.pdf#page=76) |
| センテニアル橋 | 80 m | — | 高潮時、中央径間 | [米国水路誌 Pub.153 第9節 p.156](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub153bk.pdf#page=166) |
| アメリカ橋 | 61.3 m | — | 高潮時、中央径間 | [米国水路誌 Pub.153 第9節 p.156](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub153bk.pdf#page=166) |

[パナマ運河庁の船舶に対する規則](https://pancanal.com/wp-content/uploads/2021/12/Acuerdo-360-1.pdf#page=32)には経路や条件別の許容高もあります。ここでは各橋の物理的な高さを記録しました。

## スエズ運河・紅海

| 橋 | 桁下高 | 船高制限の資料値 | 基準・確認範囲 | 出典 |
|---|---:|---:|---|---|
| スエズ運河平和橋 | 70 m | — | 水面から橋桁まで | [JICA 事業紹介](https://www.jica.go.jp/english/overseas/egypt/activities/activity15.html) |
| エル・フェルダン鉄道橋 | 未確認 | — | 開放中、閉鎖時の高さは未確認 | [スエズ運河庁（SCA）運河図、鉄道橋の位置](https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=145) |
| 開放中の浮橋 | 未確認 | — | 開放中、閉鎖時の高さは未確認 | [SCA 建造資料、浮橋の構造](https://www.suezcanal.gov.eg/English/Shipyards/PSShipyard/Documents/Marine%20vessels-built.pdf#page=7) |

両コースは同じ地点を使用します。ゲームの鉄道橋2地点と浮橋7地点は、中央の航路上に桁がない開放状態です。岸側の構造物の描画高を通航部の高さとして扱いません。下表はゲームの配置を識別するための緯度です。個々の実物との厳密な対応と現在の開閉状態は未確認です。

| 種別 | 模型の北緯 | 参照した資料 |
|---|---|---|
| 浮橋2地点 | 31.228497°、31.226839° | [SCA 北口付近の図](https://www.suezcanal.gov.eg/FlipPDFFiles/RulesOfNavigation/files/basic-html/page60.html) |
| 旋回式の鉄道橋2地点 | 30.657172°、30.655268° | [SCA 鉄道橋の図](https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=145) |
| 浮橋2地点 | 30.606911°、30.602118° | [SCA 74 km付近](https://www.suezcanal.gov.eg/FlipPDFFiles/RulesOfNavigation/files/basic-html/page157.html) |
| 浮橋2地点 | 30.473117°、30.472781° | [SCA 91 km付近](https://www.suezcanal.gov.eg/FlipPDFFiles/RulesOfNavigation/files/basic-html/page159.html) |
| 浮橋1地点 | 30.045203° | [SCA 建造資料](https://www.suezcanal.gov.eg/English/Shipyards/PSShipyard/Documents/Marine%20vessels-built.pdf#page=7) |

## タイ・チャオプラヤ川

| 橋 | 桁下高 | 船高制限の資料値 | 基準・確認範囲 | 出典 |
|---|---:|---:|---|---|
| カンチャナピセーク橋 | 未確認 | — | 桁下高未確認 | [JICA 表48。クリアランス欄は空欄](https://openjicareport.jica.go.jp/pdf/12234258_02.pdf#page=51) |
| プミポン2橋 | 未確認 | 54 m | 桁下高未確認、船高制限のみ | [JICA 表2.3.6 No.12](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| プミポン1橋 | 未確認 | 46.27 m | 桁下高未確認、船高制限のみ | [JICA 表2.3.6 No.11](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| トッサマラーチャン橋 | 未確認 | — | 桁下高未確認 | [タイ運輸省交通政策計画局、開通資料](https://datacenter.otp.go.th/post/view/10335) |
| ラーマ9世橋 | 41 m | — | 最高高潮面、中央径間 | [JICA 4.1節](https://openjicareport.jica.go.jp/pdf/11379229_01.pdf#page=74) |
| クルンテープ橋 | 未確認 | — | 閉鎖時の桁下高未確認 | [JICA 表2.3.2 No.10、可動橋](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25) |
| ラーマ3世橋 | 34 m | 32 m | 平均海面、中央航路の設計高 | [JICA 9.4.1節。船高は表2.3.6 No.9](https://openjicareport.jica.go.jp/pdf/10415073_04.pdf#page=7) |
| タークシン橋 | 未確認 | — | 桁下高未確認 | [JICA 表2.3.6 No.8](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| プラポッククラオ橋 | 未確認 | 5.2 m | 桁下高未確認、船高制限のみ | [JICA 表2.3.6 No.7](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| メモリアル橋 | 未確認 | — | 桁下高未確認 | [JICA 表2.3.2 No.6、固定化の記録](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25) |
| ピンクラオ橋 | 未確認 | 5 m | 桁下高未確認、船高制限のみ | [JICA 表2.3.6 No.5](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| ラーマ8世橋 | 10.4 m | — | 航路幅100 mに対する竣工資料値 | [バンコク都公共事業局長と設計関係者の技術報告](https://www.tandfonline.com/doi/abs/10.2749/101686602777965243) |

[JICA 表2.3.6](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29)は調査時点の船舶寸法の制限表です。5橋について高さの欄を確認しました。残りの橋に隣の橋の数値を転用していません。[表2.3.2](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25)では新クルンテープ橋はラーマ3世橋を指します。ラーマ3世橋の設計基準は平均海面からの高さで、船舶寸法の制限と値が異なります。現状の開閉や水位、船高制限の変更は未確認です。
