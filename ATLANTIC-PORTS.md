# キューバ8港・米国側6港の景観と岸壁資料

> **対象**　海外の民間航路・港 ／ キューバ8港・米国側6港の景観と岸壁資料
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**遠洋航海モードの景観用です。実航海には使えません。** 米国の原油・LNG輸出9地点は[湾岸の接岸資料](GULF-BERTHS.md)、モデルの作り方は[米国・キューバ港湾景観](ATLANTIC-QUAYS.md)を参照してください。

## 読み方

- 数字はそれぞれの資料に記載された岸壁や桟橋の値です。港全体や、標高格子・海岸線に合わせたゲーム内の接岸地点には適用しません。1 ft は 0.3048 m として換算しました。表の単位は m です。
- 「全長」は施設の延長、「係留区間」は船を係留できる範囲です。水深、最大喫水、許容船幅、船が通れる水路の幅はそれぞれ別の項目です。水深の基準面や調査年は資料ごとに異なります。
- 「未確認」は当該施設に結び付く値を確認できていない項目です。船幅方向の余裕を判定するには、許容船幅のほか、船の位置で使える水域の幅、他船の通航、岸壁前面の水深分布が必要です。ここで扱う14港ではその余裕を確認していません。
- [港の代表点](src/north-routes.js)から[岸線上の配置基準点](src/north-quays.js)を決め、[地点別の配置表](src/atlantic-plans.js)を使います。配置表の `width` は岸沿いの作画範囲、`depth` は陸側の奥行きです。どちらも海底の深さを表しません。推定の建物は実在施設の個体を特定するものではありません。

## キューバ

