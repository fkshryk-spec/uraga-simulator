# 米国・キューバ・豪州の5港の資料

> **対象**　海外の民間航路・港 ／ 米国・キューバ・豪州の5港の資料
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[3D港名の表示データ](../src/harbour-overseas.js)で、岸壁名の下にその施設の長さ・水深を示します。寄港例や港全体の船型条件には対象範囲を添えています。資料にある岸壁長や水深から許容船長・喫水を逆算せず、未確認のものは空欄扱いとします。実航海には使用できません。

<a id="miami"></a>

## マイアミ港

- [Miami-Dade County｜PortMiami Tariff No.010（2026年10月発効）](https://www.miamidade.gov/resources-port/documents/tariff/port-tariff.pdf#page=70)のラマス島南東・南航路側ガントリー施設の岸壁群は、延長合計6,120 ft、水深50 ft。1 ft＝0.3048 mで換算し、延長はメートル単位に丸めました。個別バースの長さや港全域の水深には当てはまりません。[客船ターミナル](https://www.miamidade.gov/resources-port/documents/tariff/port-tariff.pdf#page=71)は別施設です。
- [港湾局発表の2022年の寄港例](https://www.miamidade.gov/global/release.page?Mduid_release=rel1668783773555476)は15,536 TEUの積載能力を持つコンテナ船です。TEUは20フィートコンテナ換算で、入港時の実積載数は示しません。
- [フロリダ州法310.141](https://www.flsenate.gov/Laws/Statutes/2026/310.141)の水先に関する原則と除外、[NOAA Coast Pilot 4 第10章440〜443項](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_C10_WEB.pdf#page=29)のM灯浮標の東約3 NMという乗船位置の目安、水先向けの到着事前連絡を掲載。VTSの要否は未確認です。
- 港名の位置は[マイアミの収録地図](../data/miami.json)の先頭の港代表点です。

<a id="everglades"></a>

## ポート・エバーグレーズ

- Broward County の[客船ターミナル2](https://www.porteverglades.net/cruise/terminals/terminal-2/)のメートル表記を採用。岸壁長488.1 m、水深9.5 mです。[客船・高速フェリー](https://www.porteverglades.net/cruise/)と[主な貨物](https://www.porteverglades.net/cargo/)は港全体の情報です。
- [港湾局発表の2026年の寄港例](https://www.porteverglades.net/articles/post/water-depth-challenges-impact-largest-cargo-ship-to-call-port-everglades/)にある13,050 TEUはコンテナ船の能力です。水深の制約で減載しており、客船ターミナル2で受け入れ可能な船型を示しません。
- [フロリダ州法310.141](https://www.flsenate.gov/Laws/Statutes/2026/310.141)と[NOAA Coast Pilot 4 第10章](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_WEB.pdf#page=342)の水先、PE灯浮標の東2 NMの乗船目安、対象商船の港長との調整を参照。港長との調整とVTSの適用は分け、後者は未確認です。
- 港名の位置は[キューバ航路の収録地図](../data/cuba.json)の3番目の港代表点です。

<a id="mariel"></a>

## マリエル港

- [JICA キューバ運輸交通マスタープラン調査報告書・マリエル港施設表](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=4)ではコンテナターミナルの岸壁長702 m、調査時の最大喫水11.5 m。別施設で一般貨物・セメントを確認しました。
- [米国NGA Pub.147 本文47ページ](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=57)では同ターミナルの連続岸壁は350 mずつの計700 m。水深17.9 m、各バースの最大船の欄は全長211 m・幅32.2 mです。JICAの喫水とNGAの水深は異なる指標です。資料間の差や現地での許可条件は未確認で、各数値は一部確認としました。
- [米国NGA Pub.147 本文46ページ](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=56)では全長200 m未満と同200 mを超えるコンテナ船の水先乗船地点が異なります。ちょうど200 mの船にはどちらの位置も当てはめていません。水先の有無は[NGA World Port Index](https://msi.nga.mil/Publications/WPI)の項目を参照します。
- 港名の位置は[キューバ航路の収録地図](../data/cuba.json)の4番目の港代表点です。

<a id="darwin"></a>

## ダーウィン港

- [Darwin Port Handbook 2026・11ページ](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=11)のフォートヒルふ頭は東西各150 m。公表最小水深は海図基準面下で東9.9 m、西10.7 mです。[同13ページ](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=13)の全長350 mは同ふ頭のクルーズ船向けの記述です。
- [同7ページ](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=7)にあるイーストアームふ頭では、コンテナ、自動車、鉱石、燃料等を扱います。
- 港名の位置は[ダーウィンの収録地図](../data/darwin.json)の先頭の港代表点です。3Dでは同地図の4番目の地点（イーストアームふ頭）にも港名を表示できます。水先、通報、速力と船底余裕の出典は[既存の港別資料](../AUSTRALIA.md)と[法規の項目別リンク](../src/foreign-audit.js)を参照してください。

<a id="cairns"></a>

## ケアンズ港

- Maritime Safety Queensland（MSQ）『Port Procedures and Information for Shipping – Cairns』2026年11月版の[表6](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=38)は砂糖・糖蜜用C12の岸壁長190 m、設計水深10.5 mを記載しています。水路や別の岸壁の水深と区別しています。
- [同4.4節](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=35)の一般基準は全長200 m・幅36 mで、旅客船と個別審査の特例があります。[旅客船に関する審査](https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_november_2026.pdf?ETag=a9479ec3b26793f9f9739aca87a3503d#page=28)は全長300 mまで。これらは港の入域に関する記述です。
- [MSQの港別資料・各章へのリンク](https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns)で主な輸出入品、[Ports North](https://www.portsnorth.com.au/marine-tourism/cruise-shipping/)で2・3号岸壁の客船ターミナルを確認。
- 港名の位置は[ケアンズの収録地図](../data/cairns.json)の先頭の港代表点です。水先、通報、速力の出典は[既存の港別資料](../AUSTRALIA.md)と[項目別リンク](../src/foreign-audit.js)を参照してください。

## 利用条件

- © The State of Queensland (Department of Transport and Main Roads), Maritime Safety Queensland. [MSQの著作権表示](https://www.msq.qld.gov.au/Help/Copyright)では、別途指定の資料や第三者の権利等を除き[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)です。上記MSQ資料の数値を抜粋し日本語で要約しました。リンク先の別機関による資料は個別の条件に従います。
- [Broward Countyの利用条件](https://www.broward.org/terms)を参照。米国の港湾局・州・NOAA・NGA、Darwin Port、Ports North 各資料の一括転載や再配布について許諾は確認していません。各数値と制度の要点を自作の解説に用い、公式サイトへリンクしています。
- [JICAの利用案内](https://www.jica.go.jp/faq/08_01.html)に沿い報告書の図版や衛星画像は取り込んでいません。収録地図と地名の出典は[海域別の利用条件](scenery-sources.md)に掲載しています。
