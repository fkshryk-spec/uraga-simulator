# 船舶別の出典と操縦性能

> **対象**　民間船・性能・船体 ／ 船舶別の出典と操縦性能
>
> **状態**　古い資料　冒頭の22船型は当時の対象数。現在の船一覧を優先
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　船の寸法・性能または造形。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[操船モデル](data/ships.json)の自船22船型、ジブチ港限定のばら積み船、選択対象外のASEV、交通船・支援船を収録。寸法・速力の記載がある資料と、類似船を参考にした値、ゲーム用に決めた値を分けました。発見できなかった公試成績や類推元は未確認としています。実航海には使用できません。

## 自船と非選択モデルの計算結果

計算に使う長さ・幅・喫水の単位は m。表の船種名には[公表資料の全長](https://uraga-sim-dev.github.io/uraga-simulator/ship-lengths.html)を使い、運動計算値とは区別する。巡航上限を設定した船では実船の最高値と異なります。停止は各船のゲーム内上限から最大後進を指示し、初めて前進速力がゼロ以下になるまで。回頭は別に12 ktから機関指示を保って右舵30°を指示し、180°で横移動量を測りました。無風・無流、時間刻み0.05秒。最後の3列は[ゲーム内での計算値](src/dynamics.js)です。

| 船 | 長 × 幅 × 喫水 | 上限 kt | 後進 kt | 旋回係数 | 制動係数 | 停止 m | 停止 秒 | 回頭横移動 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| コンテナ船 | 200 × 32 × 13 | 21.5 | 9 | 3.8 | 8 | 1668.6 | 230.0 | 758.2 |
| コンテナ船364m級 | 364 × 50.6 × 16 | 22.5 | 9 | 3 | 15 | 5782.2 | 835.6 | 1113.0 |
| タンカー180m級 | 180 × 32.2 × 11 | 15.3 | 7 | 3.5 | 9 | 1535.5 | 320.5 | 632.2 |
| LNG船 | 289.5 × 49 × 11.9 | 19.5 | 6.5 | 3.281 | 13.38 | 4498.4 | 766.4 | 957.3 |
| ケープサイズ級バルカー | 292 × 45 × 18.2 | 15.3 | 6.5 | 3.28142 | 13.37154 | 3974.8 | 877.9 | 964.5 |
| VLCC 330m級 | 330 × 60 × 20 | 15.8 | 6 | 3.2 | 15 | 5077.3 | 1114.5 | 1064.9 |
| カーフェリー79m級 | 79 × 18 × 3.2 | 13 | 8 | 3.2 | 3.6 | 180.3 | 52.9 | 253.0 |
| フェリー144m級 | 144 × 23 × 5.9 | 20 | 8 | 3.2 | 3.6 | 338.9 | 63.8 | 459.0 |
| フェリー224m級 | 224.5 × 26 × 7.4 | 32 | 8 | 3.2 | 3.6 | 560.6 | 64.5 | 715.3 |
| プレジャーボート | 10 × 3.1 × 0.8 | 35 | 10 | 2.48 | 5 | 49.6 | 4.9 | 25.4 |
| 1912年 大型客船 | 269.1 × 28.2 × 10.5 | 23 | 10 | 4.36 | 3.5 | 883.0 | 203.4 | 1170.1 |
| 戦艦 131.7m級（航行想定） | 131.7 × 23.2 × 8.28 | 18.45 | 8 | 3.75 | 6.5 | 1472.2 | 310.6 | 342.3 |
| 外輪船 78.3m級（航行想定） | 78.3 × 20.4 × 6.25 | 12 | 4 | 4.4 | 4.2 | 305.2 | 85.5 | 346.4 |
| 駆逐艦 129.5m級（航行想定） | 129.5 × 11.2 × 4.14 | 40 | 15 | 4.25 | 6.8 | 958.3 | 77.8 | 503.7 |
| 駆逐艦 118.5m級 A（航行想定） | 118.5 × 10.8 × 3.76 | 35.5 | 15 | 4.05 | 6.4 | 803.4 | 74.0 | 439.0 |
| 駆逐艦 118.5m級 B（航行想定） | 118.5 × 10.36 × 3.811 | 34.59 | 15 | 4.15 | 6.1 | 767.7 | 72.4 | 449.2 |
| 護衛艦 151m級 | 151 × 17.4 × 5.3 | 30 | 15 | 3.88 | 3.2 | 479.5 | 56.3 | 520.7 |
| 護衛艦 248m級 | 248 × 38 × 7.1 | 30 | 15 | 3.88 | 3.2 | 793.5 | 93.2 | 860.1 |
| 護衛艦 161m級 | 161 × 21 × 6.2 | 30 | 15 | 3.88 | 3.2 | 514.7 | 60.5 | 558.8 |
| 護衛艦 133m級 | 133 × 16.3 × 4.7 | 30 | 15 | 3.88 | 3.2 | 426.9 | 50.1 | 461.9 |
| 巡洋艦 172.8216m級 | 172.82 × 16.76 × 10.06 | 30 | 12 | 3.9 | 4.1 | 488.0 | 56.7 | 673.2 |
| 航空母艦 332.85m級 | 332.85 × 76.8 × 11.9 | 30 | 12 | 4.1 | 5.5 | 1593.7 | 174.5 | 1358.9 |
| ASEV（想定モデル） | 190 × 25 × 7 | 30 | 15 | 3.88 | 3.25063 | 617.9 | 72.5 | 659.3 |

基準長 L は運動計算用の referenceLength、未指定なら全長です。旋回半径の基準は L × 旋回係数 ÷ 2。制動の基準加速度は上限速力（m/s）の二乗 ÷（2 × L × 制動係数）。推力遅れや速力による変化を加えます。元の資料から実船の係数を決定できない場合、係数はゲーム上の仮定です。

## ケープサイズ級バルカー 292m

- [川崎造船の引渡資料（2010年3月1日）](https://www.khi.co.jp/pressrelease/detail/c3100301-1.html)から全長292 m、型幅45 m、型深さ24.7 m、夏期満載型喫水18.2 m、総トン数92,977、載貨重量182,534 tを採用。ディーゼル主機1基の連続最大出力は17,780 kW、87 rpmです。航海速力約15.3 ktを演習上限としました。
- 同規模の別船の[今治造船の資料（2024年10月15日）](https://www.imazo.co.jp/news/241015/)を参考に9船倉・9ハッチとしました。船上荷役クレーンを持たない外観、各部寸法と配置、船橋眼高31.4 m、水面上高46 m、錨泊装備は推定です。錨泊時の排水量は載貨重量に船体・装備約2.4万 tを加えて約20.6万 tと仮定しています。
- 旋回、制動、推力と舵の応答は、ばら積み船190m級とVLCC 330m級の既存設定から推定しました。後者の重みは全長から (292 − 189.99) ÷ (330 − 189.99) ≈ 0.7286 とし、各係数を線形補間。機関各段は前進上限を除き、補間後に0.5 kt刻みに丸めました。推力時定数約256秒、反転待ち約149秒、回頭応答約25秒です。船内の性能表で使う時間刻み1/60秒の静水試験では、12 ktから最大後進で約2,987 m・797秒、右舵30°の戦術旋回径は約964 mです。
- 夏期満載で固定し、収録した水深・航路幅・回頭水域から入港困難と判定した港では選択を制限します。選択時には公表基準水深を用い、潮位補正は含みません。資料のない港について入港可否を保証するものではありません。

## LNG船

- [造船所の引渡資料（2004年4月13日）第2・3節](https://www.khi.co.jp/pressrelease/detail/c3040413-1.html)の全長289.50 m、型幅49.00 m、型深さ27.00 m、満載型喫水11.90 m、総トン数118,219、載貨重量77,351 tを採用。モス型独立球形タンク4基の合計容積は−163 ℃、充填率98.5%で145,494 m³。主機は蒸気タービン1基、連続最大出力26,900 kW、80 rpm。航海速力約19.5 ktを演習の上限としました。試運転最高速力は未確認です。
- 満載の液化ガス運搬船を想定。球形タンク4基を同容量と仮定すると、球の直径は (6 × 145,494 ÷ 0.985 ÷ 4 ÷ π) の立方根で約41.3 mです。外装を含む直径42.2 m、船橋の視点高さ42.2 m、水面上高56 m、各部の配置・塗色は推定です。
- 操船性能は実船の試験値を確認できないため、既存のタンカー180m級とVLCC 330m級の設定から推定。全長比 (289.5 − 180) ÷ (330 − 180) = 0.73 により、各係数を前者の27%と後者の73%の和にしました。推力時定数256.55秒、反転待ち148.95秒、回頭応答25.49秒です。機関各段のうち前進上限を除く設定と舵効の目安は同じ補間後に0.5 kt刻みに丸めました。前進は5.5、7.5、10、12.5、19.5 kt、舵効の目安は5 ktです。推力は1系統にまとめ、タービン固有の応答とプロペラの横圧力は未反映です。
- [錨泊モデル](src/anchor.js)の錨重量14,119 kg、錨鎖径102 mm、片舷12節も同じ2船の全長比から推定して丸めました。錨鎖孔の水面上高15.1 mは型深さから満載型喫水を引いた値で代用しています。球形タンクの張り出しを考慮した受風面積（正面1,480 m²、側面6,150 m²）と排水量113,000 tは演習上の仮定です。
- 船内の操船性能表は時間刻み1/60秒で終点を補間します。静水での停止は12 ktから2,534.4 m・633.8秒、19.5 ktから4,498.5 m・766.3秒です。上の比較表とは時間刻みが異なります。

## フェリー144m級と224m級

- 144m級は[造船所の記録](https://www.naikaizosen.co.jp/shiplist/ferry/page/2/)の全長144.13 mを144 mに丸め、幅23 m、[公表速力](https://www.tsugarukaikyo.co.jp/cms/wp-content/uploads/pressrelease20200605.pdf#page=2)約20 ktを採用。喫水5.9 mは演習用の推定です。
- 224m級は[運航者の船内案内図](https://www.snf.jp/cms/wp-content/uploads/2023/06/hmak_deckplan230627.pdf)から全長224.5 m、幅26 m、航海速力30.5 ktを採用。[造船所技報41巻6号、表1](https://www.mhi.com/jp/technology/review/sites/g/files/jwhtju2326/files/tr/pdf/416/416338.pdf)から喫水7.4 m、試運転32.04 ktを丸めた最大32 ktを採用。全長の資料差は運航者の表記を優先しました。
- 両船とも外観・船橋位置・水面上高（32／41 m）・機関各段・操船性能は演習用の推定。79 m級と同じ旋回・制動係数を使い、機関・切替・回頭の遅れを船長比の平方根で、軸間隔を幅比で調整しました。推進装置は等価な2軸に簡略化しています。

## 追加船

| 船 | 公表・報告値 | 推定・計算方法 |
|---|---|---|
| 1912年 大型客船 | [英国王立博物館グリニッジ](https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet)の全長882.75 ftと幅92.5 ftを換算し269.1 × 28.2 m。航海21 kt、最大推定23～24 ktの下限を採用。[英国調査報告](https://titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php)の満載喫水34 ft 7 inを約10.5 mに丸めました。レシプロ2基とタービン1基の3軸。[研究団体の諸元表](https://titanicinternationalsociety.org/wp-content/uploads/2020/02/titanic-fact-sheet.pdf)の排水量52,310 tons、出力46,000 hpを記録。トンの単位区分は未確認。 | [試運転の解説資料](https://www.museumsworcestershire.org.uk/wp-content/uploads/2021/05/8.-Sea-Trials.pdf)を参考に20 ktから850 yd（777.24 m）。195秒は指定された校正目標で、一次資料での裏付けは未確認。[停止試験](test/liner1912.test.mjs)で推力係数2.30185・0.40353、応答10秒、切替8秒を使用。[大学講義資料](https://web.mst.edu/rogersda/american%26military_history/TITANIC%20LECTURE%20NOTES.pdf)の検索抜粋にある3,850 ftを直径と仮定し、0.3048倍して全長で割り旋回係数4.36。試験条件は未確認。後進と前進中間段は仮定。 |
| ASEV（選択不可） | [建造報道](https://trafficnews.jp/post/738542)で約190 × 25 m、基準約12,000 t、約30 kt。公試の確認値はありません。 | [護衛艦 170m級の主要目](https://www.mod.go.jp/msdf/equipment/ships/ddg/maya/)に既存モデルの係数を仮定。旋回基準径659.6 m × 190/170 = 737.2 m。制動基準は544 m × (12000/8200)^(1/3) ≈ 617.6 m。喫水7 m、後進15 kt、応答、構造物の寸法は仮設定。[推定一覧](ASEV.md) |

## コンテナ船、タンカー、カーフェリー、プレジャーボート

いずれもゲーム用の船型。全長、幅、喫水の単位は m、速力は kt。船社・造船所の航海速力をゲーム内の前進上限に採用した船がある。公試最高速力は確認できた場合に限り別記した。排水量、載貨重量、総トン数は別の数値として扱った。

| 対象 | 公表値・試験条件と出典 | ゲームへの反映と確度 |
|---|---|---|
| コンテナ船200 m級 | [造船所の3,055 TEU型船引渡資料 p.1](https://www.jmuc.co.jp/news/assets/INTERASIA%20TENACITY%20delivery.pdf#page=1) は203.50 × 34.80、喫水11.50、載貨重量37,160 t、航海21.50。[運輸安全委員会の別船の載荷時速力表 p.20](https://jtsb.mlit.go.jp/ship/rep-acci/2022/MA2022-6-1_2019tk0024.pdf#page=20) は極微速から港内全速まで6.0、7.5、10.6、12.7、航海19.7 | 航海21.5を採用。200 × 32、喫水13、排水量48,000 tは仮設定。前進4段は6、8、10、13。比較表との順番ごとの差は0、+0.5、−0.6、+0.3。設定経緯を一律の四捨五入とは確認できず、4段は参考値 |
| コンテナ船364 m級 | [造船所の呉建造実績](https://www.jmuc.co.jp/archives/location/kure/)に364.15 × 50.60、夏季満載喫水15.79、航海22.5の例。[ターミナルの同寸法船の記録](https://tcit.com.vn/tin-tuc/tin-hoat-dong-kinh-doanh/tcit-vietnams-largest-deepsea-container-port-set-a-new-record-about-mv-handling-output.html)は14,026 TEU。[英国MAIB報告17/2018 付属A・B](https://assets.publishing.service.gov.uk/media/5bc74aaaed915d0af9f3c8a2/2018_-_17_-_CMA_CGM_Centaurus_Annexes.pdf)は別船363.61 × 45.6の資料 | 364 × 50.6、喫水16は長さ・喫水を整数mに丸めた値と一致。載貨時の喫水は仮定。航海22.5。前進4段は別船の付属A水先人カードの5.2、8.5、12.2、16.0と一致。付属Bの船橋掲示表では載荷時の港内全速が16.3。異なる船の参考値であり、この級での実測は未確認 |
| タンカー180 m級 | [造船所のMR型船引渡資料](https://www.jmuc.co.jp/news/2018/09/mrnord-jewel.php) は182.50 × 32.20、航海15.3。[別船の設計要目 p.15](https://hb.hr/wp-content/uploads/2014/12/tankers.pdf#page=15) は182.50 × 32.20、設計喫水11.00、同喫水で主機出力90%の試運転速力15.75 | 180 × 32.2、航海15.3。長さは2.5 m短縮。喫水11は同寸法の別船から転用。前進4段5、7、10、12は下記教材の載荷例と最大0.1差。対象船での試験根拠がなく仮設定 |
| VLCC 330 m級 | [造船所の引渡資料](https://www.jmuc.co.jp/news/2016/06/vlccgem-no1.php) は330 × 60、喫水21.58、載貨重量302,652 t、航海15.8。[別設計の技報](https://www.jmuc.co.jp/rd/technical-review/assets/VOL18_c1_methanol-dualfuel-type-malacca-max-vlcc.pdf) の通峡時喫水20.5、夏季満載喫水21.0 | 330 × 60、航海15.8を採用。喫水20は前者より1.58 m浅い仮設定。排水量320,000 tと前進4段5.5、7.5、10、12.5も仮設定 |
| カーフェリー79 m級 | [東京湾フェリー船体紹介](https://www.tokyowanferry.com/guide/hull/) の2隻は全長79.0と79.1、航海13。[しらはま丸の建造時資料 p.13](https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol43-06.pdf#page=13) は79.09 × 16.00、満載喫水3.40、満載航海13.5、試運転最大15.02、2軸可変ピッチ。[運輸安全委員会の事故報告 p.1](https://jtsb.mlit.go.jp/ship/rep-acci/2024/keibi2024-10-10_2024yh0033.pdf#page=1) は出航時の船首尾喫水約3.2 | 全長79、航海13は現行船社案内と一致。喫水3.2は特定日の記録から転用。幅18は仮設定で、建造時資料の型幅と2 m差。前進4段3、5、8、11、軸間8 m、その場回頭の開始上限3も仮設定 |
| プレジャーボート | [船外機用手動油圧操舵装置 MHS-32VX](https://www.unikas.co.jp/product/product_hss/mhs32_36vx.html) の舵輪回転数は6.9回 | 10 × 3.1、喫水0.8、排水量5 t、上限35、後進10は架空。転舵13°/秒も仮設定。ゲームの左右各30°を端から端まで60 ÷ 13 ≈ 4.62秒とすると、6.9回の舵輪を毎秒約1.5回転させる計算。操舵装置の仕様だけでは人の回転速度は決まらない |

### 速力段と操縦応答の読み方

[東京海洋大学の機関指示教材 p.2](https://www2.kaiyodai.ac.jp/~takagi/ime/0008_engine_orders.pdf#page=2)で、同一回転数でも積載状態により速力が変わる例を確認した。載荷時は極微速から港内全速まで5、7、10、11.9で、半速時は10 ÷ 11.9 ≈ 84%。個々の船の後進速力は回転数だけから確定できない。ゲームの後進各段・舵効の目安はすべて仮設定。航路用の12 ktは別の操作とした。

下表の旋回半径は `src/dynamics.js` の基準舵角30°に対応する計算値で、基準長 × 旋回係数 ÷ 2。制動の基準長さは基準長 × 停止係数で、これを D、上限速力を m/s に換算した値を V として加速度の尺度を V² ÷ (2D) とする。実際の運動には指令遅れ、抵抗、推力の変化も作用する。両係数と転舵速度、応答遅れは仮設定で、下表を実船の旋回径や停止試験の実測値として扱うことはできない。

| 船型 | 後進各段または上限 kt | 旋回係数 → 基準半径 m | 停止係数 → D m | 転舵速度 °/秒 |
|---|---|---|---|---|
| コンテナ200 | 2、4、6、9 | 3.8 → 380 | 8 → 1,600 | 2.5 |
| コンテナ364 | 2、4、6、9 | 3 → 546 | 15 → 5,460 | 2.8 |
| タンカー180 | 2、3.5、5、7 | 3.5 → 315 | 9 → 1,620 | 2.6 |
| LNG船 | 1.5、3、4.5、6.5 | 3.281 → 474.9 | 13.38 → 3,873.5 | 2.527 |
| ケープサイズ級バルカー | 1.5、3、4.5、6.5 | 3.28142 → 479.1 | 13.37154 → 3,904.5 | 2.52714 |
| VLCC 330 | 1.5、3、4.5、6 | 3.2 → 528 | 15 → 4,950 | 2.5 |
| フェリー79 | 2、4、6、8 | 3.2 → 126.4 | 3.6 → 284.4 | 3 |
| プレジャー | 上限10 | 2.48 → 12.4 | 5 → 50 | 13 |

## 歴史船5隻

級の要目、個艦の試験についての報道、ゲームで選べる値を分けた。戦艦 131.7m級の1902年の記事は誌面を照合した。その他は公開要目表、研究者の回顧、公開資料の該当箇所に基づく。各艦の公試成績原簿や操艦号令の原本までは確認できていない。

| 対象 | 公表値・試験条件と出典 | ゲームへの反映と確度 |
|---|---|---|
| 戦艦 131.7m級 | [記念艦保存団体](https://kinenkan-mikasa.or.jp/kids/mikasa/sobi.html) は長さ122 m、幅23 m、排水量15,140トン、18 kt、15,000馬力。[艦別要目の二次資料](https://www.kasado.net/Battleships/Japan/Mikasa_1902.html) は全長131.7 m、水線長126.5 m、垂線間長122 m、幅23.2 m、喫水8.28 m。[1902年の米海軍協会誌 pp.119–120](https://archive.org/details/sim_united-states-naval-institute-proceedings_1902-03_28_1/page/119/mode/1up) は保証18 ktに対し深水試験18.6 kt・16,400指示馬力、6時間石炭消費試験17.3 kt・12,235指示馬力。試験時15,200トン、喫水27 ft 2 in | 船体は全長、運動計算は水線長。喫水は27 ft 2 inを換算して8.28 m。保存会のトンを英トンと仮定し、15,140 × 1.0160469 ≈ 15,383 t。上限18.45 ktはゲームの設定値。記事の深水試験値とは異なる。米海軍協会誌は当時の記事であり、日本海軍の公式成績表とは区別する |
| 駆逐艦 129.5m級 | [特設艦船データベース要目表 No.189](https://www.tokusetsukansen.jpn.org/J/Data/K121.pdf#page=5) に全長129.5 m、幅11.2 m、喫水4.14 m、75,000馬力、39 kt。[『船舶』掲載の回顧](https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/senpaku/senpaku-vol57-02.pdf#page=93) は39 ktと過負荷全力40.90 ktを区別。[模型説明書](https://cdn.simba-dickie-group.de/downloads/300031460/300031460_Shimakaze.pdf#page=1) は全力2,921トン・40.37 kt、105%過負荷2,894トン・79,240馬力・40.9 kt | 寸法は要目表、排水量は全力試験の記載値2,921を採用。喫水がその試験時の値かは未確認。上限40 ktはシミュレーター用。全力時の馬力は説明書の検索テキストと既存データに差があり、原表での確定は保留 |
| 駆逐艦 118.5m級 A | [海上自衛隊第1術科学校の公開模型資料 p.2](https://www.mod.go.jp/msdf/onemss/pepakurafuto/yukikaze-zumen.pdf#page=2) に全長118.5 m、基準排水量2,000 t、速力35.5 kt。[新造時要目をまとめた二次資料](https://www7a.biglobe.ne.jp/~kure_chin/photo/nagasako/park_nagasako00a/park_nagasako058/zspec_yukikaze.html) は水線最大幅10.8 m、喫水3.76 m、公試排水量2,500 t、52,000馬力、35.0 kt | 速力上限は前者の35.5 kt、幅・喫水・公試排水量は後者。35.0と35.5の差の理由は未確認。35.5 ktを個艦の公試実測と断定しない |
| 駆逐艦 118.5m級 B | [『船の科学』第17巻第8号の復旧・性能改善後の要目表、PDF p.112](https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol17-08.pdf#page=112) は該当欄に全長118.5 m、最大幅10.36 m、公試排水量2,426.582トン、同喫水3.811 m、50,133馬力、383 rpm、速力34.59 kt | 掲載値を採用。復旧・性能改善後の条件に限る。同表の乾舷2.607 m、GM 0.848 m、KG 4.062 mは参考情報。復原性の実船計算には使用していない |
| 外輪船 78.3m級 | [米海軍歴史遺産司令部 DANFS](https://www.history.navy.mil/research/histories/ship-histories/danfs/s/susquehanna-i.html) は長さ257 ft、幅45 ft、喫水20 ft 6 in、2,450トン。[Silverstone『The Sailing Navy, 1775–1854』p.72](https://lcps-stamps.org/wp-content/uploads/2019/05/TheSailingNavy1775-1854Silverstone-2006.pdf#page=93) は257 ftを垂線間長とし、外輪込みの全幅69 ft、喫水19 ft 6 in、排水量3,824トン、1,450指示馬力、12 ktと記載 | 1 ft = 0.3048 m。[横須賀市掲載の資料 p.1](https://www.city.yokosuka.kanagawa.jp/2150/nagekomi/documents/release_1.pdf#page=1)の全長78.3 mを表示。ほかの資料にある垂線間長とは区別する。船体幅13.72 mと喫水6.25 mは米海軍の値を換算。全幅69 ftの換算は21.03 mで、旧設定20.4 mとは差がある。排水量は英トンと仮定し3,824 × 1.0160469 ≈ 3,885 t。2,450トンは別欄。上限12 ktは艦歴表の値、航海8 ktはゲーム用 |

### 歴史船の操縦特性

類推元となる別の実艦の旋回・停止試験は確認できていない。駆逐艦3隻はゲーム内の護衛艦と同じ計算式を共用する。係数は艦ごとの仮設定で、船体寸法と最高速力だけから実船の性能を求めたものではない。

| 対象 | 基準長 L（m） | 基準旋回直径の係数 | 制動係数 | 推力の時定数（秒） | 後進上限（kt） |
|---|---:|---:|---:|---:|---:|
| 戦艦 131.7m級 | 126.5 | 3.75 | 6.5 | 120 | 8 |
| 駆逐艦 129.5m級 | 129.5 | 4.25 | 6.8 | 15 | 15 |
| 駆逐艦 118.5m級 A | 118.5 | 4.05 | 6.4 | 14 | 15 |
| 駆逐艦 118.5m級 B | 118.5 | 4.15 | 6.1 | 13 | 15 |
| 外輪船 78.3m級 | 78.3 | 4.4 | 4.2 | 19 | 4 |

- 基準旋回半径は L × 旋回直径係数 ÷ 2。駆逐艦3隻はさらに対水速力を6～30 ktに収め、15 ktで割った値の4分の1乗を掛ける。実際の旋回は舵角、船速、応答の遅れで変わる。
- 戦艦 131.7m級の旋回試験は同時代記事の「長さ400 ftの1.5倍」から直径182.88 mと換算した。大舵を維持したときにこの値へ近づける処理、時定数75秒、自然通風相当15.6 kt、機関指示の遅れ35秒と送風150秒は仮設定。記事の15 kt時の出力は7,000指示馬力弱で、補間用の6,950は仮の値。
- 制動の基準加速度は上限速力（m/s）の2乗 ÷（2 × L × 制動係数）。推力と抵抗を別に更新するため、L × 制動係数を実測停止距離とは扱わない。後進上限、前後進の中間段、転舵速度、軸間隔とその場回頭の制限も仮設定。全船の舵角上限30°と、駆逐艦が20 kt以上のときの20°制限はゲームの操舵規則である。

## 現代の護衛艦・米海軍艦艇・巡視船艇

公表諸元、別艦級の参考記事、ゲーム内の仮設定を区別する。ここでの「公表」は各資料の記載値を指す。実艦の操縦試験成績を取得した範囲はない。単位換算は 1 ft = 0.3048 m、1 yd = 0.9144 m とした。

| 対象 | 公表値・比較資料 | ゲームへの反映と確度 |
|---|---|---|
| 護衛艦 151m級 | [海上自衛隊の主要要目](https://www.mod.go.jp/msdf/equipment/ships/dd/takanami/) に全長151 m、幅17.4 m、喫水5.3 m、基準排水量4,650 t、ガスタービン4基2軸、速力30 kt。 | 主要目は公表値。以前の喫水5.5 mは仮設定で、5.3 mが公表値。運動計算だけは既存モデルの基準長150 mを使用。可変ピッチの扱い、後進上限15 kt、軸間8 m、その場回頭の開始上限3 kt、機関指示の段階は仮設定 |
| 巡洋艦 172.8216m級 | [米海軍太平洋水上部隊の巡洋艦諸元](https://www.surfpac.navy.mil/Warships/By-Class/Cruiser/) は全長567 ft、幅55 ft、満載9,754.06メートルトン、30 kt超。[NAVSEAの巡洋艦資料 p.1](https://www.navsea.navy.mil/Portals/103/Documents/TeamShips/SEA21/InactiveShips/Historic/2011/CG47_TICONDEROGA%20DOE_FINAL%2005%2013%2015.pdf#page=1) は最大航海喫水33 ft | 表示全長は567 ft × 0.3048 = 172.8216 m。運動計算用の長さ172.82 m、幅16.76 m、喫水10.06 mは換算値を小数第2位まで丸めた。排水量9,754 tは級の公表値を丸めた。喫水は個艦値を級のモデルへ転用。公表速力の下限を目安にゲーム上限30 kt、後進12 ktは仮設定 |
| 航空母艦 332.85m級 | [米海軍航空部隊航空母艦諸元](https://www.airpac.navy.mil/Organization/Distinguished-Visitor-Info/Important-Links-and-Info/) は全長1,092 ft、船体幅134 ft、飛行甲板幅252 ft、30 kt超。排水量は同表の約97,000 tonsと[米海軍の航空母艦紹介記事](https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/2248168/nimitz-50-years-of-teamwork-and-tradition/)の100,000 tonsで差がある | 332.85 m、40.84 m、76.8 mは公表換算値。ゲームの幅には飛行甲板幅を使用。上限30 kt、後進12 kt。排水量100,000 tは紹介記事を参考にした規模の仮設定で、厳密なメートルトン換算は未確認。喫水11.9 mも仮設定。艦載機の機数・配置は演出 |
| 海上保安庁の巡視船・巡視艇（他船） | [第三管区の装備紹介](https://www.kaiho.mlit.go.jp/03kanku/equip/) に複数の長さの巡視船。[函館海上保安部](https://www.kaiho.mlit.go.jp/01kanku/hakodate/concept.html) の「つがる」は105.4 × 14.6 m、「ゆきぐも」は32 × 6.5 m | 函館の2隻は寸法比較の例。巡視船艇はAIS表示専用です。すれ違い演習の2隻は民間の貨物船と作業船です。AIS船は報告寸法を優先。名称による所属判定は推定。長さ欠測は105 m、幅欠測は全長50 m未満で6.5 m、それ以上で14.6 m。喫水欠測時は全長×0.047と幅×0.48の小さい方を0.65～21 mの範囲に制限して交通判定に使用 |

### 操縦性能の根拠と計算

| 項目 | 参考・仮定・計算方法 |
|---|---|
| 護衛艦の停止 | [米海軍協会誌 Proceedings 2002年6月号](https://www.usni.org/magazines/proceedings/2002/june/handling-arleigh-burkes-part-three) に米駆逐艦（後期型）の全速から全力後進による対地停止を540 yd（約494 m）、61秒、3.2船長と記載。業界誌の記録で、日本の護衛艦の公式性能表ではない。比だけを借りて3.2 × 150 = 480 mをモデルの減速度基準に採用 |
| 護衛艦の旋回 | [同誌1994年10月号](https://www.usni.org/magazines/proceedings/1994/october/handling-arleigh-burkes) は別艦級の参考記事。既存モデルの旋回径比3.88、速力指数0.263、舵角指数0.65は本作の仮設定。記事から各係数を一意に算出する根拠は未確認。30°相当の基準径は 150 × 3.88 × (速力/15)^0.263 m。速力は6～30 ktに制限し、15 ktで582 m。実舵角5°未満は比例応答。回頭時定数は 0.45 × 150 ÷ 対水速力（m/s、下限6 kt）で12 ktなら約10.93秒 |
| 米巡洋艦・空母の旋回と停止 | 実艦資料による係数の裏付けは未確認。順に旋回径比3.9・4.1、停止距離比4.1・5.5、回頭時定数14・22秒、推力時定数8・38秒、機関切替遅れ5・28秒。いずれもゲーム用の仮設定。旋回基準径は全長×旋回径比。速力の中間指示は数値プリセット |
| 3モデル共通 | 最大舵角は30°、対水20 kt以上は20°上限。舵角制限、転舵速度、舵・推力応答、艦橋視点、外観細部は仮設定。停止距離比は最高速力の二乗を「2 × 基準長 × 停止距離比」で割って減速度の基準値を決める係数。実際の停止は推力遅れ・逆転遅れ・水抵抗を加味するため、単純な距離比とは異なる |

[運動計算](src/dynamics.js) の単独試験。風・波・潮流なし、0.1秒刻み、舵中央の30 kt直進から最大後進で初めて速力が0以下になるまでを計測した。別試験で12 kt直進から機関指示を保ち右30°を指示し、船首が180°変わった時点の横変位を測った。以下はすべてゲーム内の計算結果である。

| ゲーム内モデル | 停止までの前進距離 | 停止時間 | 180°回頭時の横変位 |
|---|---:|---:|---:|
| 護衛艦 151m級 | 478.7 m | 56.3秒 | 520.7 m |
| 巡洋艦 172.8216m級 | 487.6 m | 56.7秒 | 673.2 m |
| 航空母艦 332.85m級 | 1,592.8 m | 174.4秒 | 1,358.9 m |

[船別の設定](data/ships.json)・[交通船の寸法](src/simulation.js)・[喫水欠測時の推定](src/traffic-water.js) と対応する。

## 交通船・支援船の補足

| 区分 | 根拠 | ゲームの設定・推定 |
|---|---|---|
| 高速ジェット船 | [東海汽船](https://www.tokaikisen.co.jp/ourship/jetship/)の最大43 kt、幅8.53 m、翼下げ時約27 m | 27.4 × 8.5 mの近似形状。運航時刻とコースは創作 |
| 港内タグ | [神田丸の公開諸元](https://www.naikaitug.co.jp/tugboat/kanda-maru/)の4,400 PS・曳引力58 tfを規模の参考に使用 | 36 × 10 m、押し57 tf・引き53 tfは仮設定。実測換算式はありません |
| 東京湾フェリー | [船社の船体紹介](https://www.tokyowanferry.com/guide/hull/)の全長79.0・79.1 m、航海13 kt | 交通船の幅18 mは図示用。自船79 m級の値は上記商船表 |
| 江田島の定期船 | [市の航路案内](https://www.city.etajima.hiroshima.jp/cms/s/articles/show/937)、[採用時刻表](src/etajima.js) | 切串～宇品49 × 11 m、小用～呉52 × 12 m、天応～切串45 × 11 m。寸法・配船・線形は仮設定。移動速力は線長を各便の所要時間で割った値 |
| AIS船・架空船 | [分類と欠測処理](src/vessel-kind.js)、[喫水式](src/traffic-water.js) | 観賞用の欠測時基準は漁船20 × 5、タグ30 × 11、タンカー150 × 25、貨物船130 × 22、コンテナ船200 × 32、旅客船80 × 16、不明32 × 8 m。小型艇10 × 3.1、種別35は55 × 10 m。基準寸法は仮定。長さのみ既知なら基準の幅長比を掛けます。交通判定では喫水欠測時に全長 × 船種係数と幅 × 0.48の小さい方を0.65～21 mに収めます。係数はタンカー0.055、旅客0.032、作業船・漁船・小型艇0.085、その他0.047 |

## 画面内で案内する参照先

[出典台帳](data/ship-sources.json)からのリンク一覧です。資料ごとの確認範囲や値の違いは上記に記載しました。

| 船舶 | リンク |
|---|---|
| コンテナ船 200 m級 | [JMU · INTERASIA TENACITY](https://www.jmuc.co.jp/archives/type/container/)、[運輸安全委員会 · SITC BANGKOK（PDF p.20）](https://jtsb.mlit.go.jp/ship/rep-acci/2022/MA2022-6-1_2019tk0024.pdf#page=20)、[運輸安全委員会 · MA2019-6-2（PDF p.16）](https://jtsb.mlit.go.jp/ship/rep-acci/2019/MA2019-6-2_2018tk0004.pdf#page=16)、[運輸安全委員会 · MA2019-6-2（PDF p.17）](https://jtsb.mlit.go.jp/ship/rep-acci/2019/MA2019-6-2_2018tk0004.pdf#page=17)、[東京海洋大学 · 機関指示と速力](https://www2.kaiyodai.ac.jp/~takagi/ime/0008_engine_orders.pdf) |
| コンテナ船364m級 | [造船所 · 14,000 TEU級の公表諸元](https://www.jmuc.co.jp/archives/location/kure/)、[英国MAIB 17/2018 · 付属書A・B](https://assets.publishing.service.gov.uk/media/5bc74aaaed915d0af9f3c8a2/2018_-_17_-_CMA_CGM_Centaurus_Annexes.pdf)、[東京海洋大学 · 機関指示と速力](https://www2.kaiyodai.ac.jp/~takagi/ime/0008_engine_orders.pdf) |
| カーフェリー 79 m級 | [横須賀市 · 東京湾フェリー](https://www.city.yokosuka.kanagawa.jp/5810/logistics/ferry.html)、[東京湾フェリー · 船舶紹介](https://www.tokyowanferry.com/guide/hull/)、[運輸安全委員会 · しらはま丸（PDF）](https://jtsb.mlit.go.jp/ship/rep-acci/2024/keibi2024-10-10_2024yh0033.pdf) |
| タンカー 180 m級 | [JMU · NORD JEWEL](https://www.jmuc.co.jp/news/2018/09/mrnord-jewel.php)、[Shipyard TROGIR · NS STREAM（PDF p.15）](https://hb.hr/wp-content/uploads/2014/12/tankers.pdf#page=15)、[日本船舶輸出組合 · 尾道造船 AYAME（PDF p.2）](https://www.jsea.or.jp/wp_2022/wp-content/themes/nihon_senpaku/img/publications/sameij_2024/by-builder/Onomichi%20Dockyard.pdf#page=2) |
| 大型原油タンカー 330 m級 | [JMU · GEM NO.1](https://www.jmuc.co.jp/news/2016/06/vlccgem-no1.php)、[JMU · OLYMPUS](https://www.jmuc.co.jp/news/2023/01/olympus.php)、[JMU技報 · マラッカ型VLCC（PDF）](https://www.jmuc.co.jp/rd/technical-review/assets/VOL18_c1_methanol-dualfuel-type-malacca-max-vlcc.pdf) |
| プレジャーボート | [ユニカス工業 · MHS-32VX](https://www.unikas.co.jp/product/product_hss/mhs32_36vx.html) |
| 1912年 大型客船 | [英国王立博物館グリニッジ · 船体諸元](https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet)、[英国調査報告 · 船体と機関](https://titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php)、[研究団体の諸元表](https://titanicinternationalsociety.org/wp-content/uploads/2020/02/titanic-fact-sheet.pdf)、[ウスターシャー博物館 · 試運転資料](https://www.museumsworcestershire.org.uk/wp-content/uploads/2021/05/8.-Sea-Trials.pdf) |
| 護衛艦 151m級 | [海上自衛隊 · 護衛艦 151m級](https://www.mod.go.jp/msdf/equipment/ships/dd/takanami/)、[米海軍協会誌 · 駆逐艦に関する記事（1994年10月）](https://www.usni.org/magazines/proceedings/1994/october/handling-arleigh-burkes)、[米海軍協会誌 · 駆逐艦に関する記事・第3部（2002年6月）](https://www.usni.org/magazines/proceedings/2002/june/handling-arleigh-burkes-part-three) |
| 巡洋艦 172.8216m級 | [米海軍太平洋水上部隊 · Cruiser](https://www.surfpac.navy.mil/Warships/By-Class/Cruiser/)、[米海軍 NAVSEA · 巡洋艦資料（PDF p.1）](https://www.navsea.navy.mil/Portals/103/Documents/TeamShips/SEA21/InactiveShips/Historic/2011/CG47_TICONDEROGA%20DOE_FINAL%2005%2013%2015.pdf#page=1) |
| 航空母艦 332.85m級 | [米海軍太平洋艦隊航空部隊 · 航空母艦諸元](https://www.airpac.navy.mil/Organization/Distinguished-Visitor-Info/Important-Links-and-Info/)、[米海軍 · 航空母艦の沿革](https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/2248168/nimitz-50-years-of-teamwork-and-tradition/) |
| 戦艦 131.7m級 | [米海軍協会誌 · 1902年3月号 pp.119–120](https://archive.org/details/sim_united-states-naval-institute-proceedings_1902-03_28_1/page/119/mode/1up)、[米海軍情報局 · General Information Series XXI（PDF p.72）](https://upload.wikimedia.org/wikipedia/commons/4/4a/General_Information_Series_%28United_States._Office_of_Naval_Intelligence%29_No._XXI%2C_1902_%28IA_generalinformati3542unit%29.pdf#page=72)、[記念艦保存団体 · 主要目](https://kinenkan-mikasa.or.jp/kids/mikasa/sobi.html)、[艦型資料 · 戦艦 131.7m級（1902）](https://www.kasado.net/Battleships/Japan/Mikasa_1902.html) |
| 外輪船 78.3m級 | [Silverstone · The Sailing Navy 1775–1854（p.72）](https://lcps-stamps.org/wp-content/uploads/2019/05/TheSailingNavy1775-1854Silverstone-2006.pdf#page=93)、[米海軍艦歴辞典 · 外輪船 78.3m級](https://www.history.navy.mil/research/histories/ship-histories/danfs/s/susquehanna-i.html)、[横須賀市掲載 · 東京湾フェリー資料（PDF）](https://www.city.yokosuka.kanagawa.jp/2150/nagekomi/documents/release_1.pdf) |
| 駆逐艦 129.5m級 | [タミヤ · 駆逐艦 129.5m級 解説（PDF p.1）](https://cdn.simba-dickie-group.de/downloads/300031460/300031460_Shimakaze.pdf#page=1)、[Combined Fleet · 駆逐艦 129.5m級](https://combinedfleet.com/shimak_c.htm)、[海軍省『艦内號令詞』昭和6年、89〜95頁](https://navgunschl2.sakura.ne.jp/tenji/goureishi/goureishi_s06.pdf#page=53) |
| 駆逐艦 118.5m級 A | [駆逐艦 118.5m級 A · 新造時要目表（個人サイト）](https://www7a.biglobe.ne.jp/~kure_chin/photo/nagasako/park_nagasako00a/park_nagasako058/zspec_yukikaze.html)、[海軍省『艦内號令詞』昭和6年、89〜95頁](https://navgunschl2.sakura.ne.jp/tenji/goureishi/goureishi_s06.pdf#page=53)、[タミヤ · 日本駆逐艦の解説](https://www.tamiya.com/japan/products/78020/index.html)、[海上自衛隊 第1術科学校 公開模型資料2頁](https://www.mod.go.jp/msdf/onemss/pepakurafuto/yukikaze-zumen.pdf#page=2) |
| 駆逐艦 118.5m級 B | [『船の科学』第17巻第8号（PDF p.112）](https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol17-08.pdf#page=112)、[海軍省『艦内號令詞』昭和6年、89〜95頁](https://navgunschl2.sakura.ne.jp/tenji/goureishi/goureishi_s06.pdf#page=53) |
| 高速ジェット船 · 交通船 | [東海汽船 · ジェット船](https://www.tokaikisen.co.jp/ourship/jetship/) |
| 巡視船・巡視艇 · 交通船 | [第三管区海上保安本部 · 装備紹介](https://www.kaiho.mlit.go.jp/03kanku/equip/)、[VesselFinder · IMO 8933370](https://www.vesselfinder.com/vessels/details/8933370)、[VesselFinder · IMO 9638068](https://www.vesselfinder.com/vessels/details/9638068) |
| 港内支援タグ | [内海曳船 · 神田丸](https://www.naikaitug.co.jp/tugboat/kanda-maru/) |

## 追加の護衛艦

海上自衛隊の公表諸元を参照。133m級の喫水のみ別の公表資料で補った。外形の細部、船橋位置、舵効きと機関の応答は推定。操作は操船のみ。

| 表示名 | 全長・幅・深さ・喫水（m） | 基準排水量（t） | 機関 | 出力（PS） | 速力（kt） |
| --- | --- | --- | --- | --- | --- |
| 護衛艦 248m級 | 248・38・23.5・7.1 | 19,950 | ガスタービン4基2軸 | 112,000 | 30 |
| 護衛艦 161m級 | 161・21・12.0・6.2 | 7,250 | ガスタービン4基2軸 | 100,000 | 30 |
| 護衛艦 133m級 | 133・16.3・9・4.7 | 3,900 | CODAG 2軸 | 70,000 | 約30 |

護衛艦 151m級の計算基準長150mに対する全長比を k とした。15kt・舵角30°の定常旋回径は 3.88 × 150k m、回頭時定数は 0.45 × 150k / max(6kt, 対水速力の絶対値)（速力はm/s換算）。制動加速度の基準は上限速力の二乗を 2 × 3.2 × 150k m で割る。実際の停止距離は初速と後進指示にも依存する。反転待ちは 2k 秒、推力時定数は 3k 秒。133m級のみ、CODAGの切替を仮定して推力時定数をさらに1.10倍した。実測値ではない。軸間は幅比、舵面積・腕長・定格トルクはそれぞれ k²・k・k³ で換算した。その他の舵と機関指示は類推元と共通。