| 港・対象施設 | 施設長または係留区間 | 水深 | 船幅と資料間の差 | 景観の根拠 |
|---|---:|---:|---|---|
| ハバナ・旧市街側の客船桟橋 | 第1北側 202 | 9.7 | NGAの第1北側は最大船幅32.2、南側は21.5。JICAの調査時と許容船長が異なるため運用条件は未確定 | [JICA 図4.5.5〜7](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=6)の旅客用突堤3本と湾内渡船、[NGA 客船欄](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=58)。対岸に特定の倉庫群があるとの根拠には使いません。 |
| マリエル・コンテナターミナル | 全長702。NGAは350×2、連続700 | 岸壁前17.9 | [NGA](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=57)の船幅32.2と、[浚渫後の入港能力についての報道](https://www.granma.cu/cuba/2023-05-07/terminal-de-contenedores-de-mariel-lista-para-recibir-buques-neo-panamax)の52が異なります。個別バースの現行許容値は未確定 | [JICA 図4.5.3〜4](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=4)、[現地報道](https://www.granma.cu/cuba/2019-03-04/una-puerta-hacia-el-comercio-exterior-de-cuba-04-03-2019-20-03-34)の岸壁ガントリー4基とコンテナヤード。 |
| マタンサス・砂糖積出桟橋南西側 | 160 | 11.6 | 船幅未確認。石油ターミナルの船幅や喫水は対象外 | [NGA Reynold Garcia Pier](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=61)、[JICA 図4.5.11〜13](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=12)の砂糖倉庫とばら積み貨物の岸壁。 |
| ヌエビタス・タラファB桟橋北東面 | 180 | 7.3〜7.9 | 船幅未確認。反対側や別桟橋の水深は適用しません | [NGA Tarafa Terminal](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=66)、[JICA 図4.5.17〜18](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=16)の一般貨物、袋詰食品、肥料、倉庫。調査時に岸壁クレーンの不稼働が報告されています。 |
| アンティージャ・Coast Wharf | 133 | 6.4 | 船幅未確認。2023年の閉港報告があり、再開は未確認 | [NGA 4.40](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=70)の穀物・糖蜜・油の取扱施設。4号バースの寸法と区別します。 |
| シエンフエゴス・市街側の客船岸壁 | Olimpia Medina第1は185 | 同7.9 | 船幅未確認。第2、3の水深は異なります | [NGA](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf#page=87)、[JICA 図4.5.14〜16](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=14)の客船岸壁と遊歩道。描画は[市街側の岸線](https://www.openstreetmap.org/way/567054104)約182と[細い桟橋](https://www.openstreetmap.org/way/374737253)約91を基にしており、第1バースの両端との一致は未確認です。 |
| サンティアゴ・デ・クーバ・新多目的岸壁 | JICA本文232、図中231 | 10.8 | 船幅未確認。河口近くの堆積にも注意との報告 | [JICA 本文・図4.5.8〜10](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=10)の岸壁クレーン3基と倉庫2棟。隣接するRORO岸壁の値は含めません。 |
| バタバノ・旅客ターミナル | 60〜70、乗降用は約40 | 未確認 | 船幅未確認。[NGA 5.43](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf&type=view#page=90)の4〜5は沖合の錨地 | [JICA 9.5.3](https://openjicareport.jica.go.jp/pdf/12266045_02.pdf#page=25)のフェリー乗り場。対岸のヌエバ・ヘロナの河幅・水深は含めません。 |

## 米国・プエルトリコ

| 港・対象施設 | 施設長または係留区間 | 水深 | 船幅と区画の注意点 | 景観の根拠 |
|---|---:|---:|---|---|
| キーウェスト・マロリー岸壁 | 全長265.2。南側の係留区間141.4 | 南側の報告値7.9 | 船幅未確認。係留区間はドルフィン2基を用いる客船用の範囲 | [NOAA Coast Pilot 5 第4章 Municipal Wharf](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C04_WEB.pdf#page=7)、[市港湾部](https://www.cityofkeywest-fl.gov/158/Port-Marine)。 |
| マイアミ・7号客船岸壁 | 前面445.0 | 個別未確認 | 船幅未確認。北側・北東側客船区の資料値は約11.0、南東側貨物地区の15.2は対象外 | [NOAA Coast Pilot 4 第10章 Berth 7](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_C10_WEB.pdf#page=30)の北緯25°46′20.13″、西経80°09′29.78″を岸線に合わせます。[郡の港湾資料](https://www.miamidade.gov/govaction/legistarfiles/MinMatters/Y2025/252319min.pdf#page=78)と[旅客棟の紹介](https://www.miamidade.gov/portmiami/cruise-terminals.page?componentID=1741121533812&submit=true)を参照。各棟の実測位置は未確認です。 |
| ポート・エバーグレーズ・Southport北面 | 30A〜C合計731.5 | 計画12.5 | 船幅未確認。ROROランプの幅と船幅は別項目 | [NOAA Coast Pilot 4 第10章 Berth 30A〜C](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp4/CPB4_C10_WEB.pdf#page=24)のコンテナ荷役、[港湾管理者](https://www.porteverglades.net/cargo/facilities/)のヤード・石油タンク。タンクは港全体の設備例で、30A〜C直背後の配置は未確認です。 |
| タンパ・Sparkman水路 | 249号の旧係留区間97.5 | 旧資料3.0〜4.6、MLW | 船幅未確認。北緯27.939444、西経82.440833の旧資料で、同一の描画面かは未確認 | [USACE Port Series No.17、PWD 66、2006年調査](https://usace.contentdm.oclc.org/digital/api/collection/p16021coll2/id/3210/download#page=44)は艀・小型船の係留用。[港全体の一般貨物設備](https://www.porttb.com/cargo-capabilities/general-cargo/)の機能は参考にとどめ、別の深水岸壁の水深は適用しません。 |
| ニューオーリンズ・ミシシッピ川沿岸 | Poland Avenue 284.1 | 同10.6 | 船幅未確認。Poland Avenueは河川距離93.1、Arabiは90.5の別施設 | [港湾管理者のPoland Avenue欄](https://portnola.com/business/cargo/terminals)の一般貨物岸壁と幅10.7の前面エプロン。[近隣Arabi](https://www.stbernardport.com/our-facilities)の長い上屋とばら積み倉庫も外観の参考です。投影先の現況寸法は未確認です。 |
| サンフアン・旧市街南岸 | NOAAの係留区間は第1桟橋234.7、第3桟橋335.9、第4桟橋349.3 | 第1のみ8.2〜9.8 | 船幅未確認。第3・4は[運営者](https://www.sanjuancruiseport.com/port/)とNOAAで係留長の表示が異なります。運営者の最大喫水を岸壁水深には使用しません | [NOAA Coast Pilot 5 第13章 Facilities at San Juan](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C13_WEB.pdf#page=11)の旅客桟橋群。[運営者の案内](https://sanjuancruiseport.com/frequently-asked-questions/)に従い、湾の別地区にあるPan American側と区別します。 |

## 画面上の配置と推定箇所

下表は遠洋航海の高詳細モデルを読み込んだときの配置設定です。画面で見える範囲は視点と地形によって変わります。各行の「描画長」は岸沿いに確保した範囲で、施設の公称値を参考にした場合でも実際の船を係留できる長さは保証しません。

| 地点 | 描画長 m | 資料をもとに選んだ景観と、ゲーム用に決めた配置 |
|---|---:|---|
| ハバナ | 既存の突堤 | 旧市街側の建物と歩廊。地面の高さと陸域に収まる場所を選ぶため、客船桟橋を一律に作り替えません。 |
| マリエル | 702 | 資料にあるクレーン4基を採用。岸壁上の間隔と背後の倉庫・事務所の並びは推定です。 |
| マタンサス | 160 | 砂糖桟橋の延長を参考に、異なる外観の倉庫を置きます。荷役機器の形式・数は推定です。 |
| ヌエビタス | 224 | 一般貨物岸壁と背後の上屋をまとめた模擬区間。個々の桟橋の外形やクレーンの稼働状況は再現していません。 |
| アンティージャ | 133 | 旧岸壁資料の長さを参考にした倉庫と小型事務所。供用再開を示す荷役は描きません。 |
| シエンフエゴス | 181.6 | 市街の正面岸壁を岸線に合わせ、別の細い桟橋を配置。歩廊・植生・車両の場所は推定です。 |
| サンティアゴ・デ・クーバ | 232 | 新多目的岸壁のクレーン3基・倉庫2棟を参考にしています。岸線への投影位置と機種・屋根の外観は推定です。 |
| バタバノ | 68 | 旧資料の範囲から長さを選び、旅客棟と歩廊を配置。乗降に使える区間の長さは未再現です。 |
| キーウェスト | 141 | 客船側の係留区間を目安に旅客棟・歩廊を配置。ドルフィン間の構造は簡略化しています。 |
| マイアミ | 445 | 7号の前面長を参考にしています。建物の数、歩廊、ヤシの位置は推定です。 |
| ポート・エバーグレーズ | 293 | 港内にあるコンテナ設備と貯蔵設備を同じ画面に収めるため、モデル用の区画を設定しました。 |
| タンパ | 244 | 水路沿いに上屋を並べた模擬区間。249号の歴史資料は利用形態の参考に限ります。 |
| ニューオーリンズ | 284 | 前面長はPoland Avenueを参考にし、河岸の長い上屋を模型化しました。位置と荷役機械は推定です。 |
| サンフアン | 204 | 旧市街の旅客港を示す模擬区間。各桟橋の東西の係留長や水深は再現していません。 |

## 適用範囲と利用条件

岸壁を短い描画区間に収めた港があります。資料の寸法と見た目の長さを使い分ける場合は[配置表](src/atlantic-plans.js)の値が画面に使われます。クレーンの稼働、岸壁の供用、荷役許可や通航可否を示すものではありません。

JICA、NGA、NOAA、USACE、港湾管理者、現地報道は、上記の施設の機能、寸法、外観の参考にしました。各資料の図版、写真、海図の転載やテクスチャ化はしていません。原資料の権利と利用条件は各提供元に従います。地形と海岸線の出典・利用条件は[地形資料](NORTH-LAND.md)、シエンフエゴスの建物・岸線は[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)）の派生データです。
