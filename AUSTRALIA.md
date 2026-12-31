# ダーウィン港・ケアンズ港

> **対象**　海外の民間航路・港 ／ ダーウィン港・ケアンズ港
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

「海外の港」で民間船を選び、自由に操船できます。航路線はゲーム用の目安です。**実航海、入港の可否判断、水深や船底余裕の確認には使用できません。**

## 収録範囲と航路標識

| 港 | 参考航路と出典 | 推定・簡略化した部分 |
| --- | --- | --- |
| ダーウィン | エメリー岬西方からフォートヒル埠頭沖を経てイーストアーム埠頭沖まで約13.2 km。Darwin Port [East Arm Passage Plan, PIL-PP-16](https://darwinport.com.au/file/download/447#page=2) 2026年3月改訂、2ページと [DLNG Passage Plan](https://darwinport.com.au/file/download/691#page=3) 3ページの第7・第9標識付近の通過位置を参照。 | 概略図から読み取った転針位置と標識配置は推定です。 |
| ケアンズ | トリニティ湾からトリニティ入江の埠頭沖まで約12.4 km。Maritime Safety Queensland（MSQ）[Port of Cairns Pilotage Plan, S20c-1-16](https://www.msq.qld.gov.au/_/media/tmronline/msqinternet/msqfiles/home/shipping/passageplans/cairns/cairns_passage_plan.pdf?extension=pdf&rev=ec4d91a2d5b646638e2f9d0a80b760dc&size=7478908#page=1) 2026年3月17日、1ページの入港時の変針点 WP3～6 を使用。 | 同図と MSQ [Cairns Port Procedures](https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns) 第5章 §5.2.1 表8、§5.2.3 の配置・間隔から標識位置を推定。 |

両港とも転針時の曲線と復路は演習用に作成しました。灯火の見え方、灯高、光達距離には省略と推定が含まれます。

- ダーウィンのエメリー岬灯台は、Australian Hydrographic Office [通報 287(T)/2023](https://www.hydro.gov.au/n2m/2023/edition_7_253-301_2023.pdf#page=11) の位置と灯質（白・赤、15秒ごとに3閃）、NGA *List of Lights*, Pub. 111, No. 9528 の灯弧を参照しました。当時の消灯通報は[通報 323(T)/2023](https://www.hydro.gov.au/n2m/2023/edition_8_302-339_2023.pdf#page=10)で解除されています。防波堤灯2基は OSM の K3328.3・K3328.4 を参照。港口とイーストアームの浮標は位置・色のみを模し、灯質は未収録です。
- ケアンズの C1～C18・C20 は MSQ 第5章の表8、T1・T2・T4・T6・T8・T10 は §5.2.2～3 を参照しました。C20 の灯質は VQ.Y、T1 は全周の黄灯に簡略化しています。両港とも現時点の点灯・消灯状況には追随しません。

## 潮位

現地の2026年12月25～29日が対象です。各港の満潮・干潮の予測時刻と潮位を使い、前後の極値を半余弦曲線でつないで途中の潮位を推定します。期間の両端では前後の極値も各1点使います。期間外にはこの潮位表を適用しません。

| 港・現地時間 | 満干潮予測の出典 | 最低天文潮位（LAT）を基準にした平均海面 |
| --- | --- | --- |
| ダーウィン・ACST（UTC+9時間30分） | [Northern Territory Government, Darwin, December 2026](https://nt.gov.au/__data/assets/pdf_file/0003/1658001/darwin-december-2026.pdf) | 4.24 m。[WDL254 Monitoring Report 2025](https://ntepa.nt.gov.au/__data/assets/pdf_file/0008/1584548/wdl254-monitoring-report-2025.pdf#page=16) 表3-2 |
| ケアンズ・AEST（UTC+10時間） | [MSQ, Queensland Tide Tables 2026, Cairns](https://www.msq.qld.gov.au/_/media/tmronline/msqinternet/msqfiles/home/tides/2026-bluebook/bluebook-2026-cairns---cooktown.pdf?extension=pdf&hash=657F5016FC9C615F1DB83D50E6A84136&rev=eafcf308d9ae4156aeee618c92051f02&sc_lang=en&size=490373#page=5) 5ページ | 1.74 m。[MSQ, Semidiurnal Tidal Planes 2026](https://www.msq.qld.gov.au/_/media/tmronline/msqinternet/msqfiles/home/tides/tidal-planes/2026-semidiurnal-tidal-planes.pdf#page=14) PSM 96052 |

潮位は LAT からの高さ、海面の上下は平均海面との差で表します。各港内では一律の推定値を使います。気象による偏差、港内の場所による時刻のずれ、潮流の向きや速さはこの計算に含みません。

### 潮位の利用条件と免責

- © Commonwealth of Australia 2025, Bureau of Meteorology. Modified for simulation. [BoM 免責事項・利用条件 §1(b)、§2](https://www.bom.gov.au/oceanography/projects/ntc/Tidal_Information_Conditions_of_Use.pdf)
- © The State of Queensland, Department of Transport and Main Roads (Maritime Safety Queensland). [MSQ 免責事項原文（For information other than tide prediction tables）](https://www.msq.qld.gov.au/Tides/Tide-tables)

本作は提供情報を加工したものです。各機関による認定や推奨を受けていません。両機関は情報の利用可能性、正確性、最新性、完全性、品質、信頼性、特定目的への適合性や第三者の知的財産権を侵害しないことを保証せず、情報の利用や信頼による損失・損害・費用について、法令上認められる範囲で責任を負いません。

## 航行ルールの再現範囲

白破線は操船の参考線です。航行中は対地速力を使って速力超過を知らせます。規則の全条項や個別許可、VTSの指示を考慮した通航判定は行いません。軍艦の選択不可は従来の海外海域と同じゲーム内の扱いです。

| 港 | 画面と出航時の扱い | 一次資料 |
| --- | --- | --- |
| ダーウィン | 全長35 m超の商船の速力を、外港Aで16 kt、市街地BとイーストアームCで12 kt、Dで10 kt、E・Fで8 ktと照合します。免除は扱いません。 | Darwin Port [PN013, Direction, 3–4ページ](https://darwinport.com.au/sites/default/files/uploads/2026/PN013%20-%20Vessel%20Speed%20Limits%20in%20Port%20of%20Darwin.pdf#page=3) と [Darwin Port Handbook 2026, 15ページ](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=15) |
| ダーウィン | 全長25 m超の船の航行中の最小静的UKC（船底余裕）をAで2.0 m、B・C・Dで1.5 mと表示。個別の支水路には一般の値を適用しません。 | [Darwin Port Handbook 2026, 14ページの表](https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=14) |
| ケアンズ | 喫水3 m超の船はC15沖側の進入水路で12 kt、陸側のトリニティ入江で8 kt・引き波注意。収録した岸壁・桟橋から自船基準点が30 m以内では6 ktを優先します。 | MSQ [Port of Cairns Port Procedures, 2026年12月版 第7章 §7.2 表13](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/8f058165-9ae7-44ca-9183-6044f92c4623/download/pages-from-cairns_ppm_master_december_2026_sec-7.pdf)。進入水路幅90 mは前記 S20c-1-16 の水路断面図 |
| ケアンズ | 進入水路の設計水深9 mに出航時の予測潮位を加え、その合計が喫水以下の場合（船底余裕0 m以下）に出航を止めます。総トン数未設定のため必要UKCの適合判定はせず、潮位表の期間外は未判定と表示します。初期選択は喫水3.2 mのフェリーです。 | MSQ [第7章 §§7.1、7.3.1–3、表14](https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/8f058165-9ae7-44ca-9183-6044f92c4623/download/pages-from-cairns_ppm_master_december_2026_sec-7.pdf) |

ダーウィンの境界は [NT政府の水先区の説明](https://nt.gov.au/marine/for-all-harbour-and-boat-users/commercial-operations/pilotage-exemption-certificates/pilotage-zones) と OSM の岬、島、埠頭の位置から近似しました。参考線上で通るのはA・B・Cです。MSB専用水路（G）、ケアンズのスミスズ・クリークなど、参考線外の個別規則や係留船・ランプとの距離は未判定です。対地速力での比較、C15の横断線と岸壁への接近判定はゲーム上の近似です。

船と浮標は水面に追従し、陸地と固定標識は平均海面からの偏差だけ水面に対し上下します。モデルの岸壁天端は満潮時に水没しないよう既存メッシュにダーウィン3 m、ケアンズ1 mを加えた景観上の推定です。干潟の水平移動、湾内の潮位差、実水深、局地的な潮流、高潮や船体沈下は再現しません。

## 景観の出典と加工

- **衛星画像**　[EOxCloudless](https://cloudless.eox.at/) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[EOX 配信元](https://maps.eox.at/) の2016年版を港ごとに切り出し・結合し、経緯度に再投影して1,536×1,536画素の WebP に縮小しました。各港のデータに収録し、近景の配信画像と重ねます。撮影後の埋め立てや工事で水際と画像がずれる場合があります。
- **標高**　[Mapzen Terrain Tiles / Skadi](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) の陸地標高を経緯度4秒間隔に間引きました。SRTM data courtesy of the U.S. Geological Survey.
- **海岸線・桟橋・防波堤・建物・設備**　[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（2026年12月28日取得）。[ダーウィン](data/darwin.json)と[ケアンズ](data/cairns.json)の OSM 由来の加工データには [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用されます。輪郭を簡略化し、線だけの桟橋の幅、建物の高さや色を推定しました。貯蔵タンクは外周から中心と同面積の円の直径を計算し、高さを推定しました。
- **荷役設備**　[Darwin Port のイーストアーム埠頭案内](https://darwinport.com.au/discover-darwin-port/east-arm-fort-hill-wharf-overview)と [Ports North のケアンズ港埠頭案内](https://www.portsnorth.com.au/cp/cairns-port-services-facilities/cairns-port-berths-wharves/)を参照。各港のクレーン1基は OSM の位置を使用し、ほかの荷役機の位置は埠頭の用途から推定しました。ケアンズ第10埠頭の給油桟橋は OSM の輪郭をもとに簡略化しました。設備の形状、向き、寸法、配色は推定です。
