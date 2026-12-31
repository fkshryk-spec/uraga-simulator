# 橋の通過判定 ― 東京湾・名古屋港・瀬戸内海・関門海峡

> **対象**　航法・水深・標識・橋 ／ 橋の通過判定 ― 東京湾・名古屋港・瀬戸内海・関門海峡
>
> **状態**　実装済み　橋の高さ判定
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

ゲームで判定に使うのは、下表の公表値と、水面から船の模型の最上部までの高さです。数値には、設計時の桁下空間、航路高、案内図の表示、船舶の制限高があります。これらは潮位や波、船の積み荷によって変わる実際の余裕高を示しません。**実航海には使用できません。**

桁下高と同じ高さに達すると、余裕がないためゲームでは手前で止まります。名港中央大橋は既に余裕を差し引いた制限高 52.5 m 以下を許容します。[名港三大橋の資料と船型一覧](NAGOYA-BRIDGES.md) に条件を記載しました。幅と高さの組が公表されている場所は、橋の中心から船体が収まる範囲に対応する値を使います。単位はいずれもメートルです。

## 音戸瀬戸

| 橋 | 判定高 | 確認した値と資料 |
|---|---:|---|
| 音戸大橋 | 23.5 | [呉海上保安部の通航案内図](https://www.kaiho.mlit.go.jp/07kanku/senzaki/07_keiziban/pdf/ondo_no_seto.pdf)に記載。橋上の満潮時の表示は[呉市掲載資料](https://www.city.kure.lg.jp/uploaded/attachment/19761.pdf#page=2)を参照。基準面の詳しい定義は未確認。 |
| 第二音戸大橋 | 39.0 | [呉海上保安部の通航案内図](https://www.kaiho.mlit.go.jp/07kanku/senzaki/07_keiziban/pdf/ondo_no_seto.pdf)に記載。潮位の基準面は未確認。 |

両橋の高さは案内図の表示を判定に使っています。海峡の入口では船種も確認します。民間船に限定するのはゲームの設定です。[整備幅60 m・整備水深5 mの出典と適用範囲](ONDO.md)も参照してください。

## 東京湾

| 橋 | 判定高 | 確認した値と資料 |
|---|---:|---|
| 新末広橋 | 未確認 | [江東区の橋梁案内](https://www.city.koto.lg.jp/470208/machizukuri/dorohashi/hashiichiran/kowankyoku/16693.html)で位置と橋長を確認。模型の桁の高さは外観用の推定。通過可能とは判定しません。 |
| 横浜ベイブリッジ | 55 | [横浜市の建設史](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/kousokudoro/kennsetushi.files/0011_20250924.pdf#page=7)の中央径間、航路幅260 mの設計値。基準面は未確認。[海保の水路誌追補](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-01.pdf#page=80)は橋の桁下高を53～56 mと記載。各位置との対応は未確認。 |
| 鶴見つばさ橋 | 49 | [横浜市の建設史](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/kousokudoro/kennsetushi.files/0012_20250924.pdf#page=7)に主航路幅450 mの桁下空間を記載。[海保の水路誌追補](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-01.pdf#page=80)にも49 mと記載。建設史での基準面は未確認。 |
| レインボーブリッジ（東京港連絡橋） | 52、50、48.5、42.7 | [東京都港湾局・表VII-5-1](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/23500_dai_88kai_1-2_2#page=55)の略最高高潮面からの高さ。橋の中央部の全幅250、300、380、500 mにそれぞれ対応。[断面図](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/23626_86shiryo1_2#page=9)を参照。 |
| 東京ゲートブリッジ | 52.2 | [東京都港湾局・表VII-5-1](https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/23500_dai_88kai_1-2_2#page=55)の中央部幅310 m、略最高高潮面からの高さ。[国土交通省の設計資料](https://www.pa.ktr.mlit.go.jp/kyoku/history/pdf/2-3.tokyo.pdf#page=4)にある A.P.+54.6 m は基準面が異なり、東京都の同表では略最高高潮面は A.P.+約2.4 m。 |
| 東京湾アクアブリッジ（東京湾アクアライン） | 未確認 | [千葉県の路線概要](https://www.pref.chiba.lg.jp/doukei/aqualine/aqualinegaiyou/index.html)によると、海ほたる付近は総トン数約2,000トンの船舶を想定した設計。径間ごとの桁下高は未確認。橋の対象は海ほたるから木更津側。川崎側は海底トンネル。 |
| あけみ橋 | 未確認 | [江東区の橋梁一覧](https://www.city.koto.lg.jp/470208/machizukuri/dorohashi/hashiichiran/kowankyoku/16696.html)で橋の位置と規模を確認。桁下高は未確認。 |
| ゆりかもめ高架橋 | 未確認 | [ゆりかもめの営業概要](https://www.yurikamome.co.jp/company/about.html)と[収録区間](docs/ariake-rail.md)を参照。水路を横断する部分の桁下高は未確認。 |
| りんかい線高架橋 | 未確認 | [東京臨海高速鉄道の路線解説](https://www.twr.co.jp/about/tabid/176/Default.aspx)と[収録区間](docs/ariake-rail.md)を参照。水路を横断する部分の桁下高は未確認。 |

橋の本体に接続する取り付け道路には、中央の航路の判定高を流用していません。桁下高が未確認の箇所では実際の高さを表示せず、景観模型と船体模型の重なりを防ぐ処理を別に行います。

## 瀬戸内海・関門海峡

| 橋 | 判定高 | 確認した値と資料 |
|---|---:|---|
| 明石海峡大橋 | 65 | [本四高速・主要橋梁諸元](https://www.jb-honshi.co.jp/corp_index/company/integrated_report/pdf/2024_booklet_disclosure_03.pdf#page=1)の航路高。略最高高潮面基準。 |
| 大鳴門橋 | 41 | [本四高速・主要橋梁諸元](https://www.jb-honshi.co.jp/corp_index/company/integrated_report/pdf/2024_booklet_disclosure_03.pdf#page=1)の航路高。略最高高潮面基準。 |
| 北備讃瀬戸大橋 | 65 | [本四高速・北備讃瀬戸大橋](https://www.jb-honshi.co.jp/seto-ohashi/shoukai/6kyou5.html)の桁下高。略最高高潮面基準。 |
| 南備讃瀬戸大橋 | 65 | [本四高速・南備讃瀬戸大橋](https://www.jb-honshi.co.jp/seto-ohashi/shoukai/6kyou6.html)の桁下高。略最高高潮面基準。 |
| 来島海峡第一大橋 | 36 | [本四高速・主要橋梁諸元](https://www.jb-honshi.co.jp/corp_index/company/integrated_report/pdf/2024_booklet_disclosure_03.pdf#page=1)の航路高を採用。[本四高速・橋の紹介](https://www.jb-honshi.co.jp/shimanami/about/shimanami/p07.html)では桁下高46 m。どちらも略最高高潮面基準で、値が異なる理由は未確認。 |
| 来島海峡第二大橋 | 65 | [本四高速・来島海峡大橋](https://www.jb-honshi.co.jp/shimanami/about/shimanami/p07.html)の桁下高。略最高高潮面基準。 |
| 来島海峡第三大橋 | 65 | [本四高速・来島海峡大橋](https://www.jb-honshi.co.jp/shimanami/about/shimanami/p07.html)の桁下高。略最高高潮面基準。 |
| 関門橋 | 61 | [関門水先区水先人会の引受基準](https://www.kanmon-pilot.jp/pdf/hyojyun.pdf#page=5)の船舶の制限高。[門司海上保安部掲載の資料](https://www.kaiho.mlit.go.jp/07kanku/moji/sub_page/11_tunami/sub_page/03_guideline/Z1_guidelinedata/Z100_H250925.pdf#page=11)はこの61 mと、最高高潮面基準の橋桁高63 mを区別して記載。 |

瀬戸大橋のうちここで扱うのは、ゲーム内で備讃瀬戸航路を横切る北備讃・南備讃の2橋です。

判定データは [src/jp-clearances.js](src/jp-clearances.js) にあります。
