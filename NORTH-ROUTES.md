# 高緯度とカリブ海の航程・港・海上交通

> **対象**　遠洋・極域 ／ 高緯度とカリブ海の航程・港・海上交通
>
> **状態**　調査中　航程・環境再現の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　航程・環境再現。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**鑑賞と模擬操船のための参考航程です。実航海には使えません。** 海図、水路通報、航行許可、配船表、正規の通航判定を提供するものではありません。

## 収録範囲と読み方

| 海域 | 航程 | 港・錨地など | 航路標識等 |
|---|---:|---:|---:|
| 北東航路 | 10 | 14 | 2 |
| 北西航路 | 6 | 5 | 5 |
| アイスランドと北大西洋 | 2 | 12 | 4 |
| フォークランド諸島（Falkland Islands / Islas Malvinas） | 5 | 8 | 6 |
| キューバとカリブ海・メキシコ湾 | 12 | 25 | 11 |

[経路・分岐・地名と座標](src/north-routes.js) は経度・緯度の順です。西経と南緯は負で表します。名称の付いた点は区間の開始・終了に指定できます。すべての港に入ってから次へ向かう設定ではありません。寄港地の沖合を航過する本線と、補給地に寄る支線があります。葉状に入り組む沿岸や川筋は、[収録地形](NORTH-LAND.md)の陸域を避けるように航程を補間しました。

- 港の座標は岸・水域・集落を指す代表点です。地形資料と港湾案内、既存の港データを参照し、地点を丸めたものや目視で置いた点を含みます。港の近くに置く施設の形状や配置は模擬用です。現在の岸壁線、建屋ごとの位置、係留点、港内航路や全標識は未確認です。
- 水深や長さを資料で照合できた岸壁だけに値を記載しました。岸壁の公称水深と、船の許容喫水は別の量です。特記のない港の水深、最大船幅・船長・喫水、入港や水先の条件は未確認です。
- [地形と航程のテスト](test/north-routes.test.mjs) は、全経路で基準線と同梱した陸域ポリゴンとの交差を調べます。日付変更線をまたぐ線分も扱います。船体の幅、喫水、航行中の偏位、潮位、可動障害物、現地の最新状況まで保証する試験ではありません。
- 参照した公表資料の数値・地名を整理し、個別の図版や写真を転用していません。リンク先の図表や資料の利用にはそれぞれの提供者の条件が適用されます。キューバ地域の既存地図に由来する標識データは [© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright) です。

## 北極海

氷級・氷況と航行管理については[氷海モデル](NORTH-ICE.md)を参照してください。

**北東航路**はムルマンスクからコラ湾を抜け、カラ海峡、ヴィリキツキー海峡、サンニコフ海峡、ロング海峡、ベーリング海峡を経由してプロヴィデニヤへ至ります。アルハンゲリスク沖からの連絡、オビ湾、エニセイ川、ハタンガ湾、アナディリ湾、ディクソン、チクシ、ペヴェク、アンバルチクを独立した航程にしました。

