# 北西航路とアラスカ沿岸の補給・旅客航路

> **対象**　遠洋・極域 ／ 北西航路とアラスカ沿岸の補給・旅客航路
>
> **状態**　調査中　航程・環境再現の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　航程・環境再現。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

資料確認日　2026年12月30日（日本時間）。対象は [航路定義](src/north-routes.js) の北西航路10件とアラスカ8件。[船種の制限や氷況判定](src/north-voyage.js) はシミュレーター用の設定。

**実航海には使用できません。** 画面の経由点は地理と輸送の特徴を見せるために選んだ概略位置です。実船の航跡、指定航路、運航予定、航行許可を示しません。港名には沖待ちや小型船への積み替えを想定した地点も含み、選べる船が実際に接岸・荷役できるとは限りません。

## 北西航路と地域補給

カナダ政府はヴィクトリア島南の浅い経路とパリー海峡を通る深い経路を区別し、海氷が狭水道で通航を妨げる可能性を示している。[カナダの気候変動報告書第6章 Box 6.3](https://www.canada.ca/en/environment-climate-change/services/science-technology/changing-climate-report-2026/cccr-chapter-6-en.html) と [カナダ天然資源省の経路例](https://natural-resources.canada.ca/sites/nrcan/files/earthsciences/pdf/assess/2007/pdf/full-complet_e.pdf#page=87) を参照。実装では沿岸集落への補給、調査、旅客、資源輸送を想定している。大陸間のコンテナ定期便の就航は確認していない。

| 航路ID | 画面でたどる区間 | 根拠と再現の限界 |
| --- | --- | --- |
| `nw` | ポンド・インレット、ランカスター海峡、バロー海峡、プリンス・リージェント海峡、ベロー海峡、フランクリン海峡、ラーセン海峡、ジェームズ・ロス海峡、レイ海峡、グジョア・ヘイブン沖、ケンブリッジ・ベイ、コロネーション湾、アムンゼン湾、トゥクトヤクトゥク沖、ボーフォート海、チュクチ海、ベーリング海峡、ノーム | 南回りの作例。政府資料にはヴィクトリア海峡経由の例もある。ゲームの細部は [カナダ水路部の北極海水路誌一覧](https://www.charts.gc.ca/publications/sailingdirections-instructionsnautiques-eng.html) と [ARC 403 のジェームズ・ロス海峡周辺の記述](https://publications.gc.ca/collections/collection_2024/mpo-dfo/Fs74-40-2024-3-eng.pdf#page=155) を参照。ベロー海峡などの通航適時と最小水深は未確認。 |
| `nw-deep` | レゾリュート沖からバイカウント・メルビル海峡、プリンス・オブ・ウェールズ海峡を経てアムンゼン湾へ | 北側の経路例。深い経路でも氷況次第で通れない。コンテナ船の選択可否はゲーム設定で、許容喫水や耐氷資格は未確認。 |
| `nw-gjoa`、`nw-cambridge`、`nw-resolute`、`nw-kugluktuk` | グジョア・ヘイブン、ケンブリッジ・ベイ、レゾリュート、クグルクトゥク | [ヌナブト準州の海上補給](https://www.gov.nu.ca/en/transportation/sealift-services) と [海上インフラ調査](https://www.gov.nu.ca/sites/default/files/documents/2026-10/Comprehensive_Marine_Infrastructure_Scoping_Study_-_ENG.pdf#page=29)。各地の荷揚げ条件は異なる。港内の旋回余地、係船位置は推定。 |
| `nw-tuk` | トゥクトヤクトゥク方面 | [ノースウエスト準州の地域貨物輸送資料](https://www.inf.gov.nt.ca/sites/inf/files/resources/mts_-_2025_community_cargo_rates_final_-_en.pdf#page=1) で補給先を照合。特定日の寄港や料金は再現していない。 |
| `nw-nuuk` | ヌークからバフィン湾を経てポンド・インレットへ | 国境を越える想定経路。[デンマーク海事当局の北極海情報](https://www.soefartsstyrelsen.dk/sikkerhed-til-soes/arktis) を参照。グリーンランド側の個別の水先、通報、入港手続は未確認。 |
| `nw-nome`、`nw-alaska` | ベーリング海峡とノーム、ダッチハーバーからコツェビュー、レッドドッグ鉱山港沖、ウェインライト、ウトキアグヴィク沖、プルドー湾沖、カクトヴィク沖を結ぶ補給経路 | [NOAA Coast Pilot 9 第9章](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp9/CPB9_C09_WEB.pdf#page=13) はウトキアグヴィク周辺で夏季に燃料や物資を輸送し、沖のはしけから揚陸艇に積み替える例を記載。[米陸軍工兵隊のノーム港拡張事業](https://www.poa.usace.army.mil/Media/News-Stories/Article/4446254/assistant-secretary-of-the-army-for-civil-works-visits-nome/) の将来計画水深を現在の利用可能水深として扱わない。 |

## 氷海の規則と通報

- [IMO 極地コード](https://www.imo.org/en/mediacentre/hottopics/pages/polar-default.aspx) は SOLAS と MARPOL に基づき、安全と汚染防止を扱う。適用海域と船種、証書に記載される運航上の制限や極海域運航マニュアルを個別に確認する必要がある。アラスカ沿岸すべてに同じ条件を適用することはできない。
- カナダ北部では [北極海の安全・汚染防止規則](https://tc.canada.ca/en/marine-transportation/arctic-shipping/acts-regulations) と [Zone/Date 制度](https://tc.canada.ca/en/marine-transportation/arctic-shipping/acts-regulations/zone-date-system-z-ds) により、16の海域、船の耐氷性能、時期や氷況が関係する。AIRSS や POLARIS に基づく実船用の評価、砕氷支援の確約は行わない。
- カナダの北部船舶通航業務海域（NORDREG）は [運輸省の制度変更通知](https://tc.canada.ca/en/marine-transportation/marine-safety/ship-safety-bulletins/coming-force-vessel-traffic-services-zones-regulations-sor-2025-275-ssb-no-06-2026) と [SOR/2025-275 第3条、第5部第31〜36条、附表4](https://gazette.gc.ca/rp-pr/p2/2025/2025-12-31/html/sor-dors275-eng.html) を参照。対象には総トン数300以上の船、合計総トン数500以上の曳航・押航船団の曳船等、汚染物質や危険物を貨物として運ぶ船などが含まれる。第32条の航行計画は入域24時間以上前が原則で、前港出港から入域予定まで24時間未満なら入域前のできるだけ早い時点。第33条には入域直後の位置通報や航行中の日次通報、日次通報に関する例外がある。[沿岸警備隊の通報資料](https://www.canada.ca/en/canadian-coast-guard/corporate/publications/radio-aids-marine-navigation/vessel-traffic-services.html) も参照。ゲーム内で実際の通報・許可手続はできない。
- ベーリング海・ベーリング海峡の [NOAA 経路資料](https://data.ngdc.noaa.gov/platforms/ocean/nos/coast/D00001-D02000/D00247/DR/D00247_DR.pdf#page=3) では総トン数400以上を対象とする双方向航路6本と警戒区域6か所を自主利用の措置として説明。ゲーム内の基準線に法的強制力はない。

## アラスカ南部の海上交通

[アラスカ州の海上交通網](https://dot.alaska.gov/amhs/route.shtml) はベリンガムからダッチハーバーまで複数の区間から成る。一続きの便、同一船での直通運航、全港への毎便寄港は保証しない。

| 航路ID | 実装区間 | 資料と注意点 |
| --- | --- | --- |
| `ak`、`ak-sitka` | ベリンガム、ケチカン、ラングル、ピーターズバーグ、ジュノー、ヘインズ、スカグウェイ。ジュノーからシトカへ分岐 | 州の航路図を参考にした経由点。カナダ海域を通る区間の国境手続、船速制限、狭水道の潮待ちは未確認。 |
| `ak-valdez`、`ak-valdez-back` | ウィッティアとバルディーズ間の往復 | [州環境当局の原油積出施設資料](https://dec.alaska.gov/Applications/Air/airtoolsweb/Home/ViewAttachment/17198465/xRW44fi73Xv-2Do-4CUy9w2#page=2) も参照。旅客用の着岸場所と原油積出ターミナルは用途が異なる。 |
| `ak-cordova`、`ak-cordova-back` | ウィッティアとコルドバ間の往復 | [州のコルドバ港案内](https://dot.alaska.gov/amhs/comm/cordova.shtml)。プリンス・ウィリアム湾で個々の便が使用する航跡は未確認。 |
| `ak-chain` | ホーマー、コディアック、チグニク、サンドポイント、キングコーブ、コールドベイ、フォールスパス、アクタン、ダッチハーバー | [州のウナラスカ案内](https://dot.alaska.gov/amhs/comm/unalaska.shtml)。漁業・島しょ補給と旅客輸送の背景を採用。季節別の抜港や運航実績は未確認。 |
| `ak-anchorage` | ホーマーからクック湾を経てアンカレッジへ | [港湾管理者の貨物・燃料情報](https://www.portofalaska.com/) に基づく想定貨物航路。[NOAA 観測点9455920](https://www.tidesandcurrents.noaa.gov/stationhome.html?id=9455920) の平均潮差は26.19フィート（約7.98 m）。岸壁の水深や最大潮差には換算できない。定期旅客便の運航は未確認。 |

[アラスカ州の水先法令 AS 08.62.160、.180 と 12 AAC 56](https://www.commerce.alaska.gov/web/Portals/5/pub/MarineStatutes.pdf) は水先が必要な水域や適用除外を定める。船籍・船種・水域による個別の要否は未確認。[米沿岸警備隊のプリンス・ウィリアム湾 VTS 手引き](https://navcen.uscg.gov/sites/default/files/pdf/VTS%20User%20Guides/VTS_PWS_UserManual%20%282024_14thEd%29.pdf#page=43) では適用境界とバルディーズ湾口方面の特別区域が定められている。湾全域に同じ規制を課す設定はしていない。

## 推定の範囲

出典は地理、輸送の用途、制度を確認するために参照した。原図・写真・水路誌の転載は行っていない。経路の補間、港内の進入線、海氷・氷厚の局地分布、支援船の配置や到着時刻、船種ごとの選択制限は模擬表現。個々のバースの供用状態、実測水深・海底余裕、潮流、最新の水路通報、運航者の承認、荷役条件は全区間で保証できない。
