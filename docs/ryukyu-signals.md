# 奄美・沖縄航路の港則・航路標識・サンゴ分布・フェリー

> **対象**　航法・水深・標識・橋 ／ 奄美・沖縄航路の港則・航路標識・サンゴ分布・フェリー
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

船は国内用の汎用「フェリー145m級」です。航路の案内、地形、施設、標識、緑色のサンゴ分布は模擬用です。管制の現示や操船指示は受信せず、法令上の入出港可否を判定しません。**実航海には使用できません。**

[7港の経路と地形](ryukyu-route.md) ／ [旅客岸壁・ターミナルの位置](ryukyu-ports.md) ／ [収録データ](../data/ryukyu-aids.json)

## 港名を押したときの港則・管制欄

[港則法施行令](https://laws.e-gov.go.jp/law/340CO0000000219) 別表第一の港域、別表第二の特定港と、[港則法施行規則](https://laws.e-gov.go.jp/law/323M40000800029) 別表第一の港区、別表第二の航路、別表第四の信号を照合しました。画面の判定は**一部確認**です。港湾法上の港名、フェリー乗り場の呼称と港則法の区域名が異なる場合があります。

| 港 | 確認できたことと収録範囲 |
|---|---|
| 鹿児島新港 | 鹿児島港は特定港。新港航路は、新港南防波堤灯台と新港北防波堤突端のそれぞれから東300 m・西150 mへ引いた線の間の海面です。参考線は両防波堤の間を通ります。 |
| 名瀬 | 特定港。[奄美海上保安部の業務紹介](https://www.kaiho.mlit.go.jp/10kanku/amami/11_desc.html)で名瀬港長の業務を確認。施行規則別表第二・第四に名瀬の項目は見つからず、指定航路や信号を追加していません。 |
| 亀徳・和泊・与論 | [奄美海上保安部の手引き、PDF 3ページ](https://www.kaiho.mlit.go.jp/10kanku/amami/pdf/koujisinseitoutebiki.pdf#page=3)で奄美群島の適用港に挙がるのは名瀬と古仁屋です。この3港は同表の対象外です。港湾管理や地域の他の規則については未確認です。 |
| 本部 | 施行令別表第一の渡久地の港域を参照。特定港一覧に渡久地はありません。[海上保安庁の水路誌追補、PDF 21ページ](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-09.pdf#page=21)では瀬底大橋を挟んで北の渡久地地区と南の本部地区を区別しています。寄港するのは南側です。 |
| 那覇 | 特定港。[那覇海上保安部の解説](https://www.kaiho.mlit.go.jp/11kanku/naha/nahashingousho.html)と[水路・管制信号の図](https://www.kaiho.mlit.go.jp/11kanku/naha/img/panfuretto1.pdf#page=3)で、那覇水路の航行管制と那覇・那覇第二の両信号所による閃光信号を確認しました。ゲームには信号の切り替えや待機指示はありません。 |

## 収録した灯台・導灯・指向灯・灯浮標

航路周辺から21件を選び、度分秒の位置を十進度に変換しました。下表のうち13件は公表資料の灯質を参照し、残り8件は灯質を未確認としています。資料には旧ページや工事仕様書が含まれます。灯器の現況や移設、休止、臨時の変更を網羅していません。

| 標識 | 収録内容・参照資料 |
|---|---|
| 鹿児島の5灯台 | 新港南、本港北、谷山一区北、谷山二区東・南の各防波堤灯台。[施行規則](https://laws.e-gov.go.jp/law/323M40000800029)の位置を参照。灯質未確認。 |
| [佐多岬灯台](https://www.kaiho.mlit.go.jp/10kanku/toudai/toudai/satamisaki.html) | 白色、10秒に1閃、21海里。 |
| 名瀬港・大熊港 | [西防波堤](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_f/nazenisi/nazenisi.htm)は赤色、3.5海里。[東防波堤](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_c/nazehigasi/nazehigasi.htm)は緑色、5海里。[大熊港D防波堤](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_c/daikuma-d/daikuma.htm)は緑色、3.5海里。各4秒に1閃。 |
| [亀徳港南防波堤灯台](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_i/kametokuminami/kametokuminami.htm) | 緑色、4秒に1閃、5海里。 |
| [和泊港導灯](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_j/wadomari/wadomari.htm) | 前灯のみ。不動赤光、7.5海里。前後灯の重なりによる案内は未再現。 |
| [与論港灯台](https://www.kaiho.mlit.go.jp/10kanku/toudai/toudai/yoron.html)・[供利指向灯](https://www.kaiho.mlit.go.jp/10kanku/amami/old%20HP/01gyoum/toudai_photo/toudai_k/tomori/tomori.htm) | 灯台は白色、7秒に2閃、12海里。供利は不動光で白13.5、緑11、赤10海里。明弧の幅から色の境界を概算。 |
| 渡久地港の6件 | 南防波堤灯台は[施行令](https://laws.e-gov.go.jp/law/340CO0000000219)の位置を参照し、灯質は未確認。灯浮標は[第十一管区海上保安本部の工事仕様書、PDF 13ページ](https://www.kaiho.mlit.go.jp/11kanku/nyusatu/007-reiwa8nenndo/kouji/kouji78/kouji78siyousyo.pdf#page=13)で第一、本部第一、第二、第五、瀬底第一の位置・色・周期を参照。第五は緑色で3秒に1閃。第二は赤色、他の3基は緑色で6秒に2閃。光達距離は未確認。描画用の4海里は推定。 |
| 那覇の2灯台 | 那覇港新港第一防波堤南灯台、那覇港右舷灯台。[那覇水路の区域説明](https://www.kaiho.mlit.go.jp/11kanku/naha/img/panfuretto1.pdf#page=3)と施行規則で位置を確認。両灯台の灯質は未確認。管制用の信号所とは別の標識です。 |

点滅時の細かな明暗時間や同期、光の見え方、造形は描画用の概略です。写真や灯台表をそのまま掲載していません。

## 緑色の着色と浅所の注記

[環境省「いきもの地図」](https://www.biodic.go.jp/ikimonomap.html)の[第4回自然環境保全基礎調査・サンゴ礁地域](https://geoportal.env.go.jp/datasets/5f92507ea20f43b4a7ee4b6ca4a0263e_0/about)を加工しました。[調査報告](https://www.biodic.go.jp/reports/4-13/s031.html)によると、鹿児島県・沖縄県のサンゴ礁海域調査は1990～1992年度の資料です。

取得した1,754件から「タイプ」が「造礁」で始まる696件を抽出。面を結合し、各港の目標点から経度±0.149度・緯度±0.126度の範囲に切り出しました。小面積の形状を除き、輪郭を簡略化して163群を収録しました。緑色は**過去のサンゴ分布**を示します。現在の生息、礁の高さ、水深や船底余裕の表示には使えません。無着色の場所に礁がないとも判断できません。

別に、海上保安庁の水路誌追補にある[瀬底島北方](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-09.pdf#page=21)と[慶伊瀬島付近](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/105/105-2021-01.pdf#page=16)の記述を参照しました。浅所の注記2件は地域を示す概略点です。個々の干出礁の正確な位置や範囲を示していません。

## フェリー145m級

[運航者の建造時資料](https://www.aline-ferry.com/newship/0001_kikou/)にある全長145 m、幅24 m、約8,100総トン、航海速力21 ktを参照。[実船試験資料の対象船舶表、PDF 8ページ](https://www.classnk.or.jp/classnk-rd/assets/pdf/report/2013/11-55_2.pdf#page=8)には2機1軸、可変ピッチプロペラ1基、満載喫水6.25 mの記載があります。同表の「長さ」135 mは全長と同じ定義か未確認のため、全長の欄には使っていません。

ゲームでは喫水を6.3 mに丸め、船首・船尾スラスター、最大速力、機関応答、旋回・停止性能、視点位置と外観を汎用船向けに仮定しました。[離着岸の補正と推定範囲](docking-drive.md)も参照してください。実在船の運航や搭載機器一式の再現ではありません。

## 出典と利用条件

- 海上保安庁の公表資料を要約し、位置や灯質の表記を変換しました。[海上保安庁の利用条件](https://www.kaiho.mlit.go.jp/questions/post-1.html)に従い、出典と加工内容を記載しています。[海洋情報部の別規定](https://www1.kaiho.mlit.go.jp/copyright.html)には水路業務法等に関する注意があります。水路図誌の図版は収録していません。
- サンゴ分布は環境省の公開データの加工物です。[環境省の著作権・リンク規定](https://www.env.go.jp/mail.html)では個別の権利表示がない場合に公共データ利用規約第1.0版が適用されます。再利用時には各データの個別条件と第三者の権利を確認し、出典と加工の事実を明示してください。
- 運航者、研究機関の資料は公表諸元を読み取る目的で参照しました。外部の文章・写真・図表・データに、本体のソフトウェアライセンスが一律に適用されることはありません。
