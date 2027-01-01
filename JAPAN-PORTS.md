# 国内6港の自由航行

> **対象**　瀬戸内海・西日本・離島 ／ 国内6港の自由航行
>
> **状態**　調査中　寄港地・航程・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　寄港地・航程・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**実航海には使用できません。** 各港の参考線は、ゲーム内で沖から港内へ入るための目安です。出港時は同じ線を逆にたどります。実際の指定航路や航行許可を示すものではありません。法規表示に確認できた項目と出典を示します。港ごとの入出港管制や水先の引受条件には未確認の項目が残ります。水深にはゲーム用の補正が含まれます。

[入港の試算](PORTS.md#入港の可否と水先人)では、[対象区間の公表寸法と出典](src/home-clearance.js)を参照しています。対象の商船で入港するときは、函館・新潟西港・舞鶴西港・舞鶴東港では[水先人の乗船地点](src/pilot-boarding.js)付近から、仙台では公表された乗船区域内の推定位置から始めます。青森・大洗は乗船地点が未確認のため、通常の開始位置を使います。

## 選べる区間

| 海域データ | 収録区間 | 片道の目安 | 港内の参考資料 |
| --- | --- | ---: | --- |
| [青森港](data/aomori.json) | 陸奥湾から沖館フェリーふ頭沖へ | 11.9 km | 青森県 [青森港](https://www.pref.aomori.lg.jp/soshiki/kendo/kowan/kowan_aomorikou.html)・[港湾施設図](https://www.pref.aomori.lg.jp/soshiki/kendo/ao-kokan/files/2025-shisetsu-pr.pdf#page=1) |
| [函館港](data/hakodate.json) | 津軽海峡から港町フェリーふ頭沖へ | 12.4 km | 函館市 [函館港自主ルール](https://www.city.hakodate.hokkaido.jp/docs/2020090100013/file_contents/file_20254104173020_1.pdf#page=6) |
| [新潟港・西港](data/niigata.json) | 港外から信濃川河口を通り、山の下埠頭・万代島方面へ | 12.1 km | 海上保安庁 [本州北西岸水路誌 追補第5、156頁](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/102/102-2022-05.pdf#page=34) |
| [舞鶴港・西港と東港](data/maizuru.json) | 湾口から戸島の西を通る西港と、戸島の北を通る東港を選択 | 西港 12.5 km、東港 13.4 km | 海上保安庁 [本州北西岸水路誌 追補第7、104頁](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/102/102-2022-07.pdf#page=13) |
| [仙台塩釜港・仙台区](data/sendai.json) | 港外から防波堤の間を通り、ふ頭沖へ | 13.7 km | 宮城県 [仙台塩釜港要覧・仙台港区図](https://www.pref.miyagi.jp/documents/36159/senndaikoukukannnaizu.pdf) |
| [茨城港・大洗港区](data/oarai.json) | 沖防波堤の外側から港内へ | 14.4 km | 茨城県 [大洗港区計画平面図](https://www.pref.ibaraki.jp/doboku/kowan/documents/17-18_portsofibaraki2026.pdf#page=1) |

青森と函館は、港内での回頭や、岸壁沿いの停止状態からの離岸を試せます。両港の沖を結ぶ[津軽海峡コース](IRAGO-TSUGARU.md)は別に選択します。舞鶴東港の「小樽方面へ出港」は港外までの区間です。小樽までの海路は含みません。

参考線には、OpenStreetMap のフェリー経路（[青森・函館](https://www.openstreetmap.org/way/670676201)、[仙台](https://www.openstreetmap.org/way/550415133)、[大洗](https://www.openstreetmap.org/way/550415107)）の一部や水路誌の針路法を参考にしました。港内への取り付き、回頭位置、岸壁との距離、船の向き、復路は沿岸の形状から推定しました。青森・函館間の参考資料には[津軽海峡フェリー運航基準](https://www.tsugarukaikyo.co.jp/cms/wp-content/uploads/unkoukizyun_20250808.pdf#page=11)もあります。営業便の実際の操船手順は再現していません。

## 灯台と灯標

収録したのは各港の主な標識の一部です。塔の形、基礎の高さ、閃光の長さや群閃内の間隔には推定を含みます。工事、移設、消灯などの変更は自動更新されません。

| 港 | 標識と資料 |
| --- | --- |
| 青森 | 航路第一号・第二号灯標。青森県の港湾施設図と[令和6年防災計画資料編の航路標識表](https://www.pref.aomori.lg.jp/soshiki/kikikanri/shobohoan/R6siryouhen_zenpen.pdf#page=122)を参照。 |
| 函館 | 北防波堤・西副防波堤灯台。位置は OpenStreetMap、灯質は海上保安庁 [灯台表第1巻 追加表第17号、0019・0020](https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-17txt.pdf#page=1)を参照。 |
| 新潟 | 第2西防波堤・西突堤・東防波堤・臨港の各灯台。[日本海海難防止協会の港湾資料](https://nikkaikb.com/files/libs/2262/202604171356244225.pdf#page=58)を参照。東防波堤・臨港の位置は資料の概位と岸壁・防波堤から推定。 |
| 舞鶴 | 博奕岬・三本松鼻は[広報まいづる 2016年11月号](https://www.city.maizuru.kyoto.jp/shisei/cmsfiles/contents/0000002/2285/20_21.pdf)、[ミヨ埼](https://www.lighthouse-japan.com/kyoto/maizurukomiyosaki/maizurukomiyosaki.html)は「日本の灯台」を参照。[戸島灯台](https://www.openstreetmap.org/node/7498049899)と[戸島南方の灯標](https://www.openstreetmap.org/node/14296794003)は OpenStreetMap の標識属性を使用。 |
| 仙台 | 港口周辺の灯台・防波堤灯には OpenStreetMap の標識属性を使用。古い資料に由来する情報を含みます。 |
| 大洗 | 沖防波堤南灯台。位置は OpenStreetMap、灯質・灯高・光達距離は[茨城海上保安部の資料](https://www.kaiho.mlit.go.jp/03kanku/ibaraki/02_katudouhoukoku_pdf/180220_ooaraioki.pdf#page=2)を参照。 |

## 景観とデータの利用条件

- 海岸線、河川、ふ頭、防波堤、建物、設備の位置は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。2026年12月27～28日に取得し、切り出し・簡略化しました。各港の OpenStreetMap 由来の加工データには [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用されます。標高は [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) を使用しました。
- 景観の近景には国土地理院の全国最新写真、遠景には EOX の衛星画像を使用します。[建物の描画候補](WATERFRONT-SOURCES.md)を港ごとの建物外形に合わせて収録し、表示範囲に応じて OpenFreeMap などのデータを追加します。建物の高さ・色、港湾設備の形状・向き・配置、防波堤の幅には推定が含まれます。
- 国土交通省 Project PLATEAU、Pacific Spatial Solutions、shiwaku の[2023年度建築物データ](https://github.com/shiwaku/mlit-plateau-bldg-pmtiles)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から、沿岸に近い範囲のタイル索引を抽出しました。新潟236、仙台70、大洗周辺33タイルで、大洗の対象は港から離れた南側の鉾田市方面です。青森・函館・舞鶴はこの配信データの対象外で、OpenStreetMap を使用します。索引数は同時に読み込む枚数とは異なります。
- 画像・標高・建物の詳細な帰属と加工内容は[データ出典と利用条件](CREDITS.md)を参照してください。
