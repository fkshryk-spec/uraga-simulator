# 海外の港・自由航行

> **対象**　海外の民間航路・港 ／ 海外の港・自由航行
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

浦賀水道が本編です。おまけの「海外の港・自由航行」で港または海峡を選びます。ミッションや終点の強制終了はありません。海図の斜線はエリア外です。海域端、陸地、船同士の衝突判定は有効です。**α版のゲーム用データです。実航海には使えません。**

## 200 m級コンテナ船の通航試験

| 選択海域 | 参考航路 | 往路 / 逆方向（km） | 判定 |
| --- | --- | ---: | --- |
| ニューヨーク港 | アンブローズ水路、ヴェラザーノ・ナローズ橋、自由の女神沖、アッパー湾 | 36.16 / 36.28 | 両方向で通過 |
| ニューヨーク港 | アンブローズ水路からキル・ヴァン・カルを経てニューアーク湾へ | 45.12 / 45.24 | 両方向で通過 |
| ロッテルダム港 | ユーロフール、マースフール、マースフラクテ沖、新水路、防潮堰、市街地手前 | 87.89 / 87.92 | 両方向で通過 |
| シンガポール海峡 | 主要分離通航帯、フィリップ水道、バタム島沖 | 東航144.50 / 西航134.77 | 両方向で通過 |
| ジブチ港 | タジュラ湾からドゥラレ・コンテナターミナル沖 | 20.86 / 20.73 | 両方向で通過 |
| ジブチ港 | タジュラ湾からドゥラレ多目的港沖 | 17.48 / 17.30 | 両方向で通過 |
| ジブチ港 | タジュラ湾から旧港沖 | 14.83 / 14.70 | 両方向で通過 |

ジブチ港はばら積み船190 m級でも同じ3経路を往復しました。2船種とも全区間を通過しました。着岸を含みません。

[試験コード](audit-harbour-runs.mjs)で、各始点から架空交通を含む状態で6 ktで出航し、2秒ごとに舵を指示。0.1秒刻みの運動計算で経路の反対端から160 m以内に入るまでを検証しました。ゲーム内の海域端や事故での終了は不合格です。実AISの取得確認と通航試験は別に実施しました。シンガポールの従来の港内コースとマラッカ海峡からの長距離コースも選べます。