- [JOGMECが紹介するロシアの開発計画](https://journal.jogmec.go.jp/coal/news-flash/news-flash_08862.html)にある約5,600kmは、カラ海峡からプロヴィデニヤ湾までの参考値です。設定した基準線で同区間は約5,424km、ムルマンスクからは約6,434kmです。氷海の実際の航跡とは差が出ます。距離を合わせるための縮尺変更はしていません。
- [日本海難防止協会の北極海航路ハンドブック](https://www.nikkaibo.or.jp/pdf/NorthernSeaRouteHandbook-B_E.pdf#page=25)と[OCIMFの解説](https://www.ocimf.org/document-libary/94-northern-sea-route-navigation-best-practices-and-challenges-1/file#page=13)を参考に、サンニコフ海峡に喫水12.5mの目安を置きました。海峡外を通る深喫水経路は含みません。エニセイ川の8m・6m、ハタンガ湾の5mは浅水域を示すための模擬値です。
- [NGA水路誌183](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub183bk.pdf#page=33)と[同180の掲載版](https://www.ressources.profmarine.fr/M2-S11-TDNav-Ice%26Cyclone/documents/Pub180-SD-ArticOcean.pdf#page=180)で、コラ湾の入口からムルマンスク港までの地名・灯標位置を参照しました。現況や灯質は未確認です。

**北西航路**はポンド・インレットから西へ向かいます。南側はベロー海峡を通り、ジェームズ・ロス海峡とレイ海峡を経由します。北側はバイカウント・メルビル海峡からプリンス・オブ・ウェールズ海峡へ進みます。

- [カナダ政府の航路比較](https://natural-resources.canada.ca/sites/nrcan/files/earthsciences/pdf/assess/2007/pdf/full-complet_e.pdf#page=87)と[カナダ水路部 ARC 400](https://publications.gc.ca/collections/collection_2026/mpo-dfo/Fs74-37-2026-4-eng.pdf#page=102)で水路の選択、狭窄部、待避の考え方を参照しました。南側の7.5m・8m制限はゲーム内の仮定です。実在の一律の制限値ではありません。
- [カナダの北極沿岸レーダービーコン一覧](https://www.notmar.gc.ca/publications/list-lights/arc/arcannex_racon-en)の695、745、755、4549、4580の位置を十進度に変換しました。季節運用中かは未確認です。

## アイスランド

一周航程はレイキャヴィーク、グルンダルフィヨルズル、イーサフィヨルズル、シグルフィヨルズル、アークレイリ、フーサヴィーク、セイジスフィヨルズル、デューピヴォーグル、ヘイマエイをつなぐ模擬コースです。国際フェリーは[運航案内](https://www.smyrilline.com/iceland/)と[時刻表](https://www.smyrilline.com/sailing-schedule/)に対応するヒアツハルス、トールスハウン、セイジスフィヨルズルの順です。

- [アイスランド政府の領海法](https://www.government.is/library/04-Legislation/Act%20No%2041%201979%20as%20amended%20by%20Act%20No%2058%202017%20and%20Act%20No%2044%202018.pdf#page=1)と[沿岸警備隊の通報案内](https://www.lhg.is/en/jrcc-iceland/vessel-reports/)で、基線から12海里の領海と通報窓口を確認しました。境界や通報期限の自動判定はありません。
- レイキャヴィークのスカルファバッキは[港湾案内2024](https://www.faxafloahafnir.is/wp-content/uploads/2024/06/Port-information-guide.pdf#page=5)に基づき650m・12mです。[水先案内](https://www.faxafloahafnir.is/en/hafnsaga)では全長60m超が原則対象で、免除があります。
- アークレイリの[第12岸壁一覧](https://old.port.is/pictures-of-pier/)にある延長240m・低潮時10mを採用しました。[2026年港湾料金表の水先規定](https://port.is/wp-content/uploads/2025/12/Gjaldskr_EN_2026_2.pdf#page=7)で全長100m超を原則対象とし、現地漁船などに例外があります。
- [アイスランド灯台表2024年版](https://wp-beta.vegagerdin.is/wp-content/uploads/2025/01/vitaskra_2024.pdf#page=14)のグロッタ、エンゲイおよび近隣防波堤の位置を十進度に変換しました。

## フォークランド諸島（Falkland Islands / Islas Malvinas）

- 北からの航程では[ブエノスアイレス港](https://www.argentina.gob.ar/economia/agencia-nacional-de-puertos-y-navegacion/puertos/buenos-aires)からラプラタ川の河口を通り、[モンテビデオ港](https://anp.com.uy/index.php/es/inicio/puertos/comerciales/montevideo/infraestructura)に立ち寄ります。公表値の13mはモンテビデオへの進入航路の水深です。浚渫された航路の正確な位置や両港の岸壁水深は未確認です。
- [港湾案内2026](https://www.gov.fk/maritimeauthority/wp-content/uploads/sites/23/2026/05/Harbour-and-Ports-Information-Booklet-2026.pdf)の通報線を南緯51度31分・西経57度44分と南緯51度41分・西経57度43分の間で設定しました。FIPASSは係留バージ7隻、約200mの接岸面、水深は東側6.5m、中央7.1mです。水先が必要で、排水量1万トン超は係留不可と記されています。排水量を個別判定する機能はありません。
- [公式の航行影響評価 A18](https://www.gov.fk/commercialservices/wp-content/uploads/sites/18/2026/02/PB7829-RHD-ZZ-ZZ-RP-YE-0005.P05_EIS-Section-A18-Navigation.pdf)はザ・ナローズの水深10m等深線間を約80m、港内を概ね6mとしています。[港湾標識表](https://www.falklands.gov.fk/maritimeauthority/component/jdownloads/?Itemid=395&catid=3&id=85&m=0&task=download.send#page=37)をもとに灯標6地点の位置を設定しました。
- [クルーズ船案内](https://www.gov.fk/maritimeauthority/ports-harbours/cruise-ship-guidance/)に基づき大型客船は港外錨泊を想定します。シミュレーターで全長165m・船幅26m・喫水5.5mのいずれかを超える船を湾外に制限する条件は模擬値です。接岸可否・運航可否を保証しません。
- [2026年報告規則の官報](https://www.gov.fk/legalservices/wp-content/uploads/sites/31/2026/11/Falkland-Islands-Gazette-Supplement-No-21-dated-6-November-2026.pdf#page=3)の掲載抜粋と[海事委員会の資料](https://assembly.gov.fk/jdownloads/Committees/Maritime%20Committee/Maritime%202026/Maritime%20Committee%20Agenda%2029.07.2026.pdf#page=50)を参照しました。2017年の港湾・海事条例に基づき、ポート・ウィリアム（スタンリー港を含む）、バークレー・サウンド、フォックスベイを対象としています。実際の通報や許可取得は行いません。

## キューバとカリブ海・メキシコ湾

- [米財務省OFACのFAQ 779](https://ofac.treasury.gov/faqs/779)で、取引等を行いキューバを離れた後の180日間の米国での貨物荷役目的の入港制限、積載貨物・旅客にかかる別の規制、許可や例外の存在を参照しました。航路の収録は渡航・輸送・寄港の可否を意味しません。
- [米国からマリエル向けのコンテナ貨物案内](https://www.crowley.com/logistics/specialized/cuba-express/home/)に定期貨物の案内があります。現在の個別の配船は未確認です。旅客の定期フェリーは設定していません。
- [過去のクルーズ寄港資料](https://experience.oceaniacruises.com/oceania-cruises-reveals-fall-2017-voyages-to-cuba)は寄港地の参考です。現在の定期航路を示しません。他の航程は民間船での訪問を想定した組み合わせです。
- [米国沿岸水路誌第5巻第3章](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C03_WEB.pdf#page=1)でフロリダキーズの礁域とサンドキー灯台を確認しました。既存の [キューバ海域](data/cuba.json)・[沿岸航程](data/cubaLoop.json)からハバナ、マリエル、フロリダ側の接続点とキューバ側の灯標位置を参照しました。浅瀬の形状、個別の灯質、岸壁・錨地の現況は網羅していません。
- キューバ一周は沿岸・沖合の2コースです。バタバノ沖まで入る沿岸コースの喫水3mは模擬値です。
- メキシコ湾航程は[米国沿岸水路誌第5巻第5章](https://www.nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C05_WEB.pdf#page=3)の入口灯浮標とエグモントキー灯台を参照し、タンパ湾からヒルズボロ湾を経てタンパ港まで往復します。[米国沿岸水路誌第5巻第2章](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_C02_WEB.pdf#page=137)と[米国港間距離表](https://nauticalcharts.noaa.gov/publications/docs/distances.pdf#page=30)から河口の入口灯、分岐点の灯標と距離を確認し、ミシシッピ川下流の[河道](NORTH-LAND.md)と[既存のニューオーリンズ港](data/neworleans.json)を接続しました。航路線、河幅、船橋からの見え方は模擬で、浚渫範囲、橋梁の桁下高、通航規制の判定は含みません。