ニューヨーク、ロッテルダム、ジブチは商船のみ、シンガポール海峡は民間船のみ選択できます。3港では[船の寸法と入港の目安](PORTS.md#入港の可否と水先人)を港ごとに照合します。出航時のAIS船位は初期配置だけに使います。自動航行船は進行方向と仕向地を参考に航路に合流し、航路に安全に接続できない場合はその場で待機します。通信失敗時には「AIS取得失敗・架空交通」と表示します。

### 地形と航路の出典・推定

地形は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の海岸線・水域を簡略化し、[Mapzen Terrain Tiles / Skadi](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) の陸上標高を使用しました。加工したOSM地理データは[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)で提供します。標高の抽出間隔はニューヨーク8秒、ロッテルダム10秒、シンガポール海峡35秒、ジブチ6秒です。建物は収録した一部を簡略化しています。灯火の抜粋は下記のとおりです。

- [ニューヨーク港](data/newyork.json) は[米国陸軍工兵隊の水路区画](https://services7.arcgis.com/n1YM8pTrFmm7L4hs/arcgis/rest/services/National_Channel_Framework/FeatureServer/1)を基に、中心から左右に約39 mずらして進行方向別の参考線を引きました。自由の女神は[米国国立公園局の寸法](https://home.nps.gov/stli/learn/historyculture/statue-statistics.htm)を参考にした簡略模型です。
- [ロッテルダム港](data/rotterdam.json) は[オランダ公共事業・水管理局の北海水路資料](https://www.rijkswaterstaat.nl/water/vaarwegenoverzicht/noordzee)と[OSMの航路](https://www.openstreetmap.org/way/799771238)、河川中心線を参考にしました。外海で片側290 m、川で片側114 mを目安に自動航行範囲を設定し、左右約43 mの推定参考線を設けました。防潮堰は開放状態のみです。
- [シンガポール海峡](data/singapore.json) は[MPAの通航方式](https://file.go.gov.sg/spi2025aug1.pdf#page=7)に沿った既存の海峡データから、東航・西航の参考線を取り出し、曲がり角を滑らかにしました。海図上の紫色は深喫水船用の推定中心線です。黄緑は[バタム島ノンサプラからシンガポールへの航路](https://batamport.bpbatam.go.id/nongsapura/)を参考にした横断交通で、経路と時刻は推定です。自動航行範囲の片幅は東航210 m、西航170 m、横断145 mとしました。
- [ジブチ港](data/djibouti.json) は[米国NGAの水路誌 Pub.172、10.13–16](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub172bk.pdf&type=view#page=199)を参考に、北側の入港水路から[コンテナターミナル](https://www.dpfza.gov.dj/index.php/node/114)、[多目的港](https://www.dpfza.gov.dj/index.php/facilities/DMP)、旧港への3経路を作りました。東西関係は[コンテナ港付近の水路通報](https://hydrography.paknavy.gov.pk/wp-content/plugins/weekly-notices-to-mariners/custom_uploaded_warnings_for_mariners/20221224NTM%20%2851%20of%202022%29.pdf#page=3)と[多目的港付近の水路通報](https://msi.admiralty.co.uk/NoticesToMariners/DownloadFile?batchId=7ed8f2ca-5ad5-442d-89cb-af53600447e9&fileName=16wknm24.pdf&frequency=Weekly&mimeType=application%2Fpdf#page=87)を参照しました。中心線から左右約57 mの参考線、片側約206 mの自動航行範囲はゲーム上の推定です。岸壁沖までを対象とし、港湾設備は景観用です。軍事施設の細部は作成していません。
- ジブチの他船はAIS船種コード70〜89の貨物船とタンカーを対象にし、軍用・公用と分かる船、分類不明や船種の矛盾がある報告を除外します。元の船種情報の正確性は保証できません。出航時に有効な商船情報がない場合は、コンテナ船・ばら積み船・タンカー・自動車船が1隻ずつ対向する架空交通で始めます。ジブチ港の実接続では対象の報告が0件でした。受信成功時の表示はテストデータで確認しました。
- **自動航行船の水深判定**　4海域の海底全域に測深データはありません。自動航行に使える範囲を上記の水路区画や推定経路内に限定し、ニューヨークは15 m、他3海域は14 mを仮定して船の喫水と照合します。陸地や想定水路外への近道を抑えるゲーム上の処理で、自船選択時の喫水上限には使いません。実際の浅瀬すべてを判定できるものではありません。

## ニューヨーク港の灯火と橋

- [米国沿岸警備隊『Light List』第1巻 2025年版](https://navcen.uscg.gov/sites/default/files/pdf/lightLists/LightList_V1_2025.pdf#page=234) から、アンブローズ水路、アッパー湾、キル・ヴァン・カル、[ニューアーク湾方面](https://navcen.uscg.gov/sites/default/files/pdf/lightLists/LightList_V1_2025.pdf#page=249) の単閃光の標識50基を抽出。灯浮標47基と固定灯3基の緯度・経度を十進度に換算し、灯色と周期を採用した。各データの `llno` は灯台表番号。コニー島灯台は赤色5秒周期、ロビンズ礁灯台は緑色6秒周期。複合灯質、指向灯、音響、季節の変更、臨時移設や全ての標識は扱わない。点灯時間と位相、形状、灯高は演出用の推定。ニューアーク湾水路15号灯の高さのみ公表の20フィートを約6.1 mに換算した。
- ヴェラザーノ・ナローズ橋は [MTAの主要径間](https://www.mta.info/document/105531#page=2) 4,260フィートを1,298.4 mに換算。[NOAA Coast Pilot 2 第11章 第241項](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp2/CPB2_WEB.pdf#page=366) の水路中央2,000フィート幅に対する桁下215フィートを約65.5 mとした。ベイヨン橋は [ニューヨーク・ニュージャージー港湾公社](https://www.panynj.gov/bridges-tunnels/en/bayonne-bridge/facts-info.html) のアーチ径間1,675フィートと中央桁下215フィートを、それぞれ510.5 m、65.5 mに換算した。
- 橋の中心と向きは © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）の主塔・橋脚の外接矩形中心から推定した。ヴェラザーノは [西主塔](https://www.openstreetmap.org/way/1016642058) と [東主塔](https://www.openstreetmap.org/way/1016642060)、ベイヨンは [南橋脚](https://www.openstreetmap.org/way/1016686886) と [北橋脚](https://www.openstreetmap.org/way/1013440560) を使用。橋の外観は簡略模型。潮汐による桁下変化は表現していない。いずれもゲーム用の参考データで、実航海には使えない。

## ロッテルダム港の灯火とマースラント防潮堰

### 固定標識 24 基

オランダ海軍水路部 [HP2A 2025 年版、印刷頁 23–27](https://english.defensie.nl/site/binaries/site-content/collections/documents/2022/07/27/download-hp2a/HP2A_lichtenlijst_2025_01.pdf#page=48) と [新水路の記載](https://english.defensie.nl/site/binaries/site-content/collections/documents/2022/07/27/download-hp2a/HP2A_lichtenlijst_2025_01.pdf#page=51) を参照した。各 llno は国内灯台番号。位置は掲載の度・分を十進度に換算した。元資料は 0.1 分単位で、丸めによって約 100 m のずれが生じ得る。height は灯火の高さ（m）。灯柱や防波堤上の塔の形は簡略表現。

- 0988/0990 は深喫水船用 112° 導灯で白色等明暗、4 秒周期。0992/0994 は北堤の赤と南堤の緑の不動灯。
- 0996/0998 は 107° 赤色等明暗、6 秒周期。1000/1002 は 116° 緑色明暗、6 秒のうち 4 秒点灯。1008/1010 は 192.5° 緑色等明暗、3 秒周期。
- 新水路の防潮堰付近では 1028.1、1028.2、1028.4 の長閃光を採用。沿岸の固定灯は第 1 石油港の 1088/1090 まで抜粋した。

### 浮標 30 基

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。各 osmId は抽出元のノード ID。安全水域標識と側面標識から位置、名称、灯色、灯質、周期が読めるものを採用した。浮標の灯高 3 m は表示用の推定。等明暗は周期の半分を点灯。長閃光の点灯時間は、付近の HP2A 1028 番台を参考に周期 5 秒で 2 秒、8 秒で 3 秒と推定した。ユーロフール沖の群閃光やモールス符号の標識は対象外。

[MAAS CENTER](https://www.openstreetmap.org/node/1283818517)、[MG](https://www.openstreetmap.org/node/1283818511)、[MAAS 1](https://www.openstreetmap.org/node/1333845278)、[YK 5](https://www.openstreetmap.org/node/1333825491)、[MAAS 3](https://www.openstreetmap.org/node/1333827351)、[YK 1](https://www.openstreetmap.org/node/1333827051)、[MAAS 2](https://www.openstreetmap.org/node/1333836590)、[MAAS 5](https://www.openstreetmap.org/node/1333852047)、[MAAS 4](https://www.openstreetmap.org/node/1333826465)、[CA 2-NW 1](https://www.openstreetmap.org/node/1333848634)、[B 1](https://www.openstreetmap.org/node/1333824221)、[NW 3](https://www.openstreetmap.org/node/1333829592)、[NW 2](https://www.openstreetmap.org/node/1333848010)、[B 5](https://www.openstreetmap.org/node/1333832734)、[NW 4](https://www.openstreetmap.org/node/1333843998)、[NW 9](https://www.openstreetmap.org/node/1333835013)、[NW 6](https://www.openstreetmap.org/node/1333826035)、[NW 15](https://www.openstreetmap.org/node/1333825484)、[NW 19](https://www.openstreetmap.org/node/1333835341)、[NW 21](https://www.openstreetmap.org/node/3586810850)、[NW 23](https://www.openstreetmap.org/node/1333850660)、[NW 12](https://www.openstreetmap.org/node/1333850771)、[NW 18](https://www.openstreetmap.org/node/2625331823)、[NW 51](https://www.openstreetmap.org/node/1333842212)、[NW 52](https://www.openstreetmap.org/node/1333827044)、[NW 54](https://www.openstreetmap.org/node/3322982409)、[NM A](https://www.openstreetmap.org/node/1333825437)、[EEMHAVEN](https://www.openstreetmap.org/node/1333841665)、[NM 5](https://www.openstreetmap.org/node/4048742066)、[NM 5B](https://www.openstreetmap.org/node/7446955393)

### マースラント防潮堰

[オランダ公共事業・水管理局](https://www.rijkswaterstaat.nl/water/waterbeheer/bescherming-tegen-het-water/waterkeringen/deltawerken/maeslantkering) 公表の扉幅は各 210 m、高さ 22 m。[OSM 防潮堰全体](https://www.openstreetmap.org/relation/279919) の [南岸側](https://www.openstreetmap.org/way/1029655918) と [北岸側](https://www.openstreetmap.org/way/1029655936) から開放状態の支点と円弧形状を近似した。支点の中点は東経 4.1647809°、北緯 51.9540047°。支点間の方位 39.93°、支点間距離 397.5 m は図形から求めた推定値で、通航可能幅は表さない。橋としての桁や通航高さ制限は設けない。

### 再現範囲

period は周期、lit は点灯時間で単位は秒。不動灯は両方を 1 とした。導灯の前後は同期させ、他の灯火の初期位相は簡略化した。指向性、分弧、光達距離、気象条件による切替の再現は含まない。ゲーム用の抜粋で実航海には使用不可。

## シンガポール海峡の灯火と深喫水船用航路

### 東航帯の深喫水船用航路

シンガポール海事港湾庁（MPA）[Singapore Port Information、2025 年 5 月 1 日版、附属書 5・6](https://file.go.gov.sg/spi2025may1.pdf#page=13) の WGS 84 境界座標を使用。deepWater は海図表示用に推定した中心線 2 本で、経度・緯度の順。

- フィリップ水道側は附属書 5 (f) の境界点 i–x、ii–ix、iii–viii、iv–vii、v–vi の各中点を順に結んだ。
- セントジョンズ島沖は附属書 6 (d) の境界点 xi–xiv と xii–xiii の中点を結んだ。
- 間のセバロク島・ブラカンパダン島沖の予防水域で線を分けた。使用した 2 区間の中心線は元の水域の外に出ず、ゲーム地形での 155 点の標本検査でも陸上の点は 0 だった。

公表されているのは区画の境界。表示用の推定線は指定針路・測深値・航行可否を示さない。

### 航路標識

- [MPA、同書の灯標・浮標一覧](https://file.go.gov.sg/spi2025may1.pdf#page=65) と [灯台一覧](https://file.go.gov.sg/spi2025may1.pdf#page=79) から 16 基を抜粋。source の MPA に続く番号は冊子の印刷ページ。64、65、67、68、75、78 頁を使用。灯台はスルタンショールが白 2 閃 15 秒、ラッフルズが白 3 閃 20 秒、ベドックが白単閃 5 秒、ホースバーグが白単閃 10 秒。
- [米国 NGA、List of Lights, Pub. 112](https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view#page=393) からインドネシア側の 6 基を抜粋。source の NGA に続く 21400、21408、21480、21487、21492、22581 は灯標番号。ホースバーグ灯台の点灯時間は同書 21188 を参照。NGA の 0.1 分単位の座標は丸めだけでも約 100 m の差が生じ得る。
- 灯色、周期と閃光回数を資料から採用。period は周期、lit は 1 回の点灯時間、gap は同一群の点灯開始間隔で、単位は秒。NGA 21408、21480、21487、21492、22581、21188 の点灯時間と 21480 の群内間隔は同誌記載値。その他の点灯時間、群内間隔、全灯の初期位相は演出用の推定。
- 高さは灯高を利用。浮標 6 基は一律 3 m と推定。小タコン島灯台の赤色分弧は灯標を見る方位 065°–136°。塔・浮標の形や光達距離、分弧・遮蔽は簡略化を含む。灯標の現況や消灯・移設を保証しない。実航海には使用不可。

## ジブチ商港とタジュラ湾の景観資料

操船ゲーム用の一部再現。標識の位置・灯質、岸壁と設備は複数年の資料による。現況を保証せず実航海には使用不可。

### 灯火

- [米国 NGA、List of Lights, Pub. 112、ジブチの項](https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view#page=593) の 30968、30972、30986、30986.1、31008、31012 から 6 基。ムシャ島・マスカリ島の位置は同書を採用。両島の閃光の時系列は港湾資料とも一致する。ドゥラレ石油桟橋の東西の赤色急閃光は灯質 VQ から毎分 120 閃、灯高 5 m と推定。桟橋とその両側の灯火は異なる資料に由来し、標識の座標は 0.1 分単位で約 100 m の丸め誤差があり得る。
- [Port de Djibouti S.A.、港湾案内、印刷頁 12–13](https://www.portdedjibouti.com/wp-content/uploads/2015/07/Finale.pdf#page=7) から 11 基。PA に続く数値は同誌の標識番号。p13 は地名・標識名で識別する一覧。港への浮標 0–4、西水路の 5・9、メテオール礁北、エル・ハディ礁西、サリーヌ礁の緑色導灯 2 基を採用。資料上の位置や周期が曖昧な西水路 6 とサリーヌ礁東端などは省略。
- period は周期、lit は一閃の長さ、gap は一群の中での点灯開始間隔、単位は秒。不動灯は period と lit を 1 とする。初期位相は便宜上すべて 0。エル・ハディ礁西の閃光時間、閃間と西水路 5 の閃光時間、閃間は推定。灯高はメートルで、数値を確認できない浮標は 3 m、サリーヌ礁の前後灯は 6 m と 12 m を仮定。標識の形状・照射方向・光達距離は簡略化。合計 17 基で、浮標 9 基の中心がゲーム陸地と重ならないことを確認。

### 商港の設備

座標は経度・緯度の順。heading は真北から時計回りに測った方位角。クレーンは海に向く方向、サイロとタンクは配列方向、桟橋は先端の東向きの概略方位を表す。高さ・径はメートル。すべての配置モデルに estimated を付けた。陸側設備の中心 59 点は同時点の shore.wkb の陸地内。桟橋は水面上に描く。

[米国 NGA、Pub. 172、Sector 10、Doraleh](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub172bk.pdf&type=view#page=198) で、石油桟橋の東側にコンテナターミナル（岸壁長 1,050 m）、西側に多目的港（同 1,200 m）があることを確認。地図から得た直線部は東側約 1,053 m、西側約 1,207 m で、この位置関係と整合する。

- **ドゥラレ・コンテナターミナル（SGTD）**　[港湾自由区庁の公表台数 12 基](https://www.dpfza.gov.dj/president-madagascar-visits-djiboutis-port-infrastructure) と [クレーン密度 87.5 m](https://dpfza.gov.dj/index.php/president-ismail-omar-guelleh-inaugurates-4-high-capacity-gantry-cranes-and-yard-extension-sgtd) を参考に、[岸線](https://www.openstreetmap.org/way/659401455) の直線部の中央に 87.5 m 間隔で仮配置。岸線から陸側 21 m、海側方位は約 36°。クレーンは可動のため、各機の静止位置は推定。
- **ドゥラレ多目的港（DMP）**　[港湾管理者の公表諸元](https://www.portdedjibouti.com/doraleh-multi-purpose-port/) から一般貨物用 12 基とコンテナ用 4 基を採用。[岸線](https://www.openstreetmap.org/way/235934450) の直線部から陸側 22 m、海側方位は約 353°。モデルでは約 1,207 m の直線部分に等間隔で配置。担当貨種別の並びは推定。穀物・肥料の各貯蔵施設を代表的な筒形の建物 1 組ずつで表現。位置、寸法、基数は概略。 [港湾自由区庁の説明](https://www.dpfza.gov.dj/clarification-regarding-world-bank-report-transport-connectivity-food-security-africa) では穀物サイロは多目的港と旧港を合わせた集計。
- **ドゥラレ石油ターミナル（HDTL）**　[港湾案内、石油ターミナルの項](https://www.portdedjibouti.com/wp-content/uploads/2015/07/Finale.pdf#page=11) と [港湾自由区庁の案内](https://dpfza.gov.dj/ethiopian-prime-minister-visit-djibouti-ports-and-free-zones-authority-infrastructures/) にある液体貨物用の商用桟橋とタンクを対象とした。[桟橋](https://www.openstreetmap.org/way/95340909) は外形に合わせて軸線を概略化。タンクの中心と径は地図の外接矩形から計算し、径に応じて高さ 11 m または 16 m とした。採用した 29 基は地図上の抜粋。設備総数や各タンクの貯蔵内容は推定していない。

地図データは © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。商用設備の地物は Overpass 経由で取得。タンクごとの osmWay は OpenStreetMap の way 識別子。

## ジブチ港のばら積み船190m級

ジブチ港の自由航行でのみ選択できる商船。実船の船名、船籍港、会社ロゴは表示しない。外観はプログラムで生成し、写真や図面を素材として使っていない。

### 参照資料

[日本船舶輸出組合『Latest Ships Built in Japan』2024年版、第51項、主要目表と一般配置図](https://www.jsea.or.jp/wp_2022/wp-content/themes/nihon_senpaku/img/publications/sameij_2024/by-builder/Oshima%20Shipbuilding.pdf#page=26)

| 項目 | 採用値 | 根拠 |
| --- | --- | --- |
| 全長・型幅 | 189.99 m × 32.26 m | 公表値 |
| 型深さ・型喫水 | 18.54 m・13.048 m | 公表値 |
| 載貨重量 | 58,351 t | 公表値。排水量には使わない |
| 航海速力 | 14.3 kt | 公表値。ゲーム上は前進の上限とした |
| 船倉 | 5区画 | 一般配置図。ハッチは閉じた状態 |
| 水面上高・船橋眼高 | 約35 m・約23.6 m | 造形上の推定値 |
| 上甲板高さ | 約5.49 m | 型深さから型喫水を差し引いた近似。船首側は高く造形 |
| 荷役装置 | 船倉の間にクレーン4基 | 収納姿勢、位置、寸法は推定 |

### 操船の推定

共通の商船用運動モデルを使用。幅と全長が近い既存のタンカー180m級の推定係数を流用し、全長と上限速力を差し替えた。前進の中間段は5、7、10、12 kt、後進は2、3.5、5、7 kt。舵角上限35度、舵速2.6度/秒、推力応答時定数85秒、逆転遅延65秒、旋回応答時定数16秒。基準旋回半径は189.99 × 3.5 ÷ 2で約332.5 m。減速の基準加速度には上限速力の二乗を全長の18倍で割った値を用いる。実船の試験成績を示すものではない。

### 確認範囲

Node.jsの模擬出航と選択制限、船橋の前方水平線と後方の視線、近距離・遠距離のモデル生成を確認。ばら積み船の近距離モデルは3,864三角形、遠距離は304三角形。両モデルとも全長189.99 m、幅32.26 m。実航海には使用不可。
